import { connection } from "next/server";

// validation-key.txt cho CHÍNH Pi App Factory (domain gốc, vd topfine.io).
// Pi Developer Portal dùng file này để xác minh App URL; thiếu nó Pi.authenticate trong Pi Browser có thể treo.
// Đặt PI_VALIDATION_KEY trong /etc/pi-app-factory/env (khóa công khai do Portal cấp, không phải API key).
export async function GET() {
  await connection();
  const key = (process.env.PI_VALIDATION_KEY || "").trim();
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
