import { unstable_rethrow } from "next/navigation";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { sign, unsign } from "./crypto";
import { read, write, id, now } from "./db";
import { config } from "./config";
import type { User } from "./types";

const COOKIE = "paf_session";

/** Header dự phòng khi trình duyệt chặn cookie (Pi Browser có thể mở app trong ngữ cảnh bên thứ ba). */
export const SESSION_HEADER = "x-paf-session";

/** Tạo phiên; trả về token đã ký để client lưu làm dự phòng cho cookie. */
export async function setSession(userId: string): Promise<string> {
  const jar = await cookies();
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const token = sign(`${userId}|${exp}`);
  const prod = process.env.NODE_ENV === "production";
  jar.set(COOKIE, token, {
    httpOnly: true,
    // Pi Browser có thể nhúng app như bên thứ ba: Lax sẽ bị bỏ → dùng None + Secure (+ Partitioned) khi chạy HTTPS
    sameSite: prod ? "none" : "lax",
    secure: prod,
    partitioned: prod,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return token;
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value || (await headers()).get(SESSION_HEADER) || undefined;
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
    // Pi UID là định danh riêng theo app: cùng một người dùng app Pi khác sẽ có UID khác.
    // Tên Pi đã thuộc tài khoản khác → đánh dấu bí danh (không thừa hưởng quyền quản trị theo tên).
    const holder = (name: string) =>
      db.users.find((x) => x.piUid !== piUid && !x.piUid.startsWith("dev:") && !x.aliasOf && x.username.toLowerCase() === name.toLowerCase());
    if (!u) {
      u = { id: id("usr_"), piUid, username, plan: "free", createdAt: now() };
      const h = piUid.startsWith("dev:") ? undefined : holder(username);
      if (h) u.aliasOf = h.id;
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
      const h = holder(username);
      if (h && !u.aliasOf) u.aliasOf = h.id;
    }
    return u;
  });
}

/**
 * Quản trị:
 * - Có ADMIN_PI_UIDS: chỉ các Pi UID đó (khuyến nghị — UID gắn với app Pi của Factory, không giả được bằng token app khác).
 * - Chưa có: tên Pi nằm trong ADMIN_PI_USERNAMES VÀ không phải tài khoản bí danh (trùng tên, khác UID).
 * Đăng nhập thử dev:* không bao giờ là quản trị.
 */
export function isAdmin(u: { username: string; piUid?: string; aliasOf?: string } | null | undefined, cfg: { adminUids: string[]; adminUsernames: string[] } = config) {
  if (!u || !u.piUid || u.piUid.startsWith("dev:")) return false;
  if (cfg.adminUids.length) return cfg.adminUids.includes(u.piUid);
  return !u.aliasOf && cfg.adminUsernames.includes(u.username.toLowerCase());
}

export async function requireAdmin(): Promise<User> {
  const u = await requireUser();
  if (!isAdmin(u)) throw new HttpError(403, "Chỉ quản trị mới dùng được chức năng này.");
  return u;
}
