import { read, write, id, now, audit } from "./db";
import { initialSteps, setStep, resetFrom, MAINNET_CHECKLIST, stepDef } from "./pipeline";
import { analyzeIdea, suggestCompliantDirections, generateListing, makeBlueprint, buildApp, qaCheck, editApp } from "./ai/agents";
import { encrypt } from "./crypto";
import { quickPolicyCheck } from "./policy";
import { emitEvent } from "./plugins";
import { normalizeDesign } from "./design";
import { templateById } from "./templates";
import { normalizeFeatures } from "./features";
import { HttpError } from "./session";
import { config } from "./config";
import type { IdeaBrief, Network, Project } from "./types";

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/\.pi$/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "app"
  );
}

// Subdomain dành riêng cho hệ thống — không cấp cho app (xem src/proxy.ts)
/** Giới hạn độ dài ý tưởng / yêu cầu chỉnh sửa gửi cho AI (chặn prompt khổng lồ đốt chi phí). */
export const MAX_TEXT = 4000;

export const RESERVED_SLUGS = new Set(["www", "api", "admin", "studio", "app", "mail", "static", "cdn", "a"]);

export async function createProject(userId: string, input: { idea: string; domainPi?: string; language?: string; batchId?: string; templateId?: string; features?: string[] }) {
  const idea = input.idea.trim();
  if (idea.length > MAX_TEXT) throw new HttpError(413, `Ý tưởng quá dài (tối đa ${MAX_TEXT} ký tự).`);
  if (!idea && !input.domainPi) throw new HttpError(400, "Hãy nhập ý tưởng hoặc domain .pi");
  const domainPi = input.domainPi?.trim().toLowerCase() || undefined;
  return write((db) => {
    const since = Date.now() - 24 * 3600 * 1000;
    const today = db.projects.filter((p) => p.userId === userId && Date.parse(p.createdAt) > since).length;
    if (today >= config.maxProjectsPerDay) throw new HttpError(429, "Đã đạt giới hạn số app tạo trong 24 giờ.");
    let slug = slugify(domainPi || idea.split(/\s+/).slice(0, 4).join(" "));
    // "-test" là hậu tố của host Testnet: tránh trùng host với app khác
    if (RESERVED_SLUGS.has(slug) || slug.endsWith("-test")) slug = `${slug}-app`;
    const base = slug;
    let n = 2;
    while (db.projects.some((p) => p.slug === slug)) slug = `${base}-${n++}`;
    const p: Project = {
      id: id("prj_"),
      userId,
      name: domainPi || idea.slice(0, 60),
      slug,
      idea: idea || `App cho domain ${domainPi}`,
      domainPi,
      language: input.language || "vi",
      versions: [],
      currentVersion: 0,
      steps: initialSteps(),
      registrations: {},
      deployments: {},
      checklist: {},
      chat: [],
      batchId: input.batchId,
      templateId: templateById(input.templateId)?.id,
      features: normalizeFeatures(input.features) ?? templateById(input.templateId)?.features,
      createdAt: now(),
      updatedAt: now(),
    };
    db.projects.push(p);
    return p;
  });
}

export async function getProject(userId: string, projectId: string) {
  const p = await read((db) => db.projects.find((x) => x.id === projectId && x.userId === userId));
  if (!p) throw new HttpError(404, "Không tìm thấy dự án");
  return p;
}

/** Tự đẩy phiên bản mới lên GitHub nếu dự án đã liên kết (chạy nền, import động để tránh vòng phụ thuộc). */
function syncGit(projectId: string) {
  import("./gitsync").then((m) => m.autoPush(projectId)).catch(() => undefined);
}

async function mutate(projectId: string, fn: (p: Project) => void) {
  return write((db) => {
    const p = db.projects.find((x) => x.id === projectId);
    if (!p) throw new HttpError(404, "Không tìm thấy dự án");
    fn(p);
    p.updatedAt = now();
    return p;
  });
}

function assertStep(p: Project, key: string) {
  const s = p.steps.find((x) => x.key === key);
  if (!s || s.state === "locked") throw new HttpError(409, `Bước "${stepDef(key).title}" chưa được mở khóa`);
  if (s.state === "running") throw new HttpError(409, "Bước này đang chạy");
}

/* ---------- Xem trước trực tiếp khi AI đang viết (trong bộ nhớ tiến trình) ---------- */
interface LiveDraft { stage: "build" | "edit"; html: string; at: number }
const live = new Map<string, LiveDraft>();
const jobs = new Set<string>(); // projectId đang có tác vụ AI chạy trong tiến trình này

/** Trích phần HTML đang được sinh từ văn bản stream (sau ```html). */
function partialHtml(text: string) {
  const i = text.search(/```html/i);
  let body = i >= 0 ? text.slice(i + 7) : text;
  const end = body.indexOf("```");
  if (end >= 0) body = body.slice(0, end);
  const start = body.search(/<!doctype html|<html/i);
  return start >= 0 ? body.slice(start) : "";
}

function liveSink(projectId: string, stage: LiveDraft["stage"]) {
  return (soFar: string) => {
    const html = partialHtml(soFar);
    if (html) live.set(projectId, { stage, html, at: Date.now() });
  };
}

export async function getLiveDraft(userId: string, projectId: string) {
  await getProject(userId, projectId);
  const d = live.get(projectId);
  return d && jobs.has(projectId) ? { stage: d.stage, html: d.html, bytes: d.html.length, at: d.at } : null;
}

/** Nếu máy chủ khởi động lại giữa chừng, bước "running" sẽ treo mãi → đánh dấu lỗi để người dùng chạy lại. */
export async function reconcileProject(p: Project) {
  if (jobs.has(p.id)) return p;
  const stuck = p.steps.some((s) => s.state === "running") || p.chatBusy;
  if (!stuck) return p;
  return mutate(p.id, (x) => {
    for (const s of x.steps)
      if (s.state === "running") setStep(x, s.key, "failed", { error: "Tác vụ AI bị gián đoạn (máy chủ vừa cập nhật/khởi động lại). Bấm chạy lại. / Interrupted — please rerun." });
    if (x.chatBusy) {
      x.chatBusy = false;
      x.chat.push({ role: "assistant", text: "Lỗi: tác vụ sửa bị gián đoạn, hãy gửi lại yêu cầu.", at: now() });
    }
  });
}

/** Chạy một bước AI. Trả về ngay; công việc chạy nền và cập nhật trạng thái (UI sẽ poll). */
export async function startAIStep(userId: string, projectId: string, key: "analyze" | "blueprint" | "build") {
  const p = await getProject(userId, projectId);
  assertStep(p, key);
  await mutate(projectId, (x) => setStep(x, key, "running"));
  const job = runAIStep(projectId, key);
  job.catch(() => undefined);
  return job;
}

export async function runAIStep(projectId: string, key: "analyze" | "blueprint" | "build") {
  jobs.add(projectId);
  try {
    await runAIStepInner(projectId, key);
  } finally {
    jobs.delete(projectId);
    live.delete(projectId);
  }
}

async function runAIStepInner(projectId: string, key: "analyze" | "blueprint" | "build") {
  const p = await read((db) => db.projects.find((x) => x.id === projectId));
  if (!p) return;
  try {
    if (key === "analyze") {
      const brief = await analyzeIdea(p);
      if (!brief.policy.allowed) brief.policy.alternatives = await suggestCompliantDirections(p, brief.policy.reasons);
      await mutate(projectId, (x) => {
        x.brief = brief;
        if (!brief.policy.allowed) {
          setStep(x, "analyze", "failed", {
            error:
              "Ý tưởng vi phạm chính sách: " +
              brief.policy.reasons.join("; ") +
              (brief.policy.alternatives?.length ? " → Chọn một hướng đi an toàn bên dưới hoặc tự viết định hướng rồi phân tích lại." : ""),
          });
        } else {
          x.name = brief.appName || x.name;
          setStep(x, "analyze", "done");
          setStep(x, "brief_review", "waiting_user");
        }
      });
    } else if (key === "blueprint") {
      const bp = await makeBlueprint(p);
      await mutate(projectId, (x) => {
        x.blueprint = bp;
        setStep(x, "blueprint", "done");
        setStep(x, "blueprint_review", "waiting_user");
      });
    } else {
      const { html, warnings } = await buildApp(p, liveSink(projectId, "build"));
      const qa = qaCheck(html);
      await mutate(projectId, (x) => {
        const version = (x.versions.at(-1)?.version ?? 0) + 1;
        x.versions.push({ version, html, changelog: "Bản sinh đầu tiên", createdBy: "ai", createdAt: now() });
        x.currentVersion = version;
        setStep(x, "build", "done", { evidence: { version, warnings } });
        setStep(x, "qa", qa.passed ? "done" : "failed", {
          evidence: qa,
          error: qa.passed ? undefined : "Kiểm thử chưa đạt — hãy yêu cầu AI sửa qua chat hoặc sinh lại.",
        });
        if (qa.passed) setStep(x, "preview_review", "waiting_user");
      });
      emitEvent("app.built", { projectId, name: p.name, slug: p.slug, qaPassed: qa.passed }).catch(() => undefined);
      syncGit(projectId);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await mutate(projectId, (x) => setStep(x, key, "failed", { error: msg }));
    throw e;
  }
}

/** Hành động của người dùng ở các bước USER / VERIFY. */
export async function userAction(userId: string, projectId: string, key: string, payload: Record<string, unknown> = {}) {
  const p = await getProject(userId, projectId);
  if (key === "redirect") {
    // Người dùng chọn/viết định hướng nội dung tuân thủ → phân tích lại
    const direction = String(payload.direction ?? "").trim().slice(0, 1500);
    if (direction.length < 10) throw new HttpError(400, "Hãy chọn hoặc viết định hướng (ít nhất vài câu).");
    const s = p.steps.find((x) => x.key === "analyze");
    if (s?.state === "running") throw new HttpError(409, "Bước này đang chạy");
    await mutate(projectId, (x) => {
      x.direction = direction;
      resetFrom(x, "analyze");
    });
    startAIStep(userId, projectId, "analyze").catch(() => undefined);
    return getProject(userId, projectId);
  }
  if (key === "rerun") {
    const target = String(payload.step);
    if (!["analyze", "blueprint", "build"].includes(target)) throw new HttpError(400, "Bước không chạy lại được");
    await mutate(projectId, (x) => resetFrom(x, target));
    startAIStep(userId, projectId, target as "analyze").catch(() => undefined);
    return getProject(userId, projectId);
  }
  assertStep(p, key);

  if (p.external && EXTERNAL_MANUAL_STEPS.includes(key)) {
    if (payload.manual !== true) throw new HttpError(400, "App nhập từ GitHub: bấm «Tôi đã làm xong» sau khi tự làm bước này.");
    const appUrl = typeof payload.appUrl === "string" && /^https:\/\/\S{4,300}$/.test(payload.appUrl.trim()) ? payload.appUrl.trim() : undefined;
    await mutate(projectId, (x) => {
      if (appUrl && x.external) x.external.appUrl = appUrl;
      setStep(x, key, "done", { evidence: { manual: true, external: true } });
    });
    return getProject(userId, projectId);
  }

  switch (key) {
    case "brief_review": {
      const brief = { ...p.brief, ...(payload.brief as Partial<IdeaBrief> | undefined) } as IdeaBrief;
      await mutate(projectId, (x) => {
        x.brief = brief;
        x.name = brief.appName || x.name;
        setStep(x, "brief_review", "done");
      });
      startAIStep(userId, projectId, "blueprint").catch(() => undefined);
      break;
    }
    case "blueprint_review": {
      const notes = typeof payload.styleNotes === "string" ? payload.styleNotes.trim().slice(0, 2000) : undefined;
      if (notes) {
        const q = quickPolicyCheck(notes);
        if (!q.allowed) throw new HttpError(422, q.reasons.join("; "));
      }
      const design = normalizeDesign(payload.design);
      await mutate(projectId, (x) => {
        if (x.blueprint && notes !== undefined) x.blueprint.styleNotes = notes || undefined;
        if (x.blueprint && payload.design !== undefined) x.blueprint.design = design;
        setStep(x, "blueprint_review", "done");
      });
      startAIStep(userId, projectId, "build").catch(() => undefined);
      break;
    }
    case "qa": {
      const v = p.versions.find((x) => x.version === p.currentVersion);
      const qa = qaCheck(v?.html ?? "");
      await mutate(projectId, (x) => {
        setStep(x, "qa", qa.passed ? "done" : "failed", { evidence: qa, error: qa.passed ? undefined : "Kiểm thử chưa đạt" });
        if (qa.passed) setStep(x, "preview_review", "waiting_user");
      });
      break;
    }
    case "preview_review":
      await mutate(projectId, (x) => setStep(x, "preview_review", "done"));
      break;
    case "testnet_register":
    case "mainnet_register": {
      const network: Network = key === "testnet_register" ? "testnet" : "mainnet";
      const apiKey = String(payload.apiKey ?? "").trim();
      const validationKey = String(payload.validationKey ?? "").trim();
      if (!apiKey || !validationKey) throw new HttpError(400, "Cần nhập API key và validation key");
      if (apiKey.split(/\s+/).length >= 12) {
        throw new HttpError(400, "Có vẻ bạn đã dán passphrase ví. KHÔNG BAO GIỜ chia sẻ passphrase. Hãy dán API key của app.");
      }
      await mutate(projectId, (x) => {
        x.registrations[network] = {
          network,
          appName: x.name,
          encryptedApiKey: encrypt(apiKey),
          validationKey,
          walletAddress: String(payload.walletAddress ?? "").trim() || undefined,
          sandbox: Boolean(payload.sandbox),
          registeredAt: now(),
        };
        x.deployments[network] = {
          network,
          hostSlug: network === "testnet" ? `${x.slug}-test` : x.slug,
          version: x.currentVersion,
          deployedAt: now(),
        };
        setStep(x, key, "done", { evidence: { hostSlug: x.deployments[network]!.hostSlug } });
      });
      emitEvent("app.deployed", { projectId, name: p.name, network, hostSlug: network === "testnet" ? `${p.slug}-test` : p.slug }).catch(() => undefined);
      await audit(userId, `register_${network}`, projectId);
      break;
    }
    case "testnet_verify":
      if (!p.registrations.testnet?.validationKey) throw new HttpError(400, "Chưa có validation key");
      await mutate(projectId, (x) => setStep(x, "testnet_verify", "done"));
      break;
    case "testnet_payment":
    case "mainnet_smoke": {
      const network: Network = key === "testnet_payment" ? "testnet" : "mainnet";
      const pay = await read((db) => db.payments.find((x) => x.projectId === projectId && x.network === network && x.status === "completed"));
      if (!pay) throw new HttpError(409, `Chưa thấy giao dịch ${network === "testnet" ? "Test-Pi" : "Mainnet"} nào hoàn tất. Hãy thực hiện thanh toán trong app rồi bấm lại.`);
      await mutate(projectId, (x) => setStep(x, key, "done", { evidence: { paymentId: pay.id, txid: pay.txid, amount: pay.amount } }));
      break;
    }
    case "mainnet_checklist": {
      const manual = (payload.checklist ?? {}) as Record<string, boolean>;
      const auto = await autoChecklist(p);
      const all = { ...auto, ...Object.fromEntries(MAINNET_CHECKLIST.filter((c) => !c.auto).map((c) => [c.key, Boolean(manual[c.key])])) };
      const missing = MAINNET_CHECKLIST.filter((c) => !all[c.key]);
      await mutate(projectId, (x) => {
        x.checklist = all;
        if (!missing.length) setStep(x, "mainnet_checklist", "done");
      });
      if (missing.length) throw new HttpError(409, "Còn thiếu: " + missing.map((m) => m.label).join("; "));
      break;
    }
    case "domain_link":
      await mutate(projectId, (x) => setStep(x, "domain_link", "done", { evidence: { domainPi: x.domainPi, skipped: !x.domainPi } }));
      break;
    case "launch":
      await mutate(projectId, (x) => setStep(x, "launch", "done"));
      break;
    default:
      throw new HttpError(400, "Hành động không hợp lệ");
  }
  return getProject(userId, projectId);
}

export async function autoChecklist(p: Project) {
  if (p.external) {
    // App nhập từ GitHub: các mục kỹ thuật đã đạt khi audit 100%; thanh toán thử do chủ app xác nhận
    const paid = p.steps.find((s) => s.key === "testnet_payment")?.state === "done";
    return { testnet_payment_ok: paid, has_legal: true, uses_runtime: true, mobile_ready: true } as Record<string, boolean>;
  }
  const v = p.versions.find((x) => x.version === p.currentVersion);
  const qa = qaCheck(v?.html ?? "");
  const get = (k: string) => qa.checks.find((c) => c.key === k)?.ok ?? false;
  const testnetPay = await read((db) => db.payments.some((x) => x.projectId === p.id && x.network === "testnet" && x.status === "completed"));
  return {
    testnet_payment_ok: testnetPay,
    has_legal: get("terms") && get("privacy"),
    uses_runtime: get("runtime"),
    mobile_ready: get("viewport"),
  } as Record<string, boolean>;
}

/** Chỉnh sửa app bằng chat → tạo phiên bản mới; tự cập nhật bản Testnet (Mainnet cần bấm phát hành). */
/** Sửa app bằng chat — chạy nền (tránh timeout khi AI viết lại cả file); UI poll theo project.chatBusy. */
export async function chatEdit(userId: string, projectId: string, instruction: string) {
  const p = await getProject(userId, projectId);
  if (!instruction.trim()) throw new HttpError(400, "Hãy nhập yêu cầu");
  if (instruction.length > MAX_TEXT) throw new HttpError(413, `Yêu cầu quá dài (tối đa ${MAX_TEXT} ký tự).`);
  if (p.chatBusy || jobs.has(projectId)) throw new HttpError(409, "AI đang làm việc với dự án này, hãy đợi xong.");
  if (!p.versions.length) throw new HttpError(400, "App chưa được sinh");
  const q = quickPolicyCheck(instruction);
  if (!q.allowed) throw new HttpError(422, q.reasons.join("; "));
  const updated = await mutate(projectId, (x) => {
    x.chat.push({ role: "user", text: instruction, at: now() });
    x.chatBusy = true;
  });
  jobs.add(projectId);
  runChatEdit(updated, instruction)
    .catch(() => undefined)
    .finally(() => {
      jobs.delete(projectId);
      live.delete(projectId);
    });
  return updated;
}

async function runChatEdit(p: Project, instruction: string) {
  try {
    const { html, summary, warnings } = await editApp(p, instruction, liveSink(p.id, "edit"));
    const qa = qaCheck(html);
    await mutate(p.id, (x) => {
      const version = (x.versions.at(-1)?.version ?? 0) + 1;
      x.versions.push({ version, html, changelog: summary, createdBy: "ai", createdAt: now() });
      x.currentVersion = version;
      if (x.deployments.testnet) x.deployments.testnet = { ...x.deployments.testnet, version, deployedAt: now() };
      const note = qa.passed ? "" : " ⚠️ Kiểm thử chưa đạt: " + qa.checks.filter((c) => !c.ok).map((c) => c.label).join(", ");
      x.chat.push({ role: "assistant", text: `v${version}: ${summary}${warnings.length ? " (" + warnings.join("; ") + ")" : ""}${note}`, at: now() });
      x.chatBusy = false;
    });
    emitEvent("app.edited", { projectId: p.id, name: p.name, instruction: instruction.slice(0, 300), summary }).catch(() => undefined);
    syncGit(p.id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await mutate(p.id, (x) => {
      x.chat.push({ role: "assistant", text: "Lỗi: " + msg, at: now() });
      x.chatBusy = false;
    });
  }
}

export async function setVersion(userId: string, projectId: string, version: number, publishTo?: Network) {
  const p = await getProject(userId, projectId);
  if (!p.versions.some((v) => v.version === version)) throw new HttpError(404, "Không có phiên bản này");
  const r = await mutate(projectId, (x) => {
    x.currentVersion = version;
    if (x.deployments.testnet) x.deployments.testnet = { ...x.deployments.testnet, version, deployedAt: now() };
    if (publishTo === "mainnet") {
      if (!x.deployments.mainnet) throw new HttpError(409, "Chưa cấu hình Mainnet");
      x.deployments.mainnet = { ...x.deployments.mainnet, version, deployedAt: now() };
    }
  });
  syncGit(projectId);
  return r;
}

/** Ẩn bí mật trước khi trả về trình duyệt. */
export function publicProject(p: Project) {
  const regs = Object.fromEntries(
    Object.entries(p.registrations).map(([k, r]) => [k, r ? { ...r, encryptedApiKey: r.encryptedApiKey ? "••••" : undefined } : r]),
  );
  return { ...p, registrations: regs, versions: p.versions.map(({ html, ...v }) => ({ ...v, size: html.length })) };
}

/* ---------- Hồ sơ niêm yết (listing) ---------- */
const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function updateListing(userId: string, projectId: string, patch: Record<string, unknown>) {
  await getProject(userId, projectId);
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);
  return mutate(projectId, (x) => {
    const l = (x.listing ??= {});
    for (const [k, n] of [["nameEn", 40], ["taglineEn", 90], ["descShortEn", 160], ["descLongEn", 1500], ["category", 40], ["demoScript", 4000]] as const) {
      if (k in patch) l[k] = str(patch[k], n) || undefined;
    }
    if ("keywords" in patch && Array.isArray(patch.keywords)) l.keywords = patch.keywords.map((k) => String(k).slice(0, 30)).slice(0, 10);
    if ("demoVideoDone" in patch) l.demoVideoDone = Boolean(patch.demoVideoDone);
    if (typeof patch.addPreview === "string") {
      const img = patch.addPreview;
      if (!IMG_RE.test(img) || img.length > 800_000) throw new HttpError(400, "Ảnh không hợp lệ hoặc quá lớn (tối đa ~600KB).");
      l.previews = [...(l.previews ?? []), img].slice(-5);
    }
    if (typeof patch.removePreview === "number") l.previews = (l.previews ?? []).filter((_, i) => i !== patch.removePreview);
    l.updatedAt = now();
  });
}

export async function generateProjectListing(userId: string, projectId: string) {
  const p = await getProject(userId, projectId);
  if (!p.brief && !p.external) throw new HttpError(400, "Hãy hoàn tất bước phân tích ý tưởng trước.");
  const gen = await generateListing(p);
  return mutate(projectId, (x) => {
    const l = (x.listing ??= {});
    for (const [k, v] of Object.entries(gen)) if (v !== undefined && v !== "") (l as Record<string, unknown>)[k] = v;
    l.updatedAt = now();
  });
}

const URL_RE = /^https:\/\/[^\s<>"']{4,300}$/;
export async function updateHackathon(userId: string, projectId: string, patch: Record<string, unknown>) {
  await getProject(userId, projectId);
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);
  const url = (v: unknown) => {
    const u = str(v, 300);
    if (!u) return undefined;
    if (!URL_RE.test(u)) throw new HttpError(400, "Link phải bắt đầu bằng https://");
    return u;
  };
  return mutate(projectId, (x) => {
    const h = (x.hackathon ??= {});
    if ("teamName" in patch) h.teamName = str(patch.teamName, 60) || undefined;
    if ("notes" in patch) h.notes = str(patch.notes, 2000) || undefined;
    if ("pinetUrl" in patch) h.pinetUrl = url(patch.pinetUrl);
    if ("videoUrl" in patch) h.videoUrl = url(patch.videoUrl);
    for (const k of ["pinetDone", "submitted"] as const) if (k in patch) h[k] = Boolean(patch[k]);
    if ("members" in patch && Array.isArray(patch.members)) {
      h.members = patch.members.slice(0, 10).map((m) => {
        const o = (m ?? {}) as Record<string, unknown>;
        return { name: str(o.name, 60) ?? "", piUsername: str(o.piUsername, 40)?.replace(/^@/, "") || undefined, role: str(o.role, 40) || undefined, registered: Boolean(o.registered) };
      }).filter((m) => m.name || m.piUsername);
    }
    if (h.videoUrl && x.listing) x.listing.demoVideoDone = true;
    h.updatedAt = now();
  });
}

/* ---------------- Xoá dự án ---------------- */
function assertDeletable(p: Project) {
  if (p.deployments.mainnet) throw new HttpError(409, `«${p.name}» đang chạy Mainnet — không xoá được từ đây để tránh mất app thật.`);
  if (jobs.has(p.id)) throw new HttpError(409, `«${p.name}» đang có AI chạy — chờ xong rồi xoá.`);
}

export async function deleteProject(userId: string, projectId: string) {
  const p = await getProject(userId, projectId);
  assertDeletable(p);
  await write((db) => {
    db.projects = db.projects.filter((x) => x.id !== projectId);
  });
  live.delete(projectId);
  await audit(userId, "delete_project", projectId);
  return { deleted: 1 };
}

/** Dự án lỗi: bước hiện tại «failed» và chưa triển khai. */
export function isFailedProject(p: Project) {
  const cur = p.steps.find((s) => s.state !== "done");
  return !!cur && cur.state === "failed" && !p.deployments.testnet && !p.deployments.mainnet && !jobs.has(p.id);
}

export async function deleteFailedProjects(userId: string) {
  const ids = await read((db) => db.projects.filter((p) => p.userId === userId && isFailedProject(p)).map((p) => p.id));
  if (!ids.length) return { deleted: 0 };
  await write((db) => {
    db.projects = db.projects.filter((x) => !ids.includes(x.id));
  });
  for (const id of ids) live.delete(id);
  await audit(userId, "delete_failed_projects", ids.join(","));
  return { deleted: ids.length };
}

/* ---------------- Nhập app có sẵn từ GitHub ---------------- */
export const EXTERNAL_MANUAL_STEPS = ["testnet_register", "testnet_verify", "testnet_payment", "mainnet_checklist", "mainnet_register", "mainnet_smoke"];
const IMPORTED_DONE = ["analyze", "brief_review", "blueprint", "blueprint_review", "build", "qa", "preview_review"];

export async function createImportedProject(userId: string, src: { repo: string; branch: string; framework: string; score: number; name: string; description?: string; appUrl?: string; domainPi?: string }) {
  const dup = await read((db) => db.projects.find((p) => p.userId === userId && p.external?.repo.toLowerCase() === src.repo.toLowerCase()));
  if (dup) throw new HttpError(409, `Repo này đã có trong danh sách dự án («${dup.name}»).`);
  const p = await createProject(userId, { idea: src.description || `App ${src.name} (nhập từ GitHub ${src.repo})`, domainPi: src.domainPi });
  return mutate(p.id, (x) => {
    x.name = src.name.slice(0, 60);
    x.external = { repo: src.repo, branch: src.branch, framework: src.framework, score: src.score, auditAt: now(), appUrl: src.appUrl };
    for (const k of IMPORTED_DONE) setStep(x, k, "done", { evidence: { imported: src.repo } });
    x.chat.push({ role: "assistant", text: `Đã nhập app từ GitHub ${src.repo} (${src.framework}, điểm tích hợp Pi ${src.score}%). App chạy trên hosting riêng; các bước Portal đánh dấu thủ công.`, at: now() });
  });
}
