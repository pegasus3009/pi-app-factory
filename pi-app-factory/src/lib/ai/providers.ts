import { getAIRoute, openaiBase } from "../plugins";
import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config";
import { decrypt } from "../crypto";
import { read, write, id, now } from "../db";
import { addCredits, releaseHold, requireBalance, reserveCredits } from "../credits";
import { HttpError } from "../session";
import type { AIProviderConfig } from "../types";
import { mockGenerate } from "./mock";

export interface GenerateInput {
  userId: string;
  projectId?: string;
  stage: string;
  system: string;
  prompt: string;
  effort?: "low" | "medium" | "high";
  /** Ước tính tối thiểu để kiểm tra số dư trước khi gọi System AI */
  minCredits?: number;
  /** Nhận văn bản đang sinh (streaming) — dùng cho xem trước trực tiếp. */
  onText?: (soFar: string) => void;
}

export interface GenerateOutput {
  text: string;
  provider: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  costCredits: number;
}

/** Token đầu ra tối đa theo bước (gồm cả token suy nghĩ). Là trần chi phí thật → dùng để giữ chỗ credit. */
export function maxOutputTokens(stage: string) {
  return stage === "build" || stage === "edit" ? 64000 : 12000;
}

/** Ước tính token đầu vào (bảo thủ: ~2,5 ký tự/token cho văn bản tiếng Việt lẫn mã). */
export function estimateTokens(text: string) {
  return Math.ceil(text.length / 2.5);
}

/** Số credit giữ chỗ = chi phí nếu AI dùng hết trần token ra. */
export function holdCreditsFor(i: { stage: string; system: string; prompt: string }, priceIn = config.systemPriceIn, priceOut = config.systemPriceOut) {
  return creditsFor(estimateTokens(i.system + i.prompt), maxOutputTokens(i.stage), priceIn, priceOut);
}

/** Ước tính credit giữ chỗ cho bước sinh app (hiện ở Blueprint), với ~10k token đầu vào. */
export function buildHoldEstimate() {
  return creditsFor(10_000, maxOutputTokens("build"), config.systemPriceIn, config.systemPriceOut);
}

// Các model hỗ trợ fallbacks phía server (khi bị từ chối do bộ lọc an toàn)
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-fable-5-1", "claude-fable-5-2", "claude-sonnet-5-5"]);

async function callAnthropic(apiKey: string | undefined, model: string, i: GenerateInput) {
  if (!apiKey) throw new HttpError(503, "Thiếu khoá Anthropic (ANTHROPIC_API_KEY). / Missing Anthropic API key.");
  const client = new Anthropic({ apiKey });
  const useFallback = FALLBACK_MODELS.has(model);
  // Streaming để tránh timeout với đầu ra dài (sinh cả file HTML)
  const stream = client.beta.messages.stream({
    model,
    max_tokens: maxOutputTokens(i.stage),
    system: i.system,
    messages: [{ role: "user", content: i.prompt }],
    output_config: { effort: i.effort ?? "medium" },
    ...(useFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
  });
  if (i.onText) stream.on("text", (_delta: string, snapshot: string) => i.onText?.(snapshot));
  const msg = await stream.finalMessage();
  if (msg.stop_reason === "refusal") {
    throw new HttpError(422, "AI từ chối yêu cầu này vì lý do an toàn. Hãy điều chỉnh ý tưởng/nội dung.");
  }
  if (msg.stop_reason === "max_tokens") {
    throw new HttpError(502, "Đầu ra AI bị cắt do quá dài. Hãy rút gọn yêu cầu và thử lại.");
  }
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return { text, tokensIn: msg.usage.input_tokens, tokensOut: msg.usage.output_tokens, model: msg.model };
}

/** Thời gian chờ tối đa cho nhà cung cấp BYOK: bước sinh/sửa HTML lâu hơn các bước JSON. */
export function providerTimeoutMs(stage: string) {
  return stage === "build" || stage === "edit" ? 10 * 60_000 : 2 * 60_000;
}

async function callOpenAICompatible(apiKey: string, baseUrl: string, model: string, i: GenerateInput, capOutput = false) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: i.system },
        { role: "user", content: i.prompt },
      ],
      // Chỉ đặt trần khi gọi bằng khoá hệ thống (API OpenAI chính thức) — để chi phí không vượt phần giữ chỗ
      ...(capOutput ? { max_completion_tokens: maxOutputTokens(i.stage) } : {}),
    }),
    signal: AbortSignal.timeout(providerTimeoutMs(i.stage)),
  });
  if (!res.ok) throw new HttpError(502, `Nhà cung cấp AI lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  return {
    text: j.choices?.[0]?.message?.content ?? "",
    tokensIn: j.usage?.prompt_tokens ?? 0,
    tokensOut: j.usage?.completion_tokens ?? 0,
    model,
  };
}

async function callGemini(apiKey: string, model: string, i: GenerateInput) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: i.system }] },
      contents: [{ role: "user", parts: [{ text: i.prompt }] }],
      generationConfig: { maxOutputTokens: maxOutputTokens(i.stage) },
    }),
    signal: AbortSignal.timeout(providerTimeoutMs(i.stage)),
  });
  if (!res.ok) throw new HttpError(502, `Gemini lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  return {
    text,
    tokensIn: j.usageMetadata?.promptTokenCount ?? 0,
    tokensOut: j.usageMetadata?.candidatesTokenCount ?? 0,
    model,
  };
}

export async function getAIConfig(userId: string): Promise<AIProviderConfig> {
  return read((db) => db.aiConfigs.find((c) => c.userId === userId) ?? { userId, mode: "system" as const });
}

export function systemCostCredits(tokensIn: number, tokensOut: number) {
  return creditsFor(tokensIn, tokensOut, config.systemPriceIn, config.systemPriceOut);
}

function creditsFor(tokensIn: number, tokensOut: number, priceIn: number, priceOut: number) {
  const usd = (tokensIn * priceIn + tokensOut * priceOut) / 1_000_000;
  return Math.max(1, Math.ceil((usd / config.usdPerCredit) * config.creditMarkup));
}

/** Điểm vào duy nhất để gọi AI: định tuyến System AI / BYOK, tính phí credit, ghi log. */
export async function generate(i: GenerateInput): Promise<GenerateOutput> {
  const cfg = await getAIConfig(i.userId);
  let r: { text: string; tokensIn: number; tokensOut: number; model: string };
  let provider: string;
  let cost: number;
  let charged = false; // nhánh System AI tự trừ credit trước khi nhả giữ chỗ

  if (process.env.AI_MOCK === "true") {
    provider = "mock";
    r = { text: mockGenerate(i.stage, i.prompt), tokensIn: 0, tokensOut: 0, model: "mock" };
    cost = 1;
  } else if (cfg.mode === "byok" && cfg.encryptedKey && cfg.provider) {
    const key = decrypt(cfg.encryptedKey).trim();
    if (!key) throw new HttpError(400, "Khoá AI riêng (BYOK) đang trống. Vào «AI & Credit» nhập lại khoá, hoặc chuyển về AI hệ thống. / Your BYOK key is empty.");
    provider = `byok:${cfg.provider}`;
    if (config.byokFeeCredits > 0) await requireBalance(i.userId, config.byokFeeCredits);
    if (cfg.provider === "anthropic") r = await callAnthropic(key, cfg.model || config.systemModel, i);
    else if (cfg.provider === "gemini") r = await callGemini(key, cfg.model || "gemini-2.5-pro", i);
    else r = await callOpenAICompatible(key, cfg.baseUrl || "https://api.openai.com/v1", cfg.model || "gpt-4o", i);
    cost = config.byokFeeCredits;
  } else {
    provider = "system";
    const sysKey = (process.env.ANTHROPIC_API_KEY ?? "").trim();
    if (!sysKey) {
      throw new HttpError(
        503,
        "AI hệ thống chưa được bật (máy chủ chưa có ANTHROPIC_API_KEY). Vào «AI & Credit» → chọn AI riêng (BYOK) với khóa của bạn, hoặc nhờ quản trị thêm khóa. Không bị trừ credit. / System AI is not configured yet; use BYOK in «AI & Credit».",
      );
    }
    // Quản trị có thể định tuyến từng bước sang model/nhà cung cấp khác (trang Plugin)
    const route = await getAIRoute(i.stage);
    // Giữ chỗ chi phí TỐI ĐA trước khi gọi (chống chạy song song để tiêu vượt số dư); trả lại phần dư sau
    const hold = Math.max(i.minCredits ?? 5, holdCreditsFor(i, route?.priceIn ?? config.systemPriceIn, route?.priceOut ?? config.systemPriceOut));
    const hid = await reserveCredits(i.userId, hold);
    try {
      if (route?.provider === "openai") {
        if (!process.env.OPENAI_API_KEY?.trim()) throw new HttpError(503, `Bước «${i.stage}» được định tuyến sang OpenAI nhưng máy chủ chưa có OPENAI_API_KEY. Quản trị sửa ở 🔌 Plugin → Định tuyến AI.`);
        r = await callOpenAICompatible(process.env.OPENAI_API_KEY!, openaiBase(), route.model, i, true);
        provider = "system:openai";
      } else if (route?.provider === "gemini") {
        if (!process.env.GEMINI_API_KEY?.trim()) throw new HttpError(503, `Bước «${i.stage}» được định tuyến sang Gemini nhưng máy chủ chưa có GEMINI_API_KEY. Quản trị sửa ở 🔌 Plugin → Định tuyến AI.`);
        r = await callGemini(process.env.GEMINI_API_KEY!, route.model, i);
        provider = "system:gemini";
      } else {
        r = await callAnthropic(sysKey, route?.model || config.systemModel, i);
      }
      cost = route ? creditsFor(r.tokensIn, r.tokensOut, route.priceIn, route.priceOut) : systemCostCredits(r.tokensIn, r.tokensOut);
      // Trừ chi phí thật TRƯỚC khi nhả giữ chỗ → không có khoảnh khắc nào số dư bị tính thiếu
      await addCredits(i.userId, -cost, `AI: ${i.stage}`, { refType: "project", refId: i.projectId });
      charged = true;
    } finally {
      releaseHold(hid);
    }
  }

  if (!charged && cost > 0) await addCredits(i.userId, -cost, `AI: ${i.stage}`, { refType: "project", refId: i.projectId });
  await write((db) => {
    db.aiUsage.push({
      id: id("ai_"),
      userId: i.userId,
      projectId: i.projectId,
      stage: i.stage,
      provider,
      model: r.model,
      tokensIn: r.tokensIn,
      tokensOut: r.tokensOut,
      costCredits: cost,
      createdAt: now(),
    });
  });
  return { ...r, provider, costCredits: cost };
}

/** Trích JSON từ câu trả lời AI (chấp nhận khối ```json … ```). */
export function extractJson<T>(text: string): T {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fence ? fence[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < 0) throw new HttpError(502, "AI không trả về JSON hợp lệ.");
  try {
    return JSON.parse(body.slice(start, end + 1)) as T;
  } catch {
    throw new HttpError(502, "AI trả về JSON lỗi cú pháp. Hãy thử lại.");
  }
}

/** Trích tài liệu HTML từ câu trả lời AI. */
export function extractHtml(text: string): string {
  const fence = text.match(/```html\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : text;
  const start = body.search(/<!doctype html|<html/i);
  const end = body.toLowerCase().lastIndexOf("</html>");
  if (start < 0 || end < 0) throw new HttpError(502, "AI không trả về tài liệu HTML hoàn chỉnh.");
  return body.slice(start, end + 7);
}
