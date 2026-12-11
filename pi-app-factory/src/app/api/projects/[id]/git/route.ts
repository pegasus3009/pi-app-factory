import { handle, HttpError, requireAdmin } from "@/lib/session";
import { getProject } from "@/lib/projects";
import { gitPull, gitPush, gitSettings, gitStatus } from "@/lib/gitsync";

// Đồng bộ Git 2 chiều — chỉ quản trị (dùng GITHUB_TOKEN của máy chủ)
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]/git">) => {
  const user = await requireAdmin();
  const { id } = await ctx.params;
  return gitStatus(await getProject(user.id, id));
});

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/git">) => {
  const user = await requireAdmin();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { action?: string; force?: boolean; autoPush?: boolean; unlink?: boolean };
  const p = await getProject(user.id, id);
  let message = "";
  if (b.action === "push") message = (await gitPush(p, { force: !!b.force })).message;
  else if (b.action === "pull") message = (await gitPull(p, { force: !!b.force })).message;
  else if (b.action === "settings") {
    await gitSettings(p, { autoPush: b.autoPush, unlink: b.unlink });
    message = b.unlink ? "Đã bỏ liên kết (repo trên GitHub vẫn giữ nguyên)." : "Đã lưu.";
  } else throw new HttpError(400, "action phải là push | pull | settings");
  return { message, status: await gitStatus(await getProject(user.id, id)) };
});
