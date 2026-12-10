import { handle, requireUser } from "@/lib/session";
import { getProject, updateHackathon } from "@/lib/projects";
import { computePreflight } from "@/lib/preflight";
import { appPublicUrl } from "@/lib/config";

async function view(userId: string, id: string) {
  const p = await getProject(userId, id);
  return {
    id: p.id,
    appName: p.brief?.appName ?? p.name,
    hackathon: p.hackathon ?? {},
    listing: { nameEn: p.listing?.nameEn, taglineEn: p.listing?.taglineEn, descShortEn: p.listing?.descShortEn, demoScript: p.listing?.demoScript },
    preflight: await computePreflight(p),
    testnetUrl: appPublicUrl(p.deployments.testnet?.hostSlug || `${p.slug}-test`),
    mainnetUrl: p.deployments.mainnet ? appPublicUrl(p.deployments.mainnet.hostSlug) : undefined,
  };
}

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]/hackathon">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return view(user.id, id);
});

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[id]/hackathon">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { patch?: Record<string, unknown> };
  await updateHackathon(user.id, id, b.patch ?? {});
  return view(user.id, id);
});
