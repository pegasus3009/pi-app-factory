import { handle, HttpError, requireAdmin } from "@/lib/session";
import { getProject } from "@/lib/projects";
import { runProjectPlugin, type PluginId } from "@/lib/plugins";

// Xuất bản dự án ra dịch vụ ngoài (GitHub / Vercel / Netlify / Cloudflare DNS) — chỉ quản trị
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/plugins">) => {
  const user = await requireAdmin();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { plugin?: string };
  if (!["github", "vercel", "netlify", "cloudflare"].includes(String(b.plugin))) throw new HttpError(400, "Plugin không hỗ trợ cho dự án");
  const p = await getProject(user.id, id);
  return runProjectPlugin(p, b.plugin as PluginId);
});
