import { handle, HttpError, requireUser } from "@/lib/session";
import { creditApprove, creditComplete, creditIncomplete } from "@/lib/payments";

// Nạp credit bằng Pi (User-to-App) cho chính Pi App Factory
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/credits/payments/[action]">) => {
  const user = await requireUser();
  const { action } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { paymentId?: string; txid?: string };
  if (!body.paymentId) throw new HttpError(400, "Thiếu paymentId");
  if (action === "approve") return creditApprove(user, body.paymentId);
  if (action === "complete") {
    if (!body.txid) throw new HttpError(400, "Thiếu txid");
    return creditComplete(user, body.paymentId, body.txid);
  }
  if (action === "incomplete") return creditIncomplete(user, body.paymentId);
  throw new HttpError(404, "Không hỗ trợ");
});
