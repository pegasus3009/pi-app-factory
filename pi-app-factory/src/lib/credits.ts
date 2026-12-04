import { read, write, id, now } from "./db";
import { HttpError } from "./session";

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
