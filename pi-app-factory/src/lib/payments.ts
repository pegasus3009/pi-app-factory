import { emitEvent } from "./plugins";
import { setStep } from "./pipeline";
import { read, write, id, now, audit } from "./db";
import { approvePayment, completePayment, getPayment, type PiPaymentDTO } from "./pi";
import { decrypt } from "./crypto";
import { addCredits } from "./credits";
import { studioNetwork } from "./studio-network";
import { config } from "./config";
import { HttpError } from "./session";
import type { AppPayment, Network, User } from "./types";

// ---------- Thanh toán trong các app được sinh ra ----------

export async function appContext(hostSlug: string) {
  const ctx = await read((db) => {
    for (const p of db.projects) {
      for (const net of ["testnet", "mainnet"] as Network[]) {
        const d = p.deployments[net];
        if (d?.hostSlug === hostSlug) return { project: p, network: net, deployment: d, registration: p.registrations[net] };
      }
    }
    return null;
  });
  return ctx;
}

async function appKey(hostSlug: string) {
  const ctx = await appContext(hostSlug);
  if (!ctx?.registration?.encryptedApiKey) throw new HttpError(404, "App chưa cấu hình API key");
  return { ...ctx, apiKey: decrypt(ctx.registration.encryptedApiKey) };
}

async function upsertPayment(dto: PiPaymentDTO, extra: Partial<AppPayment>) {
  return write((db) => {
    let p = db.payments.find((x) => x.id === dto.identifier);
    if (!p) {
      p = {
        id: dto.identifier,
        network: extra.network ?? "testnet",
        amount: dto.amount,
        memo: dto.memo,
        metadata: dto.metadata,
        status: "created",
        createdAt: now(),
        updatedAt: now(),
      };
      db.payments.push(p);
    }
    Object.assign(p, extra, { updatedAt: now() });
    return p;
  });
}

export async function appApprove(hostSlug: string, paymentId: string) {
  const { apiKey, project, network } = await appKey(hostSlug);
  const dto = await getPayment(apiKey, paymentId);
  if (!(dto.amount > 0)) throw new HttpError(400, "Số tiền không hợp lệ");
  await approvePayment(apiKey, paymentId);
  return upsertPayment(dto, { projectId: project.id, network, status: "approved" });
}

export async function appComplete(hostSlug: string, paymentId: string, txid: string) {
  const { apiKey, project, network } = await appKey(hostSlug);
  const dto = await completePayment(apiKey, paymentId, txid);
  const saved = await upsertPayment(dto, { projectId: project.id, network, status: "completed", txid });
  await markPaymentStep(project.id, network, saved);
  emitEvent("payment.completed", { projectId: project.id, app: project.name, network, paymentId, amount: dto.amount, memo: dto.memo, txid }).catch(() => undefined);
  return saved;
}

/** Giao dịch hoàn tất đầu tiên trên mỗi mạng → tự đánh dấu bước «Giao dịch Test-Pi» / «Kiểm tra Mainnet» (nếu đã mở). */
async function markPaymentStep(projectId: string, network: Network, pay: AppPayment) {
  const key = network === "testnet" ? "testnet_payment" : "mainnet_smoke";
  await write((db) => {
    const p = db.projects.find((x) => x.id === projectId);
    const s = p?.steps.find((x) => x.key === key);
    if (!p || !s || !["todo", "waiting_user", "failed"].includes(s.state)) return;
    setStep(p, key, "done", { evidence: { paymentId: pay.id, txid: pay.txid, amount: pay.amount, auto: true } });
  });
}

/** Thanh toán dở dang (Pi.authenticate → onIncompletePaymentFound): hoàn tất nếu đã có txid. */
export async function appIncomplete(hostSlug: string, paymentId: string) {
  const { apiKey, project, network } = await appKey(hostSlug);
  const dto = await getPayment(apiKey, paymentId);
  const txid = dto.transaction?.txid;
  if (txid && !dto.status.developer_completed) {
    const done = await completePayment(apiKey, paymentId, txid);
    const saved = await upsertPayment(done, { projectId: project.id, network, status: "completed", txid });
    await markPaymentStep(project.id, network, saved);
    return saved;
  }
  return upsertPayment(dto, { projectId: project.id, network, status: dto.status.cancelled || dto.status.user_cancelled ? "cancelled" : "approved" });
}

// ---------- Nạp credit cho Pi App Factory ----------

async function studio(): Promise<{ apiKey: string; network: Network }> {
  const n = await studioNetwork();
  if (!n.apiKey)
    throw new HttpError(503, `Máy chủ chưa cấu hình API key ${n.network === "mainnet" ? "Mainnet (PI_API_KEY_MAINNET)" : "Testnet (PI_API_KEY)"} cho việc nạp credit trên ${n.host}`);
  return { apiKey: n.apiKey, network: n.network };
}

/**
 * Tỉ lệ credit/π theo mạng. Test-π là tiền thử MIỄN PHÍ (lấy từ faucet) → mặc định KHÔNG đổi ra credit
 * (credit trả chi phí AI thật). Muốn cho người thử nghiệm ít credit, đặt CREDITS_PER_PI_TESTNET > 0 một cách có chủ đích.
 * Thanh toán Test-π vẫn chạy được để kiểm thử luồng thanh toán của chính Factory.
 */
export function creditRate(network: Network, env: Record<string, string | undefined> = process.env) {
  if (network !== "testnet") return config.creditsPerPi;
  const t = Number(env.CREDITS_PER_PI_TESTNET);
  return env.CREDITS_PER_PI_TESTNET && t >= 0 ? t : 0;
}
const rate = (network: Network) => creditRate(network);

export async function creditApprove(user: User, paymentId: string) {
  const { apiKey, network } = await studio();
  const dto = await getPayment(apiKey, paymentId);
  if (dto.user_uid !== user.piUid) throw new HttpError(403, "Thanh toán không thuộc về bạn");
  if (dto.metadata?.kind !== "credit_topup") throw new HttpError(400, "Không phải giao dịch nạp credit");
  await approvePayment(apiKey, paymentId);
  return upsertPayment(dto, { userId: user.id, network, status: "approved" });
}

export async function creditComplete(user: User, paymentId: string, txid: string) {
  const { apiKey, network } = await studio();
  const before = await getPayment(apiKey, paymentId);
  if (before.user_uid !== user.piUid) throw new HttpError(403, "Thanh toán không thuộc về bạn");
  const dto = await completePayment(apiKey, paymentId, txid);
  const pay = await upsertPayment(dto, { userId: user.id, network, status: "completed", txid });
  const credits = Math.floor(dto.amount * rate(network));
  // Ghi cả khi 0 credit (Test-π): giữ dấu vết + chống ghi trùng theo piPaymentId
  await addCredits(user.id, credits, `Nạp ${dto.amount} ${network === "testnet" ? "Test-π" : "π"}${credits ? "" : " (thử thanh toán, không cộng credit)"}`, { piPaymentId: paymentId, txid });
  await audit(user.id, "credit_topup", paymentId, { amount: dto.amount, credits, network });
  return { payment: pay, credits };
}

export async function creditIncomplete(user: User, paymentId: string) {
  const { apiKey, network } = await studio();
  const dto = await getPayment(apiKey, paymentId);
  if (dto.user_uid !== user.piUid) throw new HttpError(403, "Thanh toán không thuộc về bạn");
  const txid = dto.transaction?.txid;
  if (txid && !dto.status.developer_completed) return creditComplete(user, paymentId, txid);
  if (txid && dto.status.developer_completed) {
    // Đảm bảo credit đã được cộng (idempotent theo piPaymentId)
    await addCredits(user.id, Math.floor(dto.amount * rate(network)), `Nạp ${dto.amount} ${network === "testnet" ? "Test-π" : "π"}`, { piPaymentId: paymentId, txid });
  }
  return { ok: true };
}

export async function listPayments(projectId: string) {
  return read((db) => db.payments.filter((p) => p.projectId === projectId).slice(-20).reverse());
}

export const newPaymentId = () => id("pay_");
