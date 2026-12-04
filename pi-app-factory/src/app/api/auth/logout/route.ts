import { handle, clearSession } from "@/lib/session";

export const POST = handle(async () => {
  await clearSession();
  return { ok: true };
});
