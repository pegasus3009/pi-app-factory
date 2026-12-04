import { handle, HttpError } from "@/lib/session";
import { appApprove, appComplete, appIncomplete } from "@/lib/payments";

// Backend thanh toán dùng chung cho mọi app sinh ra (gọi từ pi-runtime.js)
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/apps/[host]/payments/[action]">) => {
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
