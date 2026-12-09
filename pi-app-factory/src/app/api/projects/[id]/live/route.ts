import { handle, requireUser } from "@/lib/session";
import { getLiveDraft } from "@/lib/projects";

// Bản HTML đang được AI viết (để xem trước trực tiếp). null khi không có tác vụ chạy.
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]/live">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return { draft: await getLiveDraft(user.id, id) };
});
