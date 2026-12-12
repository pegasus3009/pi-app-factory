import { connection } from "next/server";
import { studioNetwork } from "@/lib/studio-network";

// validation-key.txt cho CHÍNH Pi App Factory (domain gốc, vd topfine.io).
// Pi Developer Portal dùng file này để xác minh App URL; thiếu nó Pi.authenticate trong Pi Browser có thể treo.
// PI_VALIDATION_KEY (Testnet) và PI_VALIDATION_KEY_MAINNET — chọn theo tên miền (xem lib/studio-network.ts).
export async function GET() {
  await connection();
  const key = (await studioNetwork()).validationKey;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
