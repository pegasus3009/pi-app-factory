// Kiểm tra (audit) mức tích hợp Pi của một repo GitHub có sẵn (kể cả repo Lovable đã đồng bộ GitHub).
// Chỉ ĐỌC mã nguồn công khai (hoặc qua GITHUB_TOKEN của quản trị nếu có). Không ghi gì vào repo.
import { HttpError } from "./session";

export type AuditStatus = "ok" | "warn" | "fail" | "na";
export interface AuditItem {
  id: string;
  title: string;
  status: AuditStatus;
  detail: string;
  files?: string[];
  fix?: string;
}
export interface AuditResult {
  repo: string;
  branch: string;
  framework: string;
  scanned: number;
  score: number;
  items: AuditItem[];
  fixPrompt: string;
  at: string;
}

const CODE_RE = /\.(tsx?|jsx?|mjs|cjs|html|vue|svelte)$/i;
const SKIP_RE = /(^|\/)(node_modules|dist|build|\.next|\.git|coverage|vendor)\//;
const MAX_FILES = 140;

export function parseRepo(input: string): { owner: string; repo: string; branch?: string } {
  const s = input.trim().replace(/\.git$/, "").replace(/\/$/, "");
  const m = s.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)(?:\/tree\/([\w./-]+))?/i) || s.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) throw new HttpError(400, "Link GitHub chưa đúng. Ví dụ: https://github.com/ten-ban/ten-repo");
  return { owner: m[1], repo: m[2], branch: m[3] };
}

function headers(): HeadersInit {
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "pi-app-factory" };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(url: string): Promise<T> {
  let r = await fetch(url, { headers: headers(), cache: "no-store" });
  // Token quản trị hết hạn/sai → thử lại không token (repo công khai vẫn đọc được)
  if (r.status === 401 && process.env.GITHUB_TOKEN) r = await fetch(url, { headers: { Accept: "application/vnd.github+json", "User-Agent": "pi-app-factory" }, cache: "no-store" });
  if (r.status === 401) throw new HttpError(502, "GitHub từ chối xác thực. Nhờ quản trị kiểm tra plugin GitHub.");
  if (r.status === 404)
    throw new HttpError(
      404,
      process.env.GITHUB_TOKEN
        ? "Không thấy repo. Kiểm tra lại link; nếu repo riêng tư, token GitHub trong 🔌 Plugin cần được cấp quyền đọc (Contents: Read) cho repo này."
        : "Không thấy repo. Repo riêng tư cần token GitHub: quản trị vào ☰ Thêm → 🔌 Plugin kết nối → GitHub để cấu hình (cấp quyền Contents: Read cho repo này). Hoặc chuyển repo sang công khai.",
    );
  if (r.status === 403) throw new HttpError(429, "GitHub đang giới hạn lượt đọc. Thử lại sau ít phút hoặc nhờ quản trị cấu hình plugin GitHub.");
  if (!r.ok) throw new HttpError(502, `GitHub lỗi ${r.status}`);
  return r.json() as Promise<T>;
}

async function raw(owner: string, repo: string, branch: string, path: string) {
  const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${path.split("/").map(encodeURIComponent).join("/")}`, {
    headers: process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {},
    cache: "no-store",
  });
  return r.ok ? r.text() : "";
}

/** Đọc repo: danh sách đường dẫn + nội dung các file mã (giới hạn). */
export async function fetchRepo(input: string) {
  const { owner, repo, branch: b } = parseRepo(input);
  const meta = await gh<{ default_branch: string; full_name: string }>(`https://api.github.com/repos/${owner}/${repo}`);
  const branch = b || meta.default_branch;
  const tree = await gh<{ tree: { path: string; type: string; size?: number }[] }>(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
  );
  const paths = tree.tree.filter((t) => t.type === "blob").map((t) => t.path).filter((p) => !SKIP_RE.test(p));
  const want = paths
    .filter((p) => (CODE_RE.test(p) || /(^|\/)(package\.json|\.env[\w.-]*|validation-key\.txt|vercel\.json|netlify\.toml)$/.test(p)) && !/\.(test|spec|d)\.[jt]sx?$/.test(p))
    .filter((p) => (tree.tree.find((t) => t.path === p)?.size ?? 0) < 200_000)
    .sort((a, b2) => score(b2) - score(a))
    .slice(0, MAX_FILES);
  const files: Record<string, string> = {};
  for (let i = 0; i < want.length; i += 10) {
    const chunk = want.slice(i, i + 10);
    const texts = await Promise.all(chunk.map((p) => raw(owner, repo, branch, p)));
    chunk.forEach((p, j) => (files[p] = texts[j]));
  }
  return { repo: meta.full_name, branch, paths, files };
}

// Ưu tiên file có khả năng chứa logic Pi
function score(p: string) {
  let s = 0;
  if (/pi|payment|auth|sdk/i.test(p)) s += 5;
  if (/index\.html$|package\.json$|\.env/.test(p)) s += 6;
  if (/supabase\/functions|api\/|server|pages\/api|app\/api/i.test(p)) s += 4;
  if (/src\//.test(p)) s += 1;
  return s;
}

/** Chấm các tiêu chí tích hợp Pi trên nội dung repo (thuần, dễ test). */
/** Bỏ chú thích để không bắt nhầm chữ trong comment (giữ nguyên "https://"). */
export function stripComments(src: string) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .split("\n")
    .map((l) => l.replace(/(^|[^:"'`\\])\/\/.*$/, "$1"))
    .join("\n");
}

const PUBLIC_ENV_RE = /(PUBLISHABLE|ANON|_URL$|PROJECT_ID|PROJECT_REF|_SANDBOX$|_APP_ID$|_SITE_)/;
const SECRET_ENV_RE = /(SECRET|PRIVATE|API_?KEY|SERVICE_ROLE|TOKEN|PASSWORD|PI_)/;

export function auditFiles(repo: string, branch: string, paths: string[], rawFiles: Record<string, string>): AuditResult {
  const files: Record<string, string> = Object.fromEntries(
    Object.entries(rawFiles).map(([p, t]) => [p, /\.(tsx?|jsx?|mjs|cjs|vue|svelte|html)$/i.test(p) ? stripComments(t) : t]),
  );
  const grep = (re: RegExp, filter?: (p: string) => boolean) =>
    Object.entries(files).filter(([p, t]) => (!filter || filter(p)) && re.test(t)).map(([p]) => p);
  const pkg = (() => { try { return JSON.parse(files["package.json"] || "{}"); } catch { return {}; } })() as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const framework = deps.next ? "Next.js" : deps.vite ? (paths.some((p) => p.startsWith("supabase/")) ? "Vite + Supabase (Lovable)" : "Vite") : deps["react-scripts"] ? "CRA" : paths.some((p) => /index\.html$/.test(p)) ? "HTML tĩnh" : "Khác";
  const isServer = (p: string) => /supabase\/functions|(^|\/)api\/|pages\/api|app\/api|server|functions\//i.test(p);
  const isClient = (p: string) => !isServer(p);
  const items: AuditItem[] = [];
  const add = (it: AuditItem) => items.push(it);

  const sdk = grep(/sdk\.minepi\.com\/pi-sdk\.js/);
  add({ id: "sdk", title: "Nạp Pi SDK (pi-sdk.js)", status: sdk.length ? "ok" : "fail", files: sdk,
    detail: sdk.length ? "Đã có thẻ script Pi SDK." : "Chưa thấy <script src=\"https://sdk.minepi.com/pi-sdk.js\">.",
    fix: "Thêm <script src=\"https://sdk.minepi.com/pi-sdk.js\"></script> vào index.html (trước script của app)." });

  const init = grep(/Pi\.init\s*\(/);
  const awaited = grep(/await\s+(window\.)?Pi\.init\s*\(|Pi\.init\s*\([^)]*\)\s*\.then/);
  add({ id: "init", title: "Gọi Pi.init và chờ xong (SDK 2.0)", status: !init.length ? "fail" : awaited.length ? "ok" : "warn", files: init,
    detail: !init.length ? "Chưa gọi Pi.init." : awaited.length ? "Pi.init được await." : "Có Pi.init nhưng không await — SDK 2.0 trả Promise, gọi authenticate ngay có thể lỗi.",
    fix: "Gọi `await Pi.init({ version: \"2.0\", sandbox: <true ở Testnet> })` một lần, rồi mới authenticate." });

  const sandbox = grep(/sandbox\s*:\s*true/);
  add({ id: "sandbox", title: "Cờ sandbox theo môi trường", status: !init.length ? "na" : sandbox.length ? "warn" : "ok", files: sandbox,
    detail: sandbox.length ? "sandbox:true đang cố định trong mã — nhớ đổi false cho Mainnet (tốt nhất đọc từ biến môi trường)." : "Không cố định sandbox:true.",
    fix: "Đọc sandbox từ biến môi trường (VD VITE_PI_SANDBOX) để Testnet = true, Mainnet = false." });

  const auth = grep(/Pi\.authenticate\s*\(/);
  const scopes = grep(/authenticate\s*\(\s*\[[^\]]*["']payments["']/);
  add({ id: "auth", title: "Đăng nhập Pi có quyền payments", status: !auth.length ? "fail" : scopes.length ? "ok" : "warn", files: auth,
    detail: !auth.length ? "Chưa gọi Pi.authenticate." : scopes.length ? "authenticate có scopes ['username','payments']." : "authenticate thiếu scope 'payments'.",
    fix: "Pi.authenticate(['username','payments'], onIncompletePaymentFound)." });

  const verify = grep(/api\.minepi\.com\/v2\/me|api\.minepi\.com[\s\S]*[`"'\/]\$?\{?[\w.]*\}?\/me[`"'?]/, isServer);
  add({ id: "verify", title: "Máy chủ xác minh accessToken (/v2/me)", status: !auth.length ? "na" : verify.length ? "ok" : "warn", files: verify,
    detail: verify.length ? "Máy chủ gọi /v2/me để xác minh người dùng." : "Không thấy máy chủ gọi /v2/me — không nên tin username từ trình duyệt.",
    fix: "Gửi accessToken lên backend, backend gọi GET https://api.minepi.com/v2/me với header Authorization: Bearer <token>." });

  const pay = grep(/Pi\.createPayment\s*\(/);
  add({ id: "pay", title: "Tạo thanh toán U2A (createPayment)", status: pay.length ? "ok" : "warn", files: pay,
    detail: pay.length ? "Có Pi.createPayment." : "Chưa có thanh toán Pi — app vẫn được duyệt nhưng 'Pi utility' sẽ yếu.",
    fix: "Thêm luồng Pi.createPayment({amount, memo, metadata}, {onReadyForServerApproval, onReadyForServerCompletion, onCancel, onError})." });

  const cbs = grep(/onReadyForServerApproval[\s\S]*onReadyForServerCompletion|onReadyForServerCompletion[\s\S]*onReadyForServerApproval/);
  add({ id: "callbacks", title: "Đủ callback approve/complete", status: !pay.length ? "na" : cbs.length ? "ok" : "fail", files: cbs,
    detail: cbs.length ? "Có cả onReadyForServerApproval và onReadyForServerCompletion." : "Thiếu một trong hai callback bắt buộc.",
    fix: "Khai báo cả onReadyForServerApproval (gọi backend /approve) và onReadyForServerCompletion (gọi backend /complete với txid)." });

  const approve = grep(/\/v2\/payments\/[^"'`]*\/approve|payments\/\$\{[^}]+\}\/approve/, isServer);
  const complete = grep(/\/v2\/payments\/[^"'`]*\/complete|payments\/\$\{[^}]+\}\/complete/, isServer);
  add({ id: "server", title: "Backend gọi Pi API approve + complete", status: !pay.length ? "na" : approve.length && complete.length ? "ok" : "fail", files: [...approve, ...complete],
    detail: approve.length && complete.length ? "Máy chủ gọi /v2/payments/{id}/approve và /complete." : "Chưa thấy máy chủ gọi đủ /approve và /complete — thanh toán sẽ treo.",
    fix: "Tạo 2 endpoint máy chủ (VD Supabase Edge Function) gọi POST https://api.minepi.com/v2/payments/{id}/approve và /complete {txid} với header Authorization: Key ${PI_API_KEY}." });

  const incomplete = grep(/onIncompletePaymentFound|incomplete_server_payments|[Ii]ncompletePayment|function\s+\w*[Ii]ncomplete/);
  add({ id: "incomplete", title: "Xử lý thanh toán dở dang", status: !pay.length ? "na" : incomplete.length ? "ok" : "fail", files: incomplete,
    detail: incomplete.length ? "Có xử lý onIncompletePaymentFound." : "Không xử lý thanh toán dở — người dùng sẽ bị kẹt, không tạo được giao dịch mới.",
    fix: "Truyền onIncompletePaymentFound vào authenticate; gửi payment lên backend để complete (nếu có txid) hoặc huỷ." });

  const leakEnv = grep(/(VITE_|NEXT_PUBLIC_|REACT_APP_)[A-Z_]*PI[A-Z_]*(API_?KEY|SECRET)/);
  const leakKey = grep(/Key\s+[a-z0-9]{40,}/i).concat(grep(/PI_API_KEY\s*=\s*["']?[a-z0-9]{30,}/i));
  // .env bị commit chỉ là lỗi khi chứa biến bí mật (khoá công khai như Supabase publishable/anon thì được phép)
  const envFiles = paths.filter((p) => {
    if (!/(^|\/)\.env(\.|$)/.test(p) || /example|sample/.test(p)) return false;
    const names = (files[p] ?? "").split("\n").map((l) => l.split("=")[0].trim()).filter(Boolean);
    return names.some((n) => SECRET_ENV_RE.test(n) && !PUBLIC_ENV_RE.test(n));
  });
  const leakClient = grep(/PI_API_KEY|Authorization:\s*[`"']Key /, isClient).filter((p) => !/supabase\/functions/.test(p));
  const leaks = [...new Set([...leakEnv, ...leakKey, ...envFiles, ...leakClient])];
  add({ id: "secret", title: "Không lộ PI_API_KEY ở trình duyệt / repo", status: leaks.length ? "fail" : "ok", files: leaks,
    detail: leaks.length ? "Nghi lộ khoá: khoá nằm trong biến public (VITE_/NEXT_PUBLIC_), file .env được commit, hoặc gọi Pi API bằng Key từ mã trình duyệt. Nếu khoá thật đã bị đẩy lên, hãy TẠO KHOÁ MỚI trên Developer Portal ngay." : "Không thấy dấu hiệu lộ khoá.",
    fix: "Xoá khoá khỏi mã/.env đã commit, đổi khoá mới trên Portal, chỉ lưu PI_API_KEY trong secret của máy chủ (VD Supabase secrets)." });

  const vk = paths.filter((p) => /(^|\/)(public\/)?validation-key\.txt$/.test(p));
  add({ id: "validation", title: "File /validation-key.txt", status: vk.length ? "ok" : "warn", files: vk,
    detail: vk.length ? "Đã có file validation-key.txt." : "Chưa có — cần để Developer Portal xác minh domain.",
    fix: "Tạo public/validation-key.txt chứa đúng chuỗi Portal cấp (mỗi mạng Testnet/Mainnet một khoá)." });

  const legal = paths.filter((p) => /privacy|terms|dieu-khoan|chinh-sach/i.test(p)).concat(grep(/privacy policy|terms of service|chính sách bảo mật|điều khoản/i).slice(0, 3));
  add({ id: "legal", title: "Trang Privacy Policy & Terms", status: legal.length ? "ok" : "warn", files: [...new Set(legal)].slice(0, 5),
    detail: legal.length ? "Có trang/nội dung pháp lý." : "Chưa thấy Privacy Policy / Terms — bắt buộc khi đăng ký app và khi listing.",
    fix: "Thêm 2 trang /privacy và /terms (song ngữ), link ở chân trang." });

  const piOnly = grep(/Pi\s*Browser|window\.Pi\s*(===|==)\s*undefined|typeof\s+(window\.)?Pi\s*(===|!==)/);
  add({ id: "pinet", title: "Chạy được ngoài Pi Browser (PiNet)", status: !sdk.length ? "na" : piOnly.length ? "ok" : "warn", files: piOnly,
    detail: piOnly.length ? "Có kiểm tra môi trường Pi Browser." : "Không thấy xử lý khi mở ngoài Pi Browser. PiNet cho người dùng trình duyệt thường truy cập — app cần hiện hướng dẫn thay vì lỗi trắng.",
    fix: "Nếu window.Pi không có hoặc authenticate lỗi: hiện chế độ xem thử + nút 'Mở trong Pi Browser', không chặn toàn trang." });

  const pts: Record<AuditStatus, number> = { ok: 1, warn: 0.5, fail: 0, na: 1 };
  const scored = items.filter((i) => i.status !== "na");
  const score = scored.length ? Math.round((scored.reduce((s, i) => s + pts[i.status], 0) / scored.length) * 100) : 0;
  const result: AuditResult = { repo, branch, framework, scanned: Object.keys(files).length, score, items, fixPrompt: "", at: new Date().toISOString() };
  result.fixPrompt = buildFixPrompt(result);
  return result;
}

export function buildFixPrompt(r: AuditResult) {
  const todo = r.items.filter((i) => i.status === "fail" || i.status === "warn");
  if (!todo.length) return "";
  const lovable = /Lovable|Supabase/.test(r.framework);
  return [
    `Please make this app a complete Pi Network app (Pi SDK 2.0, Testnet first). Repo: ${r.repo} (${r.framework}).`,
    `Fix these items without breaking existing features:`,
    ...todo.map((i, n) => `${n + 1}. ${i.title}: ${i.fix ?? i.detail}${i.files?.length ? ` (files: ${i.files.slice(0, 4).join(", ")})` : ""}`),
    ``,
    `Rules:`,
    `- PI_API_KEY must ONLY live in server secrets${lovable ? " (Supabase Edge Function secrets)" : ""}; never in VITE_/NEXT_PUBLIC_ variables or client code. Do not ask me for the key value.`,
    `- Payment flow: Pi.createPayment → onReadyForServerApproval → server POST https://api.minepi.com/v2/payments/{id}/approve → onReadyForServerCompletion → server POST /complete with txid. Handle onIncompletePaymentFound.`,
    `- Read sandbox from an environment variable (true on Testnet, false on Mainnet).`,
    `- Keep all user-facing text bilingual (Vietnamese/English).`,
    `- When the app is opened outside Pi Browser, show a friendly preview + "Open in Pi Browser" instead of a blank error.`,
  ].join("\n");
}

export async function auditRepo(input: string) {
  const { repo, branch, paths, files } = await fetchRepo(input);
  return auditFiles(repo, branch, paths, files);
}
