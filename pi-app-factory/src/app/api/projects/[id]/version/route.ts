import { handle, requireUser } from "@/lib/session";
import { setVersion, publicProject } from "@/lib/projects";

// Quay lui / phát hành một phiên bản (publishTo: "mainnet" để đẩy lên Mainnet)
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/version">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { version?: number; publishTo?: "mainnet" };
  const p = await setVersion(user.id, id, Number(b.version), b.publishTo);
  return { project: publicProject(p) };
});
