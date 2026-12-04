import { config } from "./config";
import { HttpError } from "./session";

// Client cho Pi Platform API (server-side).
// Tài liệu: https://github.com/pi-apps/pi-platform-docs — cần đối chiếu phiên bản mới nhất.

export interface PiMe {
  uid: string;
  username: string;
}

export interface PiPaymentDTO {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  network?: string;
  status: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction: null | { txid: string; verified: boolean; _link: string };
}

async function piFetch<T>(path: string, init: RequestInit & { auth: string }): Promise<T> {
  const res = await fetch(`${config.piApiBase}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: init.auth, ...(init.headers || {}) },
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new HttpError(res.status === 401 ? 401 : 502, `Pi API ${path} lỗi ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

/** Xác minh accessToken do Pi.authenticate trả về (không tin dữ liệu từ frontend). */
export function verifyAccessToken(accessToken: string) {
  return piFetch<PiMe>("/v2/me", { method: "GET", auth: `Bearer ${accessToken}` });
}

export function getPayment(apiKey: string, paymentId: string) {
  return piFetch<PiPaymentDTO>(`/v2/payments/${encodeURIComponent(paymentId)}`, { method: "GET", auth: `Key ${apiKey}` });
}

export function approvePayment(apiKey: string, paymentId: string) {
  return piFetch<PiPaymentDTO>(`/v2/payments/${encodeURIComponent(paymentId)}/approve`, { method: "POST", auth: `Key ${apiKey}` });
}

export function completePayment(apiKey: string, paymentId: string, txid: string) {
  return piFetch<PiPaymentDTO>(`/v2/payments/${encodeURIComponent(paymentId)}/complete`, {
    method: "POST",
    auth: `Key ${apiKey}`,
    body: JSON.stringify({ txid }),
  });
}

export function cancelPayment(apiKey: string, paymentId: string) {
  return piFetch<PiPaymentDTO>(`/v2/payments/${encodeURIComponent(paymentId)}/cancel`, { method: "POST", auth: `Key ${apiKey}` });
}
