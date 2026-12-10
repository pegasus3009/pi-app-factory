import { handle, HttpError, requireUser } from "@/lib/session";
import { generateProjectListing, getProject, updateListing } from "@/lib/projects";
import { computePreflight } from "@/lib/preflight";
import { appPublicUrl } from "@/lib/config";

async function view(userId: string, id: string) {
  const p = await getProject(userId, id);
  return {
    preflight: await computePreflight(p),
    listing: p.listing ?? {},
    appName: p.brief?.appName ?? p.name,
    testnetUrl: appPublicUrl(p.deployments.testnet?.hostSlug || `${p.slug}-test`),
    hasVersion: p.versions.length > 0,
    currentVersion: p.currentVersion,
  };
}

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]/preflight">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return view(user.id, id);
});

// action: "generate" (AI soạn hồ sơ) | "save" (sửa trường, thêm/xoá ảnh, đánh dấu video demo)
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/preflight">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { action?: string; patch?: Record<string, unknown> };
  if (b.action === "generate") await generateProjectListing(user.id, id);
  else if (b.action === "save" && b.patch) await updateListing(user.id, id, b.patch);
  else throw new HttpError(400, "Hành động không hợp lệ");
  return view(user.id, id);
});
