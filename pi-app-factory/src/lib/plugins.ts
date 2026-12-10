// Plugin kết nối dịch vụ ngoài — CHỈ QUẢN TRỊ dùng. Bí mật (token/API key) chỉ nằm trong biến môi trường
// trên máy chủ, không bao giờ trả về trình duyệt.
import crypto from "node:crypto";
import { config } from "./config";
import { read, write } from "./db";
import { HttpError } from "./session";
import { injectRuntime } from "./render";
import { HOME, NAV, ONBOARDING, PAY, STYLES } from "./design";
import type { AIRoute, Network, PluginEvent, Project, ProjectIntegrations } from "./types";

export type PluginId = "design" | "pi-mcp" | "github" | "vercel" | "netlify" | "hostinger" | "cloudflare" | "anthropic" | "openai" | "gemini" | "webhook";

const env = (k: string) => (process.env[k] || "").trim();
const now = () => new Date().toISOString();

export const PLUGINS: {
  id: PluginId;
  group: "design" | "code" | "ai" | "hosting" | "domain" | "automation";
  name: string;
  what: string;
  env: { key: string; required: boolean; note: string }[];
  docs: string;
}[] = [
  {
    id: "design",
    group: "design",
    name: "Design reference (tích hợp sẵn)",
    what: "Kho hệ thiết kế chuẩn: phong cách màu/chữ/bo góc + mẫu bố cục trang chủ, onboarding, điều hướng, thanh toán Pi. Chọn ở bước duyệt Blueprint hoặc «Đổi phong cách» sau khi sinh app.",
    env: [],
    docs: "/plugins",
  },
  {
    id: "pi-mcp",
    group: "code",
    name: "Pi Developers MCP (Developer Web Console)",
    what: "Máy chủ MCP chính thức của Pi (developers.minepi.com/mcp) để AI agent tạo app, đặt URL, xác minh domain. Kiểm tra kết nối để xem máy chủ Factory có gọi được và cần xác thực kiểu gì; mỗi dự án có «🤖 Đăng ký bằng AI agent» ở bước đăng ký.",
    env: [],
    docs: "https://developers.minepi.com/agents",
  },
  {
    id: "github",
    group: "code",
    name: "GitHub",
    what: "Đẩy mã nguồn app (index.html, README, validation-key.txt) lên repo pi-app-<slug>; mỗi phiên bản là một commit.",
    env: [
      { key: "GITHUB_TOKEN", required: true, note: "Fine-grained token: quyền Contents + Administration (Read & write) cho các repo pi-app-*; thêm quyền Contents: Read cho các repo muốn «Nhập app» (vd pegasus-ai-studio)" },
      { key: "GITHUB_OWNER", required: false, note: "Tài khoản hoặc tổ chức chứa repo (mặc định: chủ token)" },
      { key: "GITHUB_PRIVATE", required: false, note: "true/false — repo riêng tư (mặc định true)" },
    ],
    docs: "https://github.com/settings/personal-access-tokens",
  },
  {
    id: "anthropic",
    group: "ai",
    name: "Claude (Anthropic)",
    what: "AI hệ thống mặc định. Chọn model cho từng bước ở bảng «Định tuyến AI».",
    env: [{ key: "ANTHROPIC_API_KEY", required: true, note: "console.anthropic.com → API Keys" }],
    docs: "https://console.anthropic.com/settings/keys",
  },
  {
    id: "openai",
    group: "ai",
    name: "ChatGPT (OpenAI hoặc tương thích)",
    what: "Dùng GPT cho một số bước (vd. viết nội dung) qua bảng «Định tuyến AI».",
    env: [
      { key: "OPENAI_API_KEY", required: true, note: "platform.openai.com → API keys" },
      { key: "OPENAI_BASE_URL", required: false, note: "Mặc định https://api.openai.com/v1 (có thể dùng OpenRouter…)" },
    ],
    docs: "https://platform.openai.com/api-keys",
  },
  {
    id: "gemini",
    group: "ai",
    name: "Gemini (Google)",
    what: "Dùng Gemini cho một số bước qua bảng «Định tuyến AI».",
    env: [{ key: "GEMINI_API_KEY", required: true, note: "aistudio.google.com → Get API key" }],
    docs: "https://aistudio.google.com/apikey",
  },
  {
    id: "vercel",
    group: "hosting",
    name: "Vercel",
    what: "Triển khai app tĩnh lên Vercel (pi-app-<slug>.vercel.app). Thanh toán Pi vẫn đi qua backend Factory.",
    env: [
      { key: "VERCEL_TOKEN", required: true, note: "vercel.com/account/tokens" },
      { key: "VERCEL_TEAM_ID", required: false, note: "Nếu triển khai vào team" },
    ],
    docs: "https://vercel.com/account/tokens",
  },
  {
    id: "netlify",
    group: "hosting",
    name: "Netlify",
    what: "Triển khai app tĩnh lên Netlify (<tên>.netlify.app).",
    env: [{ key: "NETLIFY_TOKEN", required: true, note: "app.netlify.com/user/applications → Personal access tokens" }],
    docs: "https://app.netlify.com/user/applications#personal-access-tokens",
  },
  {
    id: "hostinger",
    group: "hosting",
    name: "Hostinger (VPS hiện tại)",
    what: "App đã được Factory phục vụ ngay trên VPS. Plugin này kiểm tra trạng thái VPS và dự án Docker.",
    env: [
      { key: "HOSTINGER_API_TOKEN", required: true, note: "hPanel → Profile → API → tạo token" },
      { key: "HOSTINGER_VPS_ID", required: false, note: "ID máy VPS (để xem trạng thái Docker)" },
      { key: "HOSTINGER_DOCKER_PROJECT", required: false, note: "Tên dự án Docker (mặc định pi-app-factory)" },
    ],
    docs: "https://hpanel.hostinger.com/profile/api",
  },
  {
    id: "cloudflare",
    group: "domain",
    name: "Cloudflare DNS",
    what: "Tạo bản ghi DNS <slug>-test.<domain> và <slug>.<domain> (proxied) trỏ về VPS cho app đã triển khai.",
    env: [
      { key: "CLOUDFLARE_API_TOKEN", required: true, note: "Token quyền Zone.DNS Edit cho domain" },
      { key: "CLOUDFLARE_ZONE_ID", required: true, note: "Cloudflare → domain → Overview → Zone ID" },
      { key: "CLOUDFLARE_DNS_TARGET", required: true, note: "IP VPS (bản ghi A) hoặc tên miền (CNAME), vd. topfine.io" },
      { key: "APPS_BASE_DOMAIN", required: true, note: "Domain gốc cho app, vd. topfine.io (bật hosting theo subdomain)" },
    ],
    docs: "https://dash.cloudflare.com/profile/api-tokens",
  },
  {
    id: "webhook",
    group: "automation",
    name: "Webhook (Zapier / n8n / Make…)",
    what: "Gửi sự kiện app.built, app.edited, app.deployed, app.published, payment.completed tới URL của bạn (ký HMAC-SHA256).",
    env: [
      { key: "WEBHOOK_URLS", required: true, note: "Một hoặc nhiều URL, cách nhau bởi dấu phẩy" },
      { key: "WEBHOOK_SECRET", required: false, note: "Khóa ký header X-PAF-Signature" },
    ],
    docs: "https://n8n.io",
  },
];

export function isConfigured(id: PluginId) {
  const p = PLUGINS.find((x) => x.id === id)!;
  return p.env.filter((e) => e.required).every((e) => !!env(e.key));
}

export async function pluginStatus() {
  const s = await read((db) => db.pluginSettings ?? {});
  return {
    plugins: PLUGINS.map((p) => ({
      ...p,
      configured: isConfigured(p.id),
      env: p.env.map((e) => ({ ...e, set: !!env(e.key) })),
    })),
    aiRoutes: s.aiRoutes ?? {},
    log: (s.log ?? []).slice(-30).reverse(),
  };
}

/* ---------------- HTTP helper ---------------- */
async function http<T = unknown>(url: string, init: RequestInit & { label: string }): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* văn bản */
  }
  if (!res.ok) {
    const b = body as { message?: string; error?: { message?: string } | string; errors?: { message?: string }[] } | null;
    const msg =
      (typeof b === "object" && b && (b.message || (typeof b.error === "string" ? b.error : b.error?.message) || b.errors?.[0]?.message)) ||
      (typeof body === "string" ? body.slice(0, 200) : "");
    throw new HttpError(502, `${init.label}: ${res.status} ${msg}`.trim());
  }
  return body as T;
}

async function logEvent(e: Omit<PluginEvent, "at">) {
  await write((db) => {
    db.pluginSettings ??= {};
    db.pluginSettings.log ??= [];
    db.pluginSettings.log.push({ ...e, at: now() });
    if (db.pluginSettings.log.length > 200) db.pluginSettings.log.splice(0, db.pluginSettings.log.length - 200);
  });
}

/* ---------------- Kiểm tra kết nối ---------------- */
export async function testPlugin(id: PluginId): Promise<string> {
  if (!isConfigured(id)) throw new HttpError(400, "Chưa đặt đủ biến môi trường cho plugin này.");
  try {
    const msg = await testInner(id);
    await logEvent({ plugin: id, action: "test", ok: true, detail: msg });
    return msg;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await logEvent({ plugin: id, action: "test", ok: false, detail: msg });
    throw e;
  }
}

async function testInner(id: PluginId): Promise<string> {
  switch (id) {
    case "pi-mcp": {
      // Thăm dò theo chuẩn MCP: initialize (Streamable HTTP) + metadata OAuth (RFC 9728) nếu bị yêu cầu xác thực
      const url = "https://developers.minepi.com/mcp";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "pi-app-factory", version: "1" } } }),
        signal: AbortSignal.timeout(20_000),
      });
      const auth = res.headers.get("www-authenticate") || "";
      if (res.status === 401) {
        const meta = auth.match(/resource_metadata="([^"]+)"/)?.[1] ?? "https://developers.minepi.com/.well-known/oauth-protected-resource/mcp";
        const m = await fetch(meta, { signal: AbortSignal.timeout(15_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const servers = (m?.authorization_servers ?? []).join(", ");
        return `MCP trả 401 — cần đăng nhập Pi (OAuth). Máy chủ xác thực: ${servers || "không công bố"}. Tích hợp trực tiếp cần luồng OAuth cho từng người dùng; hiện dùng «🤖 Đăng ký bằng AI agent» trong từng dự án.`;
      }
      const text = (await res.text()).slice(0, 300);
      return `MCP phản hồi HTTP ${res.status}. ${text ? "Nội dung: " + text : ""}`;
    }
    case "design":
      return `Kho thiết kế sẵn sàng: ${STYLES.length} phong cách, ${HOME.length} bố cục trang chủ, ${ONBOARDING.length} kiểu onboarding, ${NAV.length} kiểu điều hướng, ${PAY.length} kiểu thanh toán Pi.`;
    case "github": {
      const u = await http<{ login: string }>("https://api.github.com/user", { headers: ghHeaders(), label: "GitHub" });
      return `Đã kết nối GitHub: @${u.login}${env("GITHUB_OWNER") ? ` → repo tạo dưới ${env("GITHUB_OWNER")}` : ""}`;
    }
    case "vercel": {
      const u = await http<{ user: { username: string } }>("https://api.vercel.com/v2/user", { headers: vcHeaders(), label: "Vercel" });
      return `Đã kết nối Vercel: ${u.user.username}`;
    }
    case "netlify": {
      const u = await http<{ email?: string; full_name?: string }>("https://api.netlify.com/api/v1/user", { headers: nfHeaders(), label: "Netlify" });
      return `Đã kết nối Netlify: ${u.full_name || u.email}`;
    }
    case "hostinger": {
      const vms = await http<{ id: number; hostname: string; state: string; plan: string }[]>(
        "https://developers.hostinger.com/api/vps/v1/virtual-machines",
        { headers: hgHeaders(), label: "Hostinger" },
      );
      const list = vms.map((v) => `${v.hostname} (${v.plan}, ${v.state})`).join("; ");
      const vmId = env("HOSTINGER_VPS_ID");
      if (!vmId) return `VPS: ${list}`;
      const proj = env("HOSTINGER_DOCKER_PROJECT") || "pi-app-factory";
      const cs = await http<{ name: string; status: string }[]>(
        `https://developers.hostinger.com/api/vps/v1/virtual-machines/${encodeURIComponent(vmId)}/docker/${encodeURIComponent(proj)}/containers`,
        { headers: hgHeaders(), label: "Hostinger Docker" },
      );
      return `VPS: ${list}. Docker ${proj}: ${cs.map((c) => `${c.name} ${c.status}`).join(", ") || "không có container"}`;
    }
    case "cloudflare": {
      await http("https://api.cloudflare.com/client/v4/user/tokens/verify", { headers: cfHeaders(), label: "Cloudflare" });
      const z = await http<{ result: { name: string } }>(`https://api.cloudflare.com/client/v4/zones/${env("CLOUDFLARE_ZONE_ID")}`, {
        headers: cfHeaders(),
        label: "Cloudflare zone",
      });
      return `Đã kết nối Cloudflare: zone ${z.result.name}; app sẽ ở <slug>.${env("APPS_BASE_DOMAIN")}`;
    }
    case "anthropic": {
      const r = await http<{ data: { id: string }[] }>("https://api.anthropic.com/v1/models?limit=20", {
        headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01" },
        label: "Anthropic",
      });
      return `Claude OK — model: ${r.data.map((m) => m.id).slice(0, 6).join(", ")}`;
    }
    case "openai": {
      const r = await http<{ data: { id: string }[] }>(`${openaiBase()}/models`, {
        headers: { Authorization: `Bearer ${env("OPENAI_API_KEY")}` },
        label: "OpenAI",
      });
      return `OpenAI OK — ${r.data.length} model (vd. ${r.data.map((m) => m.id).filter((x) => /gpt|o\d/.test(x)).slice(0, 5).join(", ")})`;
    }
    case "gemini": {
      const r = await http<{ models: { name: string }[] }>("https://generativelanguage.googleapis.com/v1beta/models?pageSize=50", {
        headers: { "x-goog-api-key": env("GEMINI_API_KEY") },
        label: "Gemini",
      });
      return `Gemini OK — ${r.models.map((m) => m.name.replace("models/", "")).filter((x) => x.includes("gemini")).slice(0, 5).join(", ")}`;
    }
    case "webhook": {
      const n = await emitEvent("ping", { message: "Pi App Factory webhook test" }, true);
      return `Đã gửi sự kiện ping tới ${n} URL.`;
    }
  }
}

/* ---------------- Gói file app để xuất bản ra ngoài ---------------- */
function bundle(p: Project, network: Network = "testnet") {
  const d = p.deployments[network];
  if (!d) throw new HttpError(400, `Hãy triển khai ${network === "testnet" ? "Testnet" : "Mainnet"} trong Factory trước (cần backend thanh toán và validation key).`);
  const version = p.versions.find((v) => v.version === d.version) ?? p.versions.find((v) => v.version === p.currentVersion);
  if (!version) throw new HttpError(400, "App chưa được sinh.");
  const reg = p.registrations[network];
  const html = injectRuntime(version.html, {
    hostSlug: d.hostSlug,
    network,
    sandbox: reg?.sandbox,
    apiBase: config.publicBaseUrl.replace(/\/$/, ""),
  });
  const files: Record<string, string> = { "index.html": html };
  if (reg?.validationKey) files["validation-key.txt"] = reg.validationKey;
  files["README.md"] = `# ${p.name}

${p.brief?.tagline ?? p.idea}

- Phiên bản: v${version.version} (${network})
- Sinh bởi Pi App Factory — ${config.publicBaseUrl}
- Đăng nhập & thanh toán Pi đi qua backend Factory: ${config.publicBaseUrl}/api/apps/${d.hostSlug}/payments/
- Khi đổi domain, cập nhật App URL trên Pi Developer Portal và giữ file validation-key.txt ở gốc domain.
`;
  return { files, version: version.version, changelog: version.changelog, hostSlug: d.hostSlug };
}

async function saveIntegration<K extends keyof ProjectIntegrations>(projectId: string, key: K, value: ProjectIntegrations[K]) {
  await write((db) => {
    const x = db.projects.find((q) => q.id === projectId);
    if (!x) return;
    x.integrations ??= {};
    x.integrations[key] = value;
    x.updatedAt = now();
  });
}

/* ---------------- GitHub ---------------- */
const ghHeaders = () => ({
  Authorization: `Bearer ${env("GITHUB_TOKEN")}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "pi-app-factory",
});

async function githubPush(p: Project) {
  const b = bundle(p);
  const me = await http<{ login: string }>("https://api.github.com/user", { headers: ghHeaders(), label: "GitHub" });
  const owner = env("GITHUB_OWNER") || me.login;
  const repo = `pi-app-${p.slug}`.slice(0, 90);
  const repoUrl = `https://api.github.com/repos/${owner}/${repo}`;
  const exists = await fetch(repoUrl, { headers: ghHeaders() }).then((r) => r.ok);
  if (!exists) {
    const createUrl = owner.toLowerCase() === me.login.toLowerCase() ? "https://api.github.com/user/repos" : `https://api.github.com/orgs/${owner}/repos`;
    await http(createUrl, {
      method: "POST",
      headers: ghHeaders(),
      label: "GitHub tạo repo",
      body: JSON.stringify({
        name: repo,
        description: `${p.name} — Pi App (Pi App Factory)`.slice(0, 300),
        private: env("GITHUB_PRIVATE") !== "false",
        auto_init: true,
      }),
    });
  }
  let commit = "";
  for (const [path, content] of Object.entries(b.files)) {
    const cur = await fetch(`${repoUrl}/contents/${path}`, { headers: ghHeaders() }).then((r) => (r.ok ? (r.json() as Promise<{ sha: string }>) : null));
    const r = await http<{ commit: { sha: string } }>(`${repoUrl}/contents/${path}`, {
      method: "PUT",
      headers: ghHeaders(),
      label: `GitHub ghi ${path}`,
      body: JSON.stringify({
        message: `v${b.version}: ${b.changelog || "cập nhật"} (${path})`.slice(0, 200),
        content: Buffer.from(content, "utf8").toString("base64"),
        ...(cur?.sha ? { sha: cur.sha } : {}),
      }),
    });
    commit = r.commit.sha;
  }
  const url = `https://github.com/${owner}/${repo}`;
  await saveIntegration(p.id, "github", { url, repo: `${owner}/${repo}`, version: b.version, commit, at: now() });
  return { url, message: `Đã đẩy v${b.version} lên ${owner}/${repo}` };
}

/* ---------------- Vercel ---------------- */
const vcHeaders = () => ({ Authorization: `Bearer ${env("VERCEL_TOKEN")}`, "Content-Type": "application/json" });

async function vercelDeploy(p: Project) {
  const b = bundle(p);
  const team = env("VERCEL_TEAM_ID") ? `?teamId=${encodeURIComponent(env("VERCEL_TEAM_ID"))}` : "";
  const name = `pi-app-${p.slug}`.slice(0, 90);
  const r = await http<{ id: string; url: string; alias?: string[] }>(`https://api.vercel.com/v13/deployments${team}`, {
    method: "POST",
    headers: vcHeaders(),
    label: "Vercel",
    body: JSON.stringify({
      name,
      target: "production",
      files: Object.entries(b.files).map(([file, data]) => ({ file, data, encoding: "utf-8" })),
      projectSettings: { framework: null, buildCommand: null, outputDirectory: null, installCommand: null },
    }),
  });
  const url = `https://${r.alias?.[0] ?? `${name}.vercel.app`}`;
  await saveIntegration(p.id, "vercel", { url, deploymentId: r.id, version: b.version, at: now() });
  return { url, message: `Đã triển khai v${b.version} lên Vercel (${r.url}). Nhớ cập nhật App URL trên Pi Portal nếu dùng domain này.` };
}

/* ---------------- Netlify ---------------- */
const nfHeaders = () => ({ Authorization: `Bearer ${env("NETLIFY_TOKEN")}` });

async function netlifyDeploy(p: Project) {
  const b = bundle(p);
  let siteId = p.integrations?.netlify?.siteId;
  let url = p.integrations?.netlify?.url;
  if (!siteId) {
    const name = `pi-app-${p.slug}-${crypto.randomBytes(2).toString("hex")}`.slice(0, 60);
    const s = await http<{ id: string; ssl_url: string; url: string }>("https://api.netlify.com/api/v1/sites", {
      method: "POST",
      headers: { ...nfHeaders(), "Content-Type": "application/json" },
      label: "Netlify tạo site",
      body: JSON.stringify({ name }),
    });
    siteId = s.id;
    url = s.ssl_url || s.url;
  }
  const sha = (s: string) => crypto.createHash("sha1").update(s, "utf8").digest("hex");
  const digest = Object.fromEntries(Object.entries(b.files).map(([f, c]) => [`/${f}`, sha(c)]));
  const d = await http<{ id: string; required?: string[] }>(`https://api.netlify.com/api/v1/sites/${siteId}/deploys`, {
    method: "POST",
    headers: { ...nfHeaders(), "Content-Type": "application/json" },
    label: "Netlify deploy",
    body: JSON.stringify({ files: digest }),
  });
  const need = new Set(d.required ?? []);
  for (const [f, c] of Object.entries(b.files)) {
    if (!need.has(sha(c))) continue;
    await http(`https://api.netlify.com/api/v1/deploys/${d.id}/files/${f}`, {
      method: "PUT",
      headers: { ...nfHeaders(), "Content-Type": "application/octet-stream" },
      label: `Netlify tải ${f}`,
      body: c,
    });
  }
  await saveIntegration(p.id, "netlify", { url: url!, siteId, deploymentId: d.id, version: b.version, at: now() });
  return { url: url!, message: `Đã triển khai v${b.version} lên Netlify.` };
}

/* ---------------- Hostinger ---------------- */
const hgHeaders = () => ({ Authorization: `Bearer ${env("HOSTINGER_API_TOKEN")}`, Accept: "application/json" });

/* ---------------- Cloudflare DNS ---------------- */
const cfHeaders = () => ({ Authorization: `Bearer ${env("CLOUDFLARE_API_TOKEN")}`, "Content-Type": "application/json" });

async function cloudflareDns(p: Project) {
  const base = env("APPS_BASE_DOMAIN");
  const target = env("CLOUDFLARE_DNS_TARGET");
  const zone = env("CLOUDFLARE_ZONE_ID");
  const hosts = (["testnet", "mainnet"] as const).map((n) => p.deployments[n]?.hostSlug).filter(Boolean) as string[];
  if (!hosts.length) throw new HttpError(400, "Hãy triển khai Testnet/Mainnet trước để có tên miền con.");
  const type = /^\d{1,3}(\.\d{1,3}){3}$/.test(target) ? "A" : "CNAME";
  const done: string[] = [];
  for (const h of hosts) {
    const name = `${h}.${base}`;
    const found = await http<{ result: { id: string }[] }>(
      `https://api.cloudflare.com/client/v4/zones/${zone}/dns_records?name=${encodeURIComponent(name)}`,
      { headers: cfHeaders(), label: "Cloudflare tra cứu" },
    );
    const body = JSON.stringify({ type, name, content: target, proxied: true, ttl: 1, comment: "Pi App Factory" });
    if (found.result[0]) {
      await http(`https://api.cloudflare.com/client/v4/zones/${zone}/dns_records/${found.result[0].id}`, {
        method: "PUT",
        headers: cfHeaders(),
        label: "Cloudflare cập nhật",
        body,
      });
    } else {
      await http(`https://api.cloudflare.com/client/v4/zones/${zone}/dns_records`, { method: "POST", headers: cfHeaders(), label: "Cloudflare tạo", body });
    }
    done.push(name);
  }
  await saveIntegration(p.id, "cloudflare", { hosts: done, at: now() });
  return {
    url: `https://${done[0]}`,
    message: `Đã tạo/cập nhật DNS: ${done.join(", ")} → ${target} (proxied). Máy chủ cần nhận các tên miền con này (nginx server_name *.${base} + chứng chỉ phủ *.${base}).`,
  };
}

/* ---------------- Hành động plugin trên một dự án ---------------- */
export async function runProjectPlugin(p: Project, id: PluginId) {
  if (!isConfigured(id)) throw new HttpError(400, "Plugin chưa được cấu hình (thiếu biến môi trường).");
  try {
    const out =
      id === "github" ? await githubPush(p) : id === "vercel" ? await vercelDeploy(p) : id === "netlify" ? await netlifyDeploy(p) : id === "cloudflare" ? await cloudflareDns(p) : null;
    if (!out) throw new HttpError(400, "Plugin này không có hành động theo dự án.");
    await logEvent({ plugin: id, action: "publish", ok: true, detail: out.message, projectId: p.id });
    emitEvent("app.published", { projectId: p.id, name: p.name, plugin: id, url: out.url }).catch(() => undefined);
    return out;
  } catch (e) {
    await logEvent({ plugin: id, action: "publish", ok: false, detail: e instanceof Error ? e.message : String(e), projectId: p.id });
    throw e;
  }
}

/* ---------------- Webhook ---------------- */
export async function emitEvent(event: string, data: Record<string, unknown>, throwOnError = false): Promise<number> {
  const urls = env("WEBHOOK_URLS")
    .split(",")
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//.test(u));
  if (!urls.length) return 0;
  const body = JSON.stringify({ event, at: now(), source: config.publicBaseUrl, data });
  const sig = env("WEBHOOK_SECRET") ? "sha256=" + crypto.createHmac("sha256", env("WEBHOOK_SECRET")).update(body).digest("hex") : "";
  const results = await Promise.allSettled(
    urls.map((u) =>
      fetch(u, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "pi-app-factory-webhook", "X-PAF-Event": event, ...(sig ? { "X-PAF-Signature": sig } : {}) },
        body,
        signal: AbortSignal.timeout(8000),
      }).then((r) => {
        if (!r.ok) throw new Error(`${u}: ${r.status}`);
      }),
    ),
  );
  const failed = results.filter((r) => r.status === "rejected").map((r) => String((r as PromiseRejectedResult).reason));
  if (event !== "ping") await logEvent({ plugin: "webhook", action: event, ok: !failed.length, detail: failed.join("; ") || `${urls.length} URL` });
  if (failed.length && throwOnError) throw new HttpError(502, "Webhook lỗi: " + failed.join("; "));
  return urls.length;
}

/* ---------------- Định tuyến AI theo bước ---------------- */
export const AI_STAGES = [
  { stage: "analyze", label: "Phân tích ý tưởng" },
  { stage: "policy_redirect", label: "Gợi ý hướng đi an toàn" },
  { stage: "blueprint", label: "Blueprint" },
  { stage: "build", label: "Sinh app" },
  { stage: "edit", label: "Sửa app (chat / chạm để sửa)" },
] as const;

export async function getAIRoute(stage: string): Promise<AIRoute | undefined> {
  const r = await read((db) => db.pluginSettings?.aiRoutes?.[stage]);
  if (!r) return undefined;
  if (r.provider === "openai" && !env("OPENAI_API_KEY")) return undefined;
  if (r.provider === "gemini" && !env("GEMINI_API_KEY")) return undefined;
  return r;
}

export async function setAIRoutes(routes: Record<string, AIRoute | null>) {
  const valid = new Set<string>(AI_STAGES.map((s) => s.stage));
  await write((db) => {
    db.pluginSettings ??= {};
    db.pluginSettings.aiRoutes ??= {};
    for (const [stage, r] of Object.entries(routes)) {
      if (!valid.has(stage)) continue;
      if (!r || !r.model?.trim()) {
        delete db.pluginSettings.aiRoutes[stage];
        continue;
      }
      if (!["anthropic", "openai", "gemini"].includes(r.provider)) throw new HttpError(400, "Nhà cung cấp không hợp lệ");
      const priceIn = Number(r.priceIn);
      const priceOut = Number(r.priceOut);
      if (!(priceIn >= 0 && priceOut >= 0)) throw new HttpError(400, "Giá không hợp lệ");
      db.pluginSettings.aiRoutes[stage] = { provider: r.provider, model: r.model.trim().slice(0, 100), priceIn, priceOut };
    }
  });
}

export const openaiBase = () => (env("OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
