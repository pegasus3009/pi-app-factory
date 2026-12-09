"use client";

// Token phiên dự phòng (khi cookie bị chặn, ví dụ trong Pi Browser)
const SESSION_KEY = "paf_session_token";
const getToken = () => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};
const setToken = (t: string | null) => {
  try {
    if (t) localStorage.setItem(SESSION_KEY, t);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* localStorage bị chặn */
  }
};

export async function api<T = unknown>(path: string, body?: unknown, method?: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["x-paf-session"] = token;
  const res = await fetch(path, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    credentials: "include",
  });
  const j = await res.json().catch(() => ({}));
  if (path === "/api/auth/logout") setToken(null);
  if (!res.ok) {
    if (res.status === 401 && token) setToken(null);
    throw new Error(j.error || `Lỗi ${res.status}`);
  }
  if (typeof (j as { sessionToken?: unknown }).sessionToken === "string") setToken((j as { sessionToken: string }).sessionToken);
  return j as T;
}

/** Tải nội dung dạng văn bản (vd. HTML xem trước) kèm token phiên — không phụ thuộc cookie. */
export async function apiText(path: string): Promise<string> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers["x-paf-session"] = token;
  const res = await fetch(path, { headers, cache: "no-store", credentials: "include" });
  if (!res.ok) throw new Error(`Lỗi ${res.status}`);
  return res.text();
}

/* ---------- Pi SDK phía trình duyệt (cho chính Studio) ---------- */

type PiPaymentCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error) => void;
};
interface PiSDK {
  // SDK 2.0 mới trả về Promise; phải đợi xong mới gọi authenticate
  init(o: { version: string; sandbox?: boolean }): void | Promise<unknown>;
  authenticate(
    scopes: string[],
    onIncomplete: (p: { identifier: string }) => void,
  ): Promise<{ accessToken: string; user: { uid: string; username: string } }>;
  createPayment(d: { amount: number; memo: string; metadata: object }, cb: PiPaymentCallbacks): void;
}
declare global {
  interface Window {
    Pi?: PiSDK;
  }
}

let sdkPromise: Promise<PiSDK> | null = null;

export function loadPi(sandbox: boolean): Promise<PiSDK> {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const done = async () => {
      const Pi = window.Pi;
      if (!Pi) return reject(new Error("Không tải được Pi SDK"));
      try {
        await Pi.init({ version: "2.0", sandbox });
        resolve(Pi);
      } catch (e) {
        sdkPromise = null;
        reject(new Error(`Pi.init lỗi: ${e instanceof Error ? e.message : String(e)}`));
      }
    };
    if (window.Pi) return void done();
    const s = document.createElement("script");
    s.src = "https://sdk.minepi.com/pi-sdk.js";
    s.onload = () => void done();
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error("Không tải được Pi SDK — hãy mở trong Pi Browser"));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
}

const onIncomplete = (p: { identifier: string }) => {
  api("/api/credits/payments/incomplete", { paymentId: p.identifier }).catch(() => undefined);
};

/** Pi.authenticate có thể treo vô hạn (sai App URL trên Portal, chưa xác minh domain, sai sandbox) → báo lỗi rõ ràng. */
function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(msg)), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const AUTH_TIMEOUT_MSG =
  "Pi không phản hồi khi đăng nhập. Kiểm tra trên Pi Developer Portal: App URL đúng domain này, domain đã xác minh (validation-key.txt), và mở trong Pi Browser. / Pi did not respond: check the App URL and domain verification on the Pi Developer Portal.";

export async function piLogin(sandbox: boolean) {
  const Pi = await loadPi(sandbox);
  const auth = await withTimeout(Pi.authenticate(["username", "payments"], onIncomplete), 30000, AUTH_TIMEOUT_MSG);
  return api("/api/auth/pi", { accessToken: auth.accessToken });
}

/** Nạp credit bằng Pi (User-to-App). */
export async function piTopUp(sandbox: boolean, amount: number): Promise<{ credits: number }> {
  const Pi = await loadPi(sandbox);
  await withTimeout(Pi.authenticate(["username", "payments"], onIncomplete), 30000, AUTH_TIMEOUT_MSG);
  return new Promise((resolve, reject) => {
    Pi.createPayment(
      { amount, memo: `Nạp credit Pi App Factory`, metadata: { kind: "credit_topup" } },
      {
        onReadyForServerApproval: (paymentId) => {
          api("/api/credits/payments/approve", { paymentId }).catch(reject);
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          api<{ credits: number }>("/api/credits/payments/complete", { paymentId, txid }).then(resolve, reject);
        },
        onCancel: () => reject(new Error("Đã hủy thanh toán")),
        onError: (e) => reject(e),
      },
    );
  });
}

/* ---------- Pi Sign-in (OAuth implicit) cho trình duyệt thường ---------- */
// Tài liệu: https://github.com/pi-apps/pi-platform-docs/blob/master/pi-sign-in.md

const OAUTH_STATE_KEY = "paf_pi_oauth_state";

export const isPiBrowser = () => typeof navigator !== "undefined" && /PiBrowser/i.test(navigator.userAgent);

/** Điện thoại/máy tính bảng. Pi Sign-in (OAuth) từ trình duyệt thường trên CÙNG điện thoại bị lỗi phía Pi
 * ("We couldn't load this sign-in", pi-platform-docs#649) → trên điện thoại hướng người dùng mở app trong Pi Browser. */
export const isMobileDevice = () =>
  typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

/** Có dùng được Pi Sign-in trên domain hiện tại không (redirect URI chỉ hợp lệ trên host đã đăng ký). */
export function oauthAvailable(oauth: { clientId: string; hosts: string[] } | null | undefined) {
  if (!oauth?.clientId || typeof location === "undefined") return false;
  return oauth.hosts.includes(location.hostname.toLowerCase());
}

export function piOAuthRedirectUri() {
  return `${location.origin}/auth/pi/callback`;
}

/** Chuyển sang trang đăng nhập của Pi (accounts.pinet.com). */
export function piOAuthSignIn(clientId: string, next = "/dashboard") {
  const state = crypto.randomUUID();
  // localStorage (không phải sessionStorage): khi Pi Browser trả về, điện thoại có thể mở callback ở TAB MỚI.
  try {
    localStorage.setItem(OAUTH_STATE_KEY, JSON.stringify({ state, next, at: Date.now() }));
  } catch {
    /* bị chặn: callback sẽ báo lỗi state */
  }
  const url = new URL("https://accounts.pinet.com/oauth/authorize");
  url.searchParams.set("response_type", "token");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", piOAuthRedirectUri());
  url.searchParams.set("scope", "username");
  url.searchParams.set("state", state);
  window.location.assign(url.toString());
}

const OAUTH_ERRORS: Record<string, string> = {
  access_denied: "Bạn đã từ chối cấp quyền. / You declined the request.",
  expired: "Yêu cầu đăng nhập đã hết hạn, vui lòng thử lại. / The sign-in request expired.",
  cancelled: "Bạn đã hủy đăng nhập. / Sign-in was cancelled.",
  server_error: "Máy chủ Pi gặp lỗi, vui lòng thử lại sau. / Pi server error.",
};

/** Xử lý fragment trả về ở /auth/pi/callback; trả về đường dẫn cần chuyển tới. */
export async function piOAuthCallback(): Promise<string> {
  const params = new URLSearchParams(window.location.hash.slice(1));
  history.replaceState(null, "", window.location.pathname); // xóa token khỏi thanh địa chỉ/lịch sử
  let expected: string | null = null;
  let next = "/dashboard";
  try {
    const raw = localStorage.getItem(OAUTH_STATE_KEY);
    localStorage.removeItem(OAUTH_STATE_KEY);
    const saved = raw ? (JSON.parse(raw) as { state?: string; next?: string; at?: number }) : null;
    // state chỉ có hiệu lực 15 phút
    if (saved?.state && typeof saved.at === "number" && Date.now() - saved.at < 15 * 60 * 1000) {
      expected = saved.state;
      next = saved.next || next;
    }
  } catch {
    /* bỏ qua */
  }
  if (!expected || params.get("state") !== expected) throw new Error("Phiên đăng nhập không hợp lệ hoặc đã hết hạn, vui lòng bấm Đăng nhập bằng Pi lại. / Sign-in session invalid or expired, please try again.");
  const error = params.get("error");
  if (error) throw new Error(OAUTH_ERRORS[error] ?? `Pi Sign-in lỗi: ${error}`);
  const accessToken = params.get("access_token");
  if (!accessToken) throw new Error("Không nhận được access token từ Pi. / No access token returned.");
  await api("/api/auth/pi", { accessToken });
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
