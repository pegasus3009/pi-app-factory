"use client";
import { useState } from "react";
import { api, piTopUp } from "@/lib/client";
import { useMe, refreshMe, type Me } from "@/components/useMe";

const PROVIDERS = [
  { id: "anthropic", label: "Anthropic Claude", model: "claude-opus-5-5", baseUrl: false },
  { id: "openai-compatible", label: "OpenAI-compatible (OpenAI, OpenRouter, tự host…)", model: "", baseUrl: true },
  { id: "gemini", label: "Google Gemini", model: "", baseUrl: false },
];

export default function Settings() {
  const { me } = useMe();
  const [amount, setAmount] = useState(1);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!me) return <div className="card">Đang tải…</div>;
  if (!me.user) return <div className="card">Hãy đăng nhập.</div>;

  const topup = async () => {
    setBusy(true);
    setMsg("");
    try {
      const r = await piTopUp(me.settings.sandbox, amount);
      setMsg(r.credits > 0 ? `✅ Đã cộng ${r.credits} credit.` : "✅ Thanh toán thử Test-π thành công (Testnet không cộng credit).");
      refreshMe();
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {msg && <p className="card lg:col-span-2">{msg}</p>}
      <p className="text-xs text-violet-900/60 lg:col-span-2">
        Tài khoản @{me.user.username}
        {me.user.piUid && !me.user.piUid.startsWith("dev:") && (
          <>
            {" "}· Pi UID <code className="rounded bg-violet-50 px-1 select-all">{me.user.piUid}</code>
            {me.isAdmin && " · quản trị (ghim UID này vào ADMIN_PI_UIDS để chắc chắn)"}
          </>
        )}
      </p>
      <section className="card space-y-4">
        <h2 className="text-lg font-bold">💰 Credit</h2>
        <p className="text-3xl font-bold text-amber-700">{Math.floor(me.balance ?? 0)} <span className="text-base font-medium">credit</span></p>
        <p className="text-sm text-violet-900/60">
          {me.settings.creditsPerPi > 0
            ? `1 ${me.settings.network === "testnet" ? "Test-π" : "π"} = ${me.settings.creditsPerPi} credit.`
            : "Testnet: Test-π miễn phí nên chỉ dùng để thử luồng thanh toán, không cộng credit. Nạp credit thật ở bản Mainnet."}{" "}
          Credit dùng cho AI hệ thống ({me.settings.systemModel}).
        </p>
        <div className="flex gap-2">
          <input type="number" min={0.1} step={0.1} className="input w-32" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <button className="btn" disabled={busy || !me.settings.topupEnabled || !(amount > 0)} onClick={topup}>
            {me.settings.creditsPerPi > 0 ? `Nạp ${amount} π → ${Math.floor(amount * me.settings.creditsPerPi)} credit` : `Thử thanh toán ${amount} Test-π`}
          </button>
        </div>
        {!me.settings.topupEnabled && <p className="text-xs text-amber-800">Máy chủ chưa cấu hình PI_API_KEY nên chưa nạp được bằng Pi.</p>}
        <div>
          <h3 className="mb-2 text-sm font-semibold">Lịch sử</h3>
          <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">
            {me.ledger?.map((l) => (
              <li key={l.id} className="flex justify-between border-b border-violet-50 py-1">
                <span>{l.reason}</span>
                <span className={l.delta >= 0 ? "text-green-700" : "text-red-700"}>{l.delta > 0 ? "+" : ""}{l.delta}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <AIForm me={me} onMsg={setMsg} />
    </div>
  );
}

function AIForm({ me, onMsg: setMsg }: { me: Me; onMsg: (m: string) => void }) {
  const [mode, setMode] = useState<"system" | "byok">(me.ai?.mode ?? "system");
  const [provider, setProvider] = useState(me.ai?.provider ?? "anthropic");
  const [model, setModel] = useState(me.ai?.model ?? "");
  const [baseUrl, setBaseUrl] = useState(me.ai?.baseUrl ?? "");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await api("/api/settings/ai", { mode, provider, model, baseUrl, apiKey: apiKey || undefined });
      setApiKey("");
      setMsg("✅ Đã lưu cấu hình AI.");
      refreshMe();
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  const prov = PROVIDERS.find((p) => p.id === provider)!;
  return (
      <form onSubmit={save} className="card space-y-4">
        <h2 className="text-lg font-bold">🤖 Nguồn AI</h2>
        <div className="grid gap-2">
          <label className={`cursor-pointer rounded-xl border p-3 ${mode === "system" ? "border-violet-500 bg-violet-50" : "border-violet-100"}`}>
            <input type="radio" className="mr-2" checked={mode === "system"} onChange={() => setMode("system")} />
            <b>AI hệ thống</b> — trả bằng credit. {!me.settings.systemAIEnabled && <span className="text-xs text-amber-800">(máy chủ chưa cấu hình ANTHROPIC_API_KEY)</span>}
          </label>
          <label className={`cursor-pointer rounded-xl border p-3 ${mode === "byok" ? "border-violet-500 bg-violet-50" : "border-violet-100"}`}>
            <input type="radio" className="mr-2" checked={mode === "byok"} onChange={() => setMode("byok")} />
            <b>AI của tôi (BYOK)</b> — dùng khóa API riêng, bạn trả trực tiếp cho nhà cung cấp.
          </label>
        </div>
        {mode === "byok" && (
          <div className="space-y-3">
            <div>
              <label className="label">Nhà cung cấp</label>
              <select className="input" value={provider} onChange={(e) => setProvider(e.target.value)}>
                {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Model</label>
              <input className="input" placeholder={prov.model || "tên model của nhà cung cấp"} value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
            {prov.baseUrl && (
              <div>
                <label className="label">Base URL</label>
                <input className="input" placeholder="https://api.openai.com/v1" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
              </div>
            )}
            <div>
              <label className="label">API key {me.ai?.hasKey && "(đã lưu — để trống nếu không đổi)"}</label>
              <input className="input font-mono" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
            </div>
            <p className="text-xs text-violet-900/50">Khóa được mã hóa AES-256-GCM khi lưu, chỉ dùng phía máy chủ, không bao giờ gửi lại trình duyệt.</p>
          </div>
        )}
        <button className="btn" disabled={busy}>Lưu</button>
      </form>
  );
}
