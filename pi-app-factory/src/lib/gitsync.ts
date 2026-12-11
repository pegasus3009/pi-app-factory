// Đồng bộ Git 2 chiều giữa dự án Factory và repo GitHub pi-app-<slug>.
// - Đẩy (Factory → GitHub): src/index.html = mã nguồn (sửa được), index.html = bản build kèm runtime Pi, validation-key.txt, README.
// - Kéo (GitHub → Factory): khi src/index.html trên GitHub đổi → tạo phiên bản mới trong Factory (cập nhật bản Testnet).
// - Xung đột: cả hai bên cùng đổi kể từ lần đồng bộ trước → dừng, cho người dùng chọn giữ bên nào.
// Token GitHub chỉ nằm trong biến môi trường máy chủ (GITHUB_TOKEN). Webhook ký bằng GITHUB_WEBHOOK_SECRET.
import crypto from "node:crypto";
import { config } from "./config";
import { read, write } from "./db";
import { HttpError } from "./session";
import { bundle, ghHeaders, http, logEvent } from "./plugins";
import { qaCheck } from "./ai/agents";
import type { Project, ProjectIntegrations } from "./types";

type GH = NonNullable<ProjectIntegrations["github"]>;
const env = (k: string) => (process.env[k] || "").trim();
const now = () => new Date().toISOString();
const API = (process.env.GITHUB_API_URL || "https://api.github.com").replace(/\/$/, "");
const SRC = "src/index.html";
export const FACTORY_TAG = "[factory]";

export const gitBlobSha = (s: string) => {
  const buf = Buffer.from(s, "utf8");
  return crypto.createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest("hex");
};

function currentHtml(p: Project) {
  const v = p.versions.find((x) => x.version === p.currentVersion) ?? p.versions.at(-1);
  if (!v) throw new HttpError(400, "App chưa được sinh.");
  return v;
}

async function saveGit(projectId: string, patch: Partial<GH> | null) {
  await write((db) => {
    const x = db.projects.find((q) => q.id === projectId);
    if (!x) return;
    x.integrations ??= {};
    if (patch === null) delete x.integrations.github;
    else x.integrations.github = { ...(x.integrations.github as GH), ...patch } as GH;
  });
}

async function ensureRepo(p: Project) {
  const cur = p.integrations?.github;
  if (cur?.repo) return { repo: cur.repo, branch: cur.branch || "main", created: false };
  const me = await http<{ login: string }>(`${API}/user`, { headers: ghHeaders(), label: "GitHub" });
  const owner = env("GITHUB_OWNER") || me.login;
  const name = `pi-app-${p.slug}`.slice(0, 90);
  const meta = await fetch(`${API}/repos/${owner}/${name}`, { headers: ghHeaders() });
  let branch = "main";
  let created = false;
  if (meta.ok) branch = ((await meta.json()) as { default_branch: string }).default_branch;
  else {
    const createUrl = owner.toLowerCase() === me.login.toLowerCase() ? `${API}/user/repos` : `${API}/orgs/${owner}/repos`;
    const r = await http<{ default_branch: string }>(createUrl, {
      method: "POST",
      headers: ghHeaders(),
      label: "GitHub tạo repo",
      body: JSON.stringify({ name, description: `${p.name} — Pi App (Pi App Factory)`.slice(0, 300), private: env("GITHUB_PRIVATE") !== "false", auto_init: true }),
    });
    branch = r.default_branch || "main";
    created = true;
  }
  return { repo: `${owner}/${name}`, branch, created };
}

async function headOf(repo: string, branch: string) {
  const r = await http<{ object: { sha: string } }>(`${API}/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, { headers: ghHeaders(), label: "GitHub đọc nhánh" });
  return r.object.sha;
}

async function remoteSource(repo: string, ref: string): Promise<{ sha: string; html: string } | null> {
  const r = await fetch(`${API}/repos/${repo}/contents/${SRC}?ref=${ref}`, { headers: ghHeaders(), cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new HttpError(502, `GitHub đọc ${SRC}: ${r.status}`);
  const j = (await r.json()) as { sha: string; content?: string; encoding?: string; download_url?: string };
  let html = j.content && j.encoding === "base64" ? Buffer.from(j.content, "base64").toString("utf8") : "";
  if (!html && j.download_url) html = await fetch(j.download_url, { headers: ghHeaders() }).then((x) => x.text());
  return { sha: j.sha, html };
}

async function ensureHook(repo: string) {
  const secret = env("GITHUB_WEBHOOK_SECRET");
  const base = config.publicBaseUrl.replace(/\/$/, "");
  if (!secret || !/^https:\/\//.test(base)) return false;
  const url = `${base}/api/webhooks/github`;
  try {
    const hooks = await http<{ config: { url?: string } }[]>(`${API}/repos/${repo}/hooks`, { headers: ghHeaders(), label: "GitHub webhook" });
    if (hooks.some((h) => h.config?.url === url)) return true;
    await http(`${API}/repos/${repo}/hooks`, {
      method: "POST",
      headers: ghHeaders(),
      label: "GitHub tạo webhook",
      body: JSON.stringify({ name: "web", active: true, events: ["push"], config: { url, content_type: "json", secret, insecure_ssl: "0" } }),
    });
    return true;
  } catch {
    return false; // token thiếu quyền Webhooks → vẫn kéo thủ công được
  }
}

export interface GitStatus {
  linked: boolean;
  repo?: string;
  url?: string;
  branch?: string;
  syncedVersion?: number;
  currentVersion: number;
  localAhead: boolean;
  remoteAhead: boolean;
  remoteCommit?: string;
  autoPush: boolean;
  hook: boolean;
  conflict?: string;
  at?: string;
  lastPullAt?: string;
}

export async function gitStatus(p: Project): Promise<GitStatus> {
  const g = p.integrations?.github;
  const base: GitStatus = { linked: !!g?.repo, currentVersion: p.currentVersion, localAhead: false, remoteAhead: false, autoPush: g?.autoPush !== false, hook: !!g?.hook };
  if (!g?.repo) return base;
  const branch = g.branch || "main";
  const head = await headOf(g.repo, branch);
  let remoteAhead = false;
  if (head !== g.commit) {
    const src = await remoteSource(g.repo, head);
    remoteAhead = !!src && src.sha !== g.sourceSha;
  }
  const localAhead = g.version !== p.currentVersion;
  return {
    ...base,
    repo: g.repo,
    url: g.url,
    branch,
    syncedVersion: g.version,
    localAhead,
    remoteAhead,
    remoteCommit: head.slice(0, 7),
    conflict: localAhead && remoteAhead ? "Cả Factory và GitHub đều có thay đổi mới. Chọn giữ bên nào." : g.conflict,
    at: g.at,
    lastPullAt: g.lastPullAt,
  };
}

/** Factory → GitHub: một commit gồm mã nguồn + bản build. */
export async function gitPush(p: Project, opts: { force?: boolean } = {}) {
  if (!env("GITHUB_TOKEN")) throw new HttpError(400, "Chưa cấu hình plugin GitHub (GITHUB_TOKEN).");
  const v = currentHtml(p);
  const { repo, branch } = await ensureRepo(p);
  const g = p.integrations?.github;
  const head = await headOf(repo, branch);
  if (g?.repo && head !== g.commit && !opts.force) {
    const src = await remoteSource(repo, head);
    if (src && src.sha !== g.sourceSha) {
      const msg = "GitHub có thay đổi mới chưa kéo về — hãy Kéo về trước, hoặc chọn «Giữ bản Factory».";
      await saveGit(p.id, { conflict: msg });
      throw new HttpError(409, msg);
    }
  }
  const files: Record<string, string> = { [SRC]: v.html };
  try {
    Object.assign(files, bundle(p).files); // index.html (có runtime), validation-key.txt, README.md
  } catch {
    /* chưa triển khai Testnet: chỉ đẩy mã nguồn */
  }
  files["README.md"] =
    (files["README.md"] ?? `# ${p.name}\n`) +
    `\n## Đồng bộ 2 chiều với Pi App Factory\n- Sửa **src/index.html** (mã nguồn). Factory kéo về thành phiên bản mới và cập nhật bản Testnet.\n- index.html là bản build kèm runtime Pi — Factory ghi đè mỗi lần đẩy, đừng sửa trực tiếp.\n- Commit do Factory tạo bắt đầu bằng ${FACTORY_TAG}.\n`;
  files[".factory.json"] = JSON.stringify({ projectId: p.id, slug: p.slug, version: v.version, source: SRC, factory: config.publicBaseUrl }, null, 2) + "\n";

  const baseCommit = await http<{ tree: { sha: string } }>(`${API}/repos/${repo}/git/commits/${head}`, { headers: ghHeaders(), label: "GitHub đọc commit" });
  const tree = await http<{ sha: string }>(`${API}/repos/${repo}/git/trees`, {
    method: "POST",
    headers: ghHeaders(),
    label: "GitHub tạo tree",
    body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree: Object.entries(files).map(([path, content]) => ({ path, mode: "100644", type: "blob", content })) }),
  });
  const commit = await http<{ sha: string }>(`${API}/repos/${repo}/git/commits`, {
    method: "POST",
    headers: ghHeaders(),
    label: "GitHub tạo commit",
    body: JSON.stringify({ message: `${FACTORY_TAG} v${v.version}: ${v.changelog || "cập nhật"}`.slice(0, 300), tree: tree.sha, parents: [head] }),
  });
  await http(`${API}/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    headers: ghHeaders(),
    label: "GitHub cập nhật nhánh",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  const hook = g?.hook || (await ensureHook(repo));
  const url = `https://github.com/${repo}`;
  await saveGit(p.id, { url, repo, branch, version: v.version, commit: commit.sha, sourceSha: gitBlobSha(v.html), at: now(), hook, conflict: undefined, autoPush: g?.autoPush ?? true });
  return { url, message: `Đã đẩy v${v.version} lên ${repo}@${branch}` };
}

/** GitHub → Factory: src/index.html đổi → phiên bản mới. */
export async function gitPull(p: Project, opts: { force?: boolean; source?: "manual" | "webhook" } = {}) {
  const g = p.integrations?.github;
  if (!g?.repo) throw new HttpError(400, "Dự án chưa liên kết GitHub. Bấm «Đẩy lên» một lần để tạo repo.");
  const branch = g.branch || "main";
  const head = await headOf(g.repo, branch);
  if (head === g.commit) return { changed: false, message: "Đã đồng bộ — GitHub không có gì mới." };
  const src = await remoteSource(g.repo, head);
  if (!src || src.sha === g.sourceSha) {
    await saveGit(p.id, { commit: head, lastPullAt: now() });
    return { changed: false, message: `Commit mới ${head.slice(0, 7)} không đổi ${SRC}.` };
  }
  if (g.version !== p.currentVersion && !opts.force) {
    const msg = `Xung đột: Factory có v${p.currentVersion} chưa đẩy, GitHub có ${SRC} mới (${head.slice(0, 7)}). Chọn giữ bên nào.`;
    await saveGit(p.id, { conflict: msg });
    throw new HttpError(409, msg);
  }
  const html = src.html;
  if (!/<html|<body|<!doctype/i.test(html) || html.length > 1_500_000) throw new HttpError(400, `${SRC} không phải trang HTML hợp lệ hoặc quá lớn.`);
  const info = await http<{ commit: { message: string; author?: { name?: string } } }>(`${API}/repos/${g.repo}/commits/${head}`, { headers: ghHeaders(), label: "GitHub đọc commit" });
  const qa = qaCheck(html);
  const title = info.commit.message.split("\n")[0].slice(0, 120);
  let version = 0;
  await write((db) => {
    const x = db.projects.find((q) => q.id === p.id);
    if (!x) return;
    version = (x.versions.at(-1)?.version ?? 0) + 1;
    x.versions.push({ version, html, changelog: `GitHub ${head.slice(0, 7)}: ${title}`, createdBy: "user", createdAt: now() });
    x.currentVersion = version;
    if (x.deployments.testnet) x.deployments.testnet = { ...x.deployments.testnet, version, deployedAt: now() };
    const warn = qa.passed ? "" : " ⚠️ Kiểm thử chưa đạt: " + qa.checks.filter((c) => !c.ok).map((c) => c.label).join(", ");
    x.chat.push({ role: "assistant", text: `v${version}: kéo từ GitHub (${head.slice(0, 7)} — ${title})${warn}`, at: now() });
    x.integrations ??= {};
    x.integrations.github = { ...g, version, commit: head, sourceSha: src.sha, lastPullAt: now(), conflict: undefined };
    x.updatedAt = now();
  });
  await logEvent({ plugin: "github", action: opts.source === "webhook" ? "pull-webhook" : "pull", ok: true, detail: `v${version} ← ${head.slice(0, 7)}`, projectId: p.id });
  return { changed: true, version, message: `Đã kéo ${head.slice(0, 7)} về thành v${version}${qa.passed ? "" : " (kiểm thử chưa đạt — xem chat)"}.` };
}

export async function gitSettings(p: Project, patch: { autoPush?: boolean; unlink?: boolean }) {
  if (patch.unlink) return saveGit(p.id, null);
  if (typeof patch.autoPush === "boolean") await saveGit(p.id, { autoPush: patch.autoPush });
}

/** Gọi sau khi có phiên bản mới trong Factory (AI sửa, chọn phiên bản…). Không ném lỗi. */
export async function autoPush(projectId: string) {
  try {
    if (!env("GITHUB_TOKEN")) return;
    const p = await read((db) => db.projects.find((x) => x.id === projectId));
    const g = p?.integrations?.github;
    if (!p || !g?.repo || g.autoPush === false || g.version === p.currentVersion) return;
    await gitPush(p);
    await logEvent({ plugin: "github", action: "auto-push", ok: true, detail: `v${p.currentVersion}`, projectId });
  } catch (e) {
    await logEvent({ plugin: "github", action: "auto-push", ok: false, detail: e instanceof Error ? e.message : String(e), projectId }).catch(() => undefined);
  }
}

export function verifyWebhook(body: string, signature: string | null) {
  const secret = env("GITHUB_WEBHOOK_SECRET");
  if (!secret || !signature?.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Webhook push: tìm dự án liên kết repo/nhánh và kéo về (bỏ qua commit do chính Factory tạo). */
export async function handlePushEvent(payload: { ref?: string; repository?: { full_name?: string }; head_commit?: { message?: string } | null }) {
  const repo = payload.repository?.full_name?.toLowerCase();
  if (!repo || !payload.ref?.startsWith("refs/heads/")) return { handled: 0 };
  if (payload.head_commit?.message?.startsWith(FACTORY_TAG)) return { handled: 0, skipped: "factory commit" };
  const branch = payload.ref.slice("refs/heads/".length);
  const projects = await read((db) => db.projects.filter((x) => x.integrations?.github?.repo?.toLowerCase() === repo && (x.integrations.github.branch || "main") === branch));
  let handled = 0;
  for (const p of projects) {
    try {
      const r = await gitPull(p, { source: "webhook" });
      if (r.changed) handled++;
    } catch (e) {
      await logEvent({ plugin: "github", action: "pull-webhook", ok: false, detail: e instanceof Error ? e.message : String(e), projectId: p.id });
    }
  }
  return { handled };
}
