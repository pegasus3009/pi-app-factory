"use client";

export async function api<T = unknown>(path: string, body?: unknown, method?: string): Promise<T> {
  const res = await fetch(path, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Lỗi ${res.status}`);
  return j as T;
}

/* ---------- Pi SDK phía trình duyệt (cho chính Studio) ---------- */

type PiPaymentCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error) => void;
};
interface PiSDK {
  init(o: { version: string; sandbox?: boolean }): void;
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
    const done = () => {
      if (!window.Pi) return reject(new Error("Không tải được Pi SDK"));
      window.Pi.init({ version: "2.0", sandbox });
      resolve(window.Pi);
    };
    if (window.Pi) return done();
    const s = document.createElement("script");
    s.src = "https://sdk.minepi.com/pi-sdk.js";
    s.onload = done;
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
