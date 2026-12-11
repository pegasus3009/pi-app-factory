import { handle, requireUser } from "@/lib/session";
import { getProject, publicProject, autoChecklist, reconcileProject, deleteProject } from "@/lib/projects";
import { listPayments } from "@/lib/payments";
import { PIPELINE, MAINNET_CHECKLIST } from "@/lib/pipeline";
import { getGuide, fillTemplate } from "@/lib/skills";
import { appPublicUrl } from "@/lib/config";
import type { GuideCard } from "@/lib/skills";

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const p = await reconcileProject(await getProject(user.id, id));
  const vars: Record<string, string> = {
    appName: p.brief?.appName || p.name,
    tagline: p.brief?.tagline || "",
    testnetUrl: appPublicUrl(p.deployments.testnet?.hostSlug || `${p.slug}-test`),
    mainnetUrl: appPublicUrl(p.deployments.mainnet?.hostSlug || p.slug),
    domainPi: p.domainPi || "(chưa có)",
  };
  const fill = (g: GuideCard | null) =>
    g && {
      ...g,
      steps: g.steps.map((s) => fillTemplate(s, vars)),
      copy: g.copy && Object.fromEntries(Object.entries(g.copy).map(([k, v]) => [k, fillTemplate(v, vars)])),
    };
  const guides: Record<string, unknown> = {};
  for (const s of PIPELINE) if (s.guide) guides[s.key] = fill(await getGuide(s.guide));
  return {
    project: publicProject(p),
    pipeline: PIPELINE,
    guides,
    urls: { testnet: vars.testnetUrl, mainnet: vars.mainnetUrl },
    checklist: { items: MAINNET_CHECKLIST, auto: await autoChecklist(p), saved: p.checklist },
    payments: await listPayments(p.id),
  };
});

export const DELETE = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return deleteProject(user.id, id);
});
