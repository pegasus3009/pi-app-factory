import { handle, HttpError, requireUser } from "@/lib/session";
import { write } from "@/lib/db";
import { encrypt } from "@/lib/crypto";
import type { AIProviderConfig, ByokProvider } from "@/lib/types";

const PROVIDERS: ByokProvider[] = ["anthropic", "openai-compatible", "gemini"];

// Chọn chế độ AI: system (trả credit) hoặc byok (khóa API riêng, được mã hóa khi lưu)
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const b = (await req.json().catch(() => ({}))) as Partial<AIProviderConfig> & { apiKey?: string };
  const mode = b.mode === "byok" ? "byok" : "system";
  if (mode === "byok" && (!b.provider || !PROVIDERS.includes(b.provider))) throw new HttpError(400, "Chọn nhà cung cấp AI");
  if (b.baseUrl && !/^https:\/\//.test(b.baseUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(b.baseUrl)) {
    throw new HttpError(400, "Base URL phải là https://");
  }
  await write((db) => {
    let c = db.aiConfigs.find((x) => x.userId === user.id);
    if (!c) {
      c = { userId: user.id, mode };
      db.aiConfigs.push(c);
    }
    c.mode = mode;
    if (mode === "byok") {
      c.provider = b.provider;
      c.model = b.model?.trim() || undefined;
      c.baseUrl = b.baseUrl?.trim() || undefined;
      if (b.apiKey?.trim()) c.encryptedKey = encrypt(b.apiKey.trim());
      if (!c.encryptedKey) throw new HttpError(400, "Nhập API key");
    }
  });
  return { ok: true };
});
