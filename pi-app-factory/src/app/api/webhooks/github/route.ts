import { handlePushEvent, verifyWebhook } from "@/lib/gitsync";

// GitHub → Factory: nhận sự kiện push (ký HMAC bằng GITHUB_WEBHOOK_SECRET) để tự kéo về.
export async function POST(req: Request) {
  if (!process.env.GITHUB_WEBHOOK_SECRET) return Response.json({ error: "webhook disabled" }, { status: 404 });
  const body = await req.text();
  if (!verifyWebhook(body, req.headers.get("x-hub-signature-256"))) return Response.json({ error: "bad signature" }, { status: 401 });
  const event = req.headers.get("x-github-event");
  if (event === "ping") return Response.json({ ok: true });
  if (event !== "push") return Response.json({ ignored: event });
  let payload: Parameters<typeof handlePushEvent>[0];
  try { payload = JSON.parse(body); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  // trả lời nhanh; kéo về chạy nền
  handlePushEvent(payload).catch(() => undefined);
  return Response.json({ accepted: true });
}
