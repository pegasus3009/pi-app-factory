"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { useMe } from "@/components/useMe";

interface Plugin {
  id: string;
  group: string;
  name: string;
  what: string;
  docs: string;
  configured: boolean;
  env: { key: string; required: boolean; note: string; set: boolean }[];
}
interface Route { provider: "anthropic" | "openai" | "gemini"; model: string; priceIn: number; priceOut: number }
interface Status {
  plugins: Plugin[];
  aiRoutes: Record<string, Route>;
  log: { plugin: string; action: string; ok: boolean; detail?: string; at: string }[];
  stages: { stage: string; label: string }[];
}

const GROUPS: [string, string][] = [
  ["design", "🎨 Thiết kế"],
  ["code", "💻 Mã nguồn"],
  ["ai", "🤖 AI viết code"],
  ["hosting", "🚀 Hosting"],
  ["domain", "🌐 Domain / DNS"],
  ["automation", "⚡ Tự động hoá"],
];

// Gợi ý giá (USD / 1 triệu token) — kiểm tra lại trang giá của nhà cung cấp
const PRESETS: Record<string, { model: string; priceIn: number; priceOut: number }> = {
  anthropic: { model: "claude-sonnet-5-5", priceIn: 3, priceOut: 15 },
  openai: { model: "gpt-5", priceIn: 1.25, priceOut: 10 },
  gemini: { model: "gemini-2.5-pro", priceIn: 1.25, priceOut: 10 },
};

export default function PluginsPage() {
  const { me } = useMe();
  const [s, setS] = useState<Status | null>(null);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [testing, setTesting] = useState("");
  const [routes, setRoutes] = useState<Record<string, Route | null>>({});
  const [saved, setSaved] = useState("");

  const load = useCallback(
    () =>
      api<Status>("/api/plugins")
        .then((x) => {
          setS(x);
          setRoutes(x.aiRoutes);
        })
        .catch((e) => setErr(e.message)),
    [],
  );
  useEffect(() => {
    if (me?.isAdmin) load();
  }, [me?.isAdmin, load]);

  if (!me) return <div className="card">Đang tải…</div>;
  if (!me.isAdmin) return <div className="card">Trang này chỉ dành cho quản trị.</div>;
  if (!s) return <div className="card">{err || "Đang tải plugin…"}</div>;

  const test = async (id: string) => {
    setTesting(id);
    try {
      const r = await api<{ message: string }>("/api/plugins", { action: "test", id });
      setResult((x) => ({ ...x, [id]: { ok: true, text: r.message } }));
    } catch (e) {
      setResult((x) => ({ ...x, [id]: { ok: false, text: e instanceof Error ? e.message : String(e) } }));
    } finally {
      setTesting("");
      load();
    }
  };

  const saveRoutes = async () => {
    setSaved("");
    try {
      const x = await api<Status>("/api/plugins", { action: "routes", routes });
      setS(x);
      setRoutes(x.aiRoutes);
      setSaved("✅ Đã lưu định tuyến AI.");
    } catch (e) {
      setSaved("❌ " + (e instanceof Error ? e.message : String(e)));
    }
  };

  const aiReady = (prov: string) => s.plugins.find((p) => p.id === prov)?.configured;

  return (
    <div className="space-y-6">
      <section className="card space-y-2">
        <h1 className="text-xl font-bold">🔌 Plugin kết nối dịch vụ ngoài</h1>
        <p className="text-sm text-violet-900/70">
          Chỉ quản trị thấy trang này. Token/API key <b>chỉ đặt trong biến môi trường trên máy chủ</b> (hPanel → VPS → Docker Manager → dự án
          pi-app-factory → Environment), không nhập ở đây và không bao giờ hiển thị lại. Đặt xong, cập nhật dự án Docker rồi bấm «Kiểm tra kết nối».
        </p>
      </section>

      {GROUPS.map(([g, title]) => (
        <section key={g} className="space-y-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {s.plugins
              .filter((p) => p.group === g)
              .map((p) => (
                <div key={p.id} className="card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold">{p.name}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.configured ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-600"}`}>
                      {p.configured ? "Đã cấu hình" : "Chưa cấu hình"}
                    </span>
                  </div>
                  <p className="text-sm">{p.what}</p>
                  <ul className="space-y-1 text-xs">
                    {p.env.map((e) => (
                      <li key={e.key}>
                        {e.set ? "✅" : e.required ? "⬜" : "▫️"} <code className="rounded bg-violet-50 px-1">{e.key}</code>
                        {!e.required && <span className="text-violet-900/50"> (tuỳ chọn)</span>} — {e.note}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center gap-2">
                    <button className="btn" disabled={!p.configured || testing === p.id} onClick={() => test(p.id)}>
                      {testing === p.id ? "Đang kiểm tra…" : "Kiểm tra kết nối"}
                    </button>
                    {p.env.length > 0 && (
                      <a className="text-sm text-violet-700 underline" href={p.docs} target="_blank" rel="noreferrer">
                        Lấy token ↗
                      </a>
                    )}
                  </div>
                  {result[p.id] && <p className={`text-sm ${result[p.id].ok ? "text-emerald-700" : "text-red-600"}`}>{result[p.id].text}</p>}
                </div>
              ))}
          </div>
        </section>
      ))}

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">🧭 Định tuyến AI theo bước</h2>
        <p className="text-sm text-violet-900/70">
          Mặc định mọi bước dùng Claude ({me.settings.systemModel}). Có thể chọn model khác cho từng bước (vd. ChatGPT viết nội dung, Claude sinh code).
          Giá (USD / 1 triệu token) dùng để quy đổi credit — hãy nhập đúng giá trên trang của nhà cung cấp. Chỉ áp dụng cho «AI hệ thống», không ảnh hưởng người dùng BYOK.
        </p>
        <div className="space-y-2">
          {s.stages.map(({ stage, label }) => {
            const r = routes[stage];
            const set = (v: Route | null) => setRoutes((x) => ({ ...x, [stage]: v }));
            return (
              <div key={stage} className="grid items-center gap-2 rounded-xl border border-violet-100 p-2 text-sm md:grid-cols-[180px_170px_1fr_90px_90px]">
                <b>{label}</b>
                <select
                  className="input"
                  value={r?.provider ?? ""}
                  onChange={(e) => {
                    const prov = e.target.value as Route["provider"] | "";
                    set(prov ? { provider: prov, ...PRESETS[prov] } : null);
                  }}
                >
                  <option value="">Mặc định (Claude)</option>
                  <option value="anthropic">Claude — model khác</option>
                  <option value="openai" disabled={!aiReady("openai")}>ChatGPT / OpenAI{aiReady("openai") ? "" : " (chưa có key)"}</option>
                  <option value="gemini" disabled={!aiReady("gemini")}>Gemini{aiReady("gemini") ? "" : " (chưa có key)"}</option>
                </select>
                <input className="input" disabled={!r} value={r?.model ?? ""} placeholder="model" onChange={(e) => r && set({ ...r, model: e.target.value })} />
                <input className="input" disabled={!r} type="number" step="0.01" min="0" title="Giá vào / 1M token" value={r?.priceIn ?? ""} onChange={(e) => r && set({ ...r, priceIn: Number(e.target.value) })} />
                <input className="input" disabled={!r} type="number" step="0.01" min="0" title="Giá ra / 1M token" value={r?.priceOut ?? ""} onChange={(e) => r && set({ ...r, priceOut: Number(e.target.value) })} />
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <button className="btn" onClick={saveRoutes}>Lưu định tuyến</button>
          {saved && <span className="text-sm">{saved}</span>}
        </div>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">📜 Nhật ký plugin</h2>
        {!s.log.length && <p className="text-sm text-violet-900/60">Chưa có hoạt động.</p>}
        <ul className="space-y-1 text-sm">
          {s.log.map((l, i) => (
            <li key={i}>
              {l.ok ? "✅" : "❌"} <b>{l.plugin}</b> · {l.action} · <span className="text-violet-900/50">{new Date(l.at).toLocaleString("vi-VN")}</span>
              {l.detail && <span className="block pl-6 text-xs text-violet-900/70">{l.detail}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
