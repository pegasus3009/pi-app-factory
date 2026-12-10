import { handle, HttpError, requireUser } from "@/lib/session";
import { auditRepo } from "@/lib/audit";

// POST { repo: "https://github.com/owner/repo" } → báo cáo kiểm tra tích hợp Pi
export const POST = handle(async (req: Request) => {
  await requireUser();
  const b = (await req.json().catch(() => ({}))) as { repo?: string };
  if (!b.repo?.trim()) throw new HttpError(400, "Nhập link repo GitHub");
  return auditRepo(b.repo);
});
