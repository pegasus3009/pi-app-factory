import { handle, HttpError } from "@/lib/session";
import { appApprove, appComplete, appIncomplete } from "@/lib/payments";

// CORS: app có thể được lưu trữ ngoài Factory (Vercel/Netlify…) nhưng vẫn dùng backend thanh toán này.
// Không dùng cookie; chỉ nhận paymentId/txid và luôn xác minh với Pi Platform API.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

// Backend thanh toán dùng chung cho mọi app sinh ra (gọi từ pi-runtime.js)
const post = handle(async (req: Request, ctx: RouteContext<"/api/apps/[host]/payments/[action]">) => {
  const { host, action } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { paymentId?: string; txid?: string };
  if (!body.paymentId || typeof body.paymentId !== "string") throw new HttpError(400, "Thiếu paymentId");
  if (action === "approve") return { payment: await appApprove(host, body.paymentId) };
  if (action === "complete") {
    if (!body.txid) throw new HttpError(400, "Thiếu txid");
    return { payment: await appComplete(host, body.paymentId, body.txid) };
  }
  if (action === "incomplete") return { payment: await appIncomplete(host, body.paymentId) };
  throw new HttpError(404, "Không hỗ trợ");
});

export async function POST(req: Request, ctx: RouteContext<"/api/apps/[host]/payments/[action]">) {
  const res = await post(req, ctx);
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}
