import { unstable_rethrow } from "next/navigation";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sign, unsign } from "./crypto";
import { read, write, id, now } from "./db";
import { config } from "./config";
import type { User } from "./types";

const COOKIE = "paf_session";

export async function setSession(userId: string) {
  const jar = await cookies();
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14;
  jar.set(COOKIE, sign(`${userId}|${exp}`), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const v = unsign(raw);
  if (!v) return null;
  const [userId, exp] = v.split("|");
  if (Number(exp) < Date.now()) return null;
  return read((db) => db.users.find((u) => u.id === userId) ?? null);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Chưa đăng nhập");
  return u;
}

/** Bọc route handler: chuyển lỗi thành JSON. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  return async (...args: A) => {
    try {
      const out = await fn(...args);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e) {
      // Để Next.js tự xử lý lỗi nội bộ (prerender/dynamic bailout, redirect…)
      unstable_rethrow(e);
      const status = e instanceof HttpError ? e.status : 500;
      const message = e instanceof Error ? e.message : String(e);
      if (status === 500) console.error(e);
      return NextResponse.json({ error: message }, { status });
    }
  };
}

/** Tìm hoặc tạo user theo Pi uid; tặng credit khởi đầu cho user mới. */
export async function upsertUser(piUid: string, username: string): Promise<User> {
  return write((db) => {
    let u = db.users.find((x) => x.piUid === piUid);
    if (!u) {
      u = { id: id("usr_"), piUid, username, plan: "free", createdAt: now() };
      db.users.push(u);
      if (config.signupBonusCredits > 0) {
        db.ledger.push({
          id: id("led_"),
          userId: u.id,
          delta: config.signupBonusCredits,
          reason: "Tặng credit khởi đầu",
          createdAt: now(),
        });
      }
    } else if (u.username !== username) {
      u.username = username;
    }
    return u;
  });
}
