import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import type { DB } from "./types";

// Kho dữ liệu dạng file JSON cho MVP (chạy được ngay, không cần cài CSDL).
// Khi triển khai thật: thay bằng PostgreSQL theo mô hình dữ liệu ở §12 của tài liệu đặc tả.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const empty = (): DB => ({
  users: [],
  aiConfigs: [],
  ledger: [],
  projects: [],
  payments: [],
  batches: [],
  aiUsage: [],
  audit: [],
});

let cache: DB | null = null;
let chain: Promise<unknown> = Promise.resolve();

async function load(): Promise<DB> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    cache = { ...empty(), ...JSON.parse(raw) } as DB;
  } catch {
    cache = empty();
  }
  return cache;
}

async function persist(db: DB) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

/** Đọc dữ liệu (bản chụp, không được sửa trực tiếp). */
export async function read<T>(fn: (db: DB) => T): Promise<T> {
  await chain;
  const db = await load();
  return structuredClone(fn(db));
}

/** Ghi dữ liệu tuần tự (tránh ghi đè lẫn nhau). */
export function write<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const db = await load();
    const result = await fn(db);
    await persist(db);
    return structuredClone(result);
  });
  chain = run.catch(() => undefined);
  return run;
}

export const id = (prefix = "") => prefix + crypto.randomBytes(8).toString("hex");
export const now = () => new Date().toISOString();

export async function audit(actor: string, action: string, target?: string, payload?: unknown) {
  await write((db) => {
    db.audit.push({ id: id("aud_"), actor, action, target, payload, createdAt: now() });
  });
}
