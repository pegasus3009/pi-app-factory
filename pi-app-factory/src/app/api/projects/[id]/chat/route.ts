import { handle, requireUser } from "@/lib/session";
import { chatEdit, publicProject } from "@/lib/projects";

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/chat">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { instruction?: string };
  const p = await chatEdit(user.id, id, String(b.instruction ?? ""));
  return { project: publicProject(p) };
});
