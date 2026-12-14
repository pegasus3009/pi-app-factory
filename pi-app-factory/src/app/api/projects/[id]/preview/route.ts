import { requireUser } from "@/lib/session";
import { getProject } from "@/lib/projects";
import { injectRuntime, htmlHeaders, SANDBOX_CSP } from "@/lib/render";

export async function GET(req: Request, ctx: RouteContext<"/api/projects/[id]/preview">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const p = await getProject(user.id, id);
    const v = Number(new URL(req.url).searchParams.get("v")) || p.currentVersion;
    const version = p.versions.find((x) => x.version === v);
    if (!version) return new Response("Chưa có bản xem trước", { status: 404 });
    return new Response(injectRuntime(version.html, { network: "preview" }), { headers: { ...htmlHeaders, "Content-Security-Policy": SANDBOX_CSP } });
  } catch {
    return new Response("Không có quyền", { status: 401 });
  }
}
