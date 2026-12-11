import { handle, HttpError, requireUser } from "@/lib/session";
import { auditRepo, parseRepo } from "@/lib/audit";
import { createImportedProject } from "@/lib/projects";

// POST { repo, appUrl?, domainPi? } → kiểm tra lại ở máy chủ, đạt 100% thì tạo dự án «app có sẵn»
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const b = (await req.json().catch(() => ({}))) as { repo?: string; appUrl?: string; domainPi?: string };
  if (!b.repo?.trim()) throw new HttpError(400, "Thiếu link repo");
  const r = await auditRepo(b.repo);
  if (r.score < 100) throw new HttpError(409, `Repo mới đạt ${r.score}% — sửa các mục còn thiếu rồi kiểm tra lại.`);
  const appUrl = b.appUrl?.trim();
  if (appUrl && !/^https:\/\/\S{4,300}$/.test(appUrl)) throw new HttpError(400, "App URL phải bắt đầu bằng https://");
  const domainPi = b.domainPi?.trim().toLowerCase();
  if (domainPi && !/^[a-z0-9-]{1,63}\.pi$/.test(domainPi)) throw new HttpError(400, "Domain .pi không hợp lệ (vd photo.pi)");
  const name = domainPi || parseRepo(b.repo).repo;
  const p = await createImportedProject(user.id, { repo: r.repo, branch: r.branch, framework: r.framework, score: r.score, name, appUrl, domainPi });
  return { id: p.id };
});
