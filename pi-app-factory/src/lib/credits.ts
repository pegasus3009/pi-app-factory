import { read, write, id, now } from "./db";
import { HttpError } from "./session";
import { config } from "./config";

export async function balance(userId: string): Promise<number> {
  return read((db) => db.ledger.filter((l) => l.userId === userId).reduce((s, l) => s + l.delta, 0));
}

export async function addCredits(
  userId: string,
  delta: number,
  reason: string,
  extra: { refType?: string; refId?: string; piPaymentId?: string; txid?: string } = {},
) {
  return write((db) => {
    // Sổ cái chỉ ghi thêm (append-only); chống ghi trùng theo piPaymentId
    if (extra.piPaymentId && db.ledger.some((l) => l.piPaymentId === extra.piPaymentId)) return null;
    const entry = { id: id("led_"), userId, delta, reason, ...extra, createdAt: now() };
    db.ledger.push(entry);
    return entry;
  });
}

export async function requireBalance(userId: string, needed: number) {
  const b = await balance(userId);
  if (b < needed) {
    throw new HttpError(402, `Không đủ credit (cần ~${Math.ceil(needed)}, hiện có ${Math.floor(b)}). Hãy nạp thêm bằng Pi hoặc kết nối AI riêng (BYOK).`);
  }
}

export async function history(userId: string) {
  return read((db) => db.ledger.filter((l) => l.userId === userId).slice(-50).reverse());
}

// ---------- Giữ chỗ credit (chống chạy song song để tiêu vượt số dư) ----------
// Mỗi lần gọi AI hệ thống: giữ trước chi phí TỐI ĐA của bước (token vào ước tính + token ra tối đa),
// gọi AI, trừ chi phí thật, rồi nhả giữ chỗ. Kiểm tra + giữ chỗ diễn ra đồng bộ trong một lần đọc DB
// nên hai yêu cầu đồng thời không thể cùng lọt qua. Giữ chỗ chỉ nằm trong RAM: khởi động lại thì tự mất
// (các lời gọi AI đang chạy cũng mất theo), không làm kẹt số dư.
const holds = new Map<string, { userId: string; amount: number }>();

export function heldCredits(userId: string) {
  let s = 0;
  for (const h of holds.values()) if (h.userId === userId) s += h.amount;
  return s;
}

export async function reserveCredits(userId: string, amount: number, opts: { overdraft?: number; maxConcurrent?: number } = {}) {
  const overdraft = opts.overdraft ?? config.creditOverdraft;
  const maxConcurrent = opts.maxConcurrent ?? config.maxConcurrentAI;
  return read((db) => {
    // Đồng bộ trong callback: không có await giữa kiểm tra và ghi giữ chỗ
    const bal = db.ledger.filter((l) => l.userId === userId).reduce((s, l) => s + l.delta, 0);
    const active = [...holds.values()].filter((h) => h.userId === userId);
    if (active.length >= maxConcurrent) {
      throw new HttpError(429, `Bạn đang có ${active.length} tác vụ AI chạy cùng lúc. Hãy đợi một tác vụ xong rồi thử lại.`);
    }
    const free = bal - active.reduce((s, h) => s + h.amount, 0);
    if (free + overdraft < amount) {
      throw new HttpError(
        402,
        `Không đủ credit cho bước này (cần giữ chỗ tối đa ~${Math.ceil(amount)}, khả dụng ${Math.floor(free)}). Phần không dùng hết được trả lại ngay sau khi AI xong. Hãy nạp thêm bằng Pi hoặc kết nối AI riêng (BYOK).`,
      );
    }
    const hid = id("hold_");
    holds.set(hid, { userId, amount });
    return hid;
  });
}

export function releaseHold(hid: string) {
  holds.delete(hid);
}
