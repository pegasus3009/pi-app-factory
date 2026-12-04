import { requireUser } from "@/lib/session";
import { getProject } from "@/lib/projects";

// Xuất mã nguồn app (người dùng sở hữu mã nguồn)
export async function GET(_req: Request, ctx: RouteContext<"/api/projects/[id]/export">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const p = await getProject(user.id, id);
    const version = p.versions.find((x) => x.version === p.currentVersion);
    if (!version) return new Response("Chưa có mã nguồn", { status: 404 });
    return new Response(version.html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${p.slug}-v${version.version}.html"`,
      },
    });
  } catch {
    return new Response("Không có quyền", { status: 401 });
  }
}
