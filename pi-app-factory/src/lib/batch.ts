import { read, write, id, now } from "./db";
import { createProject, runAIStep } from "./projects";
import { setStep } from "./pipeline";
import { config } from "./config";
import { HttpError } from "./session";
import type { BatchJob } from "./types";

const CONCURRENCY = Number(process.env.BATCH_CONCURRENCY || 2);

/**
 * Batch Factory: mỗi dòng = 1 ý tưởng hoặc 1 domain .pi (có thể "domain.pi | ghi chú").
 * Chạy tự động: phân tích → Blueprint → sinh app → kiểm thử; dừng ở bước "Xem trước & duyệt"
 * để chủ app tự duyệt và làm các bước Testnet/Mainnet (không đi tắt lên Mainnet).
 */
export async function createBatch(userId: string, text: string, language = "vi") {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw new HttpError(400, "Danh sách trống");
  if (lines.length > config.maxBatchSize) throw new HttpError(400, `Tối đa ${config.maxBatchSize} dòng mỗi lô`);
  const uniq = [...new Set(lines.map((l) => l.toLowerCase()))];
  if (uniq.length !== lines.length) throw new HttpError(400, "Danh sách có dòng trùng lặp — mỗi app nên khác biệt");

  const job: BatchJob = {
    id: id("bat_"),
    userId,
    items: lines.map((line) => ({ line, status: "queued" })),
    status: "queued",
    createdAt: now(),
  };
  await write((db) => {
    db.batches.push(job);
  });
  runBatch(job.id, language).catch((e) => console.error("Batch lỗi", e));
  return job;
}

async function updateItem(batchId: string, index: number, patch: Partial<BatchJob["items"][number]>) {
  await write((db) => {
    const b = db.batches.find((x) => x.id === batchId);
    if (b) Object.assign(b.items[index], patch);
  });
}

async function processItem(batchId: string, userId: string, index: number, line: string, language: string) {
  await updateItem(batchId, index, { status: "running" });
  try {
    const [head, ...rest] = line.split("|").map((s) => s.trim());
    const isDomain = /^[a-z0-9-]+\.pi$/i.test(head);
    const p = await createProject(userId, {
      idea: isDomain ? rest.join(" ") : line,
      domainPi: isDomain ? head : undefined,
      language,
      batchId,
    });
    await updateItem(batchId, index, { projectId: p.id });
    const mark = (key: string) =>
      write((db) => {
        const x = db.projects.find((q) => q.id === p.id)!;
        setStep(x, key, "running");
      });

    await mark("analyze");
    await runAIStep(p.id, "analyze");
    const analyzed = await read((db) => db.projects.find((q) => q.id === p.id)!);
    if (!analyzed.brief?.policy.allowed) throw new Error("Vi phạm chính sách: " + analyzed.brief?.policy.reasons.join("; "));
    await write((db) => {
      const x = db.projects.find((q) => q.id === p.id)!;
      setStep(x, "brief_review", "done", { evidence: { auto: "batch" } });
    });
    await mark("blueprint");
    await runAIStep(p.id, "blueprint");
    await write((db) => {
      const x = db.projects.find((q) => q.id === p.id)!;
      setStep(x, "blueprint_review", "done", { evidence: { auto: "batch" } });
    });
    await mark("build");
    await runAIStep(p.id, "build");
    await updateItem(batchId, index, { status: "done" });
  } catch (e) {
    await updateItem(batchId, index, { status: "failed", error: e instanceof Error ? e.message : String(e) });
  }
}

async function runBatch(batchId: string, language: string) {
  const job = await read((db) => db.batches.find((b) => b.id === batchId));
  if (!job) return;
  await write((db) => {
    db.batches.find((b) => b.id === batchId)!.status = "running";
  });
  let next = 0;
  const worker = async () => {
    while (next < job.items.length) {
      const i = next++;
      await processItem(batchId, job.userId, i, job.items[i].line, language);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, job.items.length) }, worker));
  await write((db) => {
    db.batches.find((b) => b.id === batchId)!.status = "done";
  });
}

export async function listBatches(userId: string) {
  return read((db) => db.batches.filter((b) => b.userId === userId).reverse());
}
