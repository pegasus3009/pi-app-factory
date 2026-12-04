import { handle, requireUser } from "@/lib/session";
import { userAction, publicProject } from "@/lib/projects";

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/action">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { key?: string; payload?: Record<string, unknown> };
  const p = await userAction(user.id, id, String(b.key), b.payload ?? {});
  return { project: publicProject(p) };
});
