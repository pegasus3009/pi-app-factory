import { appContext } from "@/lib/payments";
import { injectRuntime, appHtmlHeaders } from "@/lib/render";

// Phục vụ app đã triển khai (Testnet: <slug>-test, Mainnet: <slug>)
export async function GET(_req: Request, ctx: RouteContext<"/a/[host]">) {
  const { host } = await ctx.params;
  const app = await appContext(host);
  const version = app?.project.versions.find((v) => v.version === app.deployment.version);
  if (!app || !version) return new Response("App không tồn tại", { status: 404 });
  const html = injectRuntime(version.html, {
    hostSlug: host,
    network: app.network,
    sandbox: app.registration?.sandbox,
  });
  return new Response(html, { headers: appHtmlHeaders() });
}
