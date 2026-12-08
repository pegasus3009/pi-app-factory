import { handle, HttpError, setSession, upsertUser } from "@/lib/session";
import { verifyAccessToken } from "@/lib/pi";

// Đăng nhập bằng Pi: frontend gọi Pi.authenticate rồi gửi accessToken lên để xác minh qua /v2/me
export const POST = handle(async (req: Request) => {
  const { accessToken } = (await req.json().catch(() => ({}))) as { accessToken?: string };
  if (!accessToken) throw new HttpError(400, "Thiếu accessToken");
  const me = await verifyAccessToken(accessToken);
  const user = await upsertUser(me.uid, me.username);
  const sessionToken = await setSession(user.id);
  return { user, sessionToken };
});
