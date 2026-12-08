import { handle, HttpError, setSession, upsertUser } from "@/lib/session";
import { config } from "@/lib/config";

// Đăng nhập thử khi phát triển (chỉ bật khi ALLOW_DEV_LOGIN=true)
export const POST = handle(async (req: Request) => {
  if (!config.allowDevLogin) throw new HttpError(403, "Đăng nhập thử đã bị tắt");
  const { username } = (await req.json().catch(() => ({}))) as { username?: string };
  const name = (username || "").trim().replace(/[^\w.-]/g, "").slice(0, 30);
  if (!name) throw new HttpError(400, "Nhập tên người dùng");
  const user = await upsertUser(`dev:${name}`, name);
  const sessionToken = await setSession(user.id);
  return { user, sessionToken };
});
