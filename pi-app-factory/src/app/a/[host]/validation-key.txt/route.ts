import { appContext } from "@/lib/payments";

// Pi Developer Portal kiểm tra quyền sở hữu URL qua file này
export async function GET(_req: Request, ctx: RouteContext<"/a/[host]/validation-key.txt">) {
  const { host } = await ctx.params;
  const app = await appContext(host);
  const key = app?.registration?.validationKey;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
