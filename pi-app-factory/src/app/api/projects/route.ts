import { handle, requireUser } from "@/lib/session";
import { read } from "@/lib/db";
import { createProject, deleteFailedProjects, isFailedProject, startAIStep } from "@/lib/projects";
import { progress, currentStep, stepDef } from "@/lib/pipeline";

export const GET = handle(async () => {
  const user = await requireUser();
  const list = await read((db) => db.projects.filter((p) => p.userId === user.id));
  return {
    projects: list
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((p) => {
        const cur = currentStep(p);
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          domainPi: p.domainPi,
          progress: progress(p),
          current: cur ? { key: cur.key, state: cur.state, title: stepDef(cur.key).title } : null,
          deployments: p.deployments,
          failed: isFailedProject(p),
          external: !!p.external,
          updatedAt: p.updatedAt,
        };
      }),
  };
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const b = (await req.json().catch(() => ({}))) as { idea?: string; domainPi?: string; language?: string; templateId?: string; features?: string[] };
  const p = await createProject(user.id, { idea: b.idea ?? "", domainPi: b.domainPi, language: b.language, templateId: b.templateId, features: b.features });
  startAIStep(user.id, p.id, "analyze").catch(() => undefined);
  return { id: p.id };
});

// DELETE ?failed=1 → xoá mọi dự án lỗi (chưa triển khai) của người dùng
export const DELETE = handle(async (req: Request) => {
  const user = await requireUser();
  if (new URL(req.url).searchParams.get("failed") !== "1") return { deleted: 0 };
  return deleteFailedProjects(user.id);
});
