import { handle, requireUser } from "@/lib/session";
import { createBatch, listBatches } from "@/lib/batch";

export const GET = handle(async () => {
  const user = await requireUser();
  return { batches: await listBatches(user.id) };
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const b = (await req.json().catch(() => ({}))) as { text?: string; language?: string };
  const job = await createBatch(user.id, String(b.text ?? ""), b.language || "vi");
  return { batch: job };
});
