"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

interface Integrations {
  github?: { url: string; repo: string; version: number; at: string };
  vercel?: { url: string; version: number; at: string };
  netlify?: { url: string; version: number; at: string };
  cloudflare?: { hosts: string[]; at: string };
}

const TARGETS = [
  { id: "github", icon: "🐙", name: "GitHub", action: "Đẩy mã nguồn", hint: "Repo pi-app-<slug>, mỗi lần đẩy là một commit." },
  { id: "vercel", icon: "▲", name: "Vercel", action: "Triển khai", hint: "Trang tĩnh trên vercel.app; thanh toán Pi đi qua backend Factory." },
  { id: "netlify", icon: "◆", name: "Netlify", action: "Triển khai", hint: "Trang tĩnh trên netlify.app." },
  { id: "cloudflare", icon: "☁️", name: "Cloudflare DNS", action: "Tạo tên miền con", hint: "<slug>-test / <slug> trên domain của bạn, trỏ về VPS." },
] as const;

export default function PublishPanel({ projectId, integrations, hasDeployment, onDone }: { projectId: string; integrations?: Integrations; hasDeployment: boolean; onDone: () => void }) {
  const [configured, setConfigured] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string; url?: string }>>({});

  useEffect(() => {
    api<{ plugins: { id: string; configured: boolean }[] }>("/api/plugins")
      .then((s) => setConfigured(Object.fromEntries(s.plugins.map((p) => [p.id, p.configured]))))
      .catch(() => undefined);
  }, []);

  const run = async (plugin: string) => {
    setBusy(plugin);
    try {
      const r = await api<{ url: string; message: string }>(`/api/projects/${projectId}/plugins`, { plugin });
      setMsg((m) => ({ ...m, [plugin]: { ok: true, text: r.message, url: r.url } }));
      onDone();
    } catch (e) {
      setMsg((m) => ({ ...m, [plugin]: { ok: false, text: e instanceof Error ? e.message : String(e) } }));
    } finally {
      setBusy("");
    }
  };

  const last = (id: string) => {
    const i = integrations?.[id as keyof Integrations] as { url?: string; hosts?: string[]; version?: number; at: string } | undefined;
    if (!i) return null;
    const url = i.url ?? (i.hosts?.[0] ? `https://${i.hosts[0]}` : undefined);
    return (
      <p className="text-xs text-violet-900/70">
        Lần gần nhất{i.version ? ` (v${i.version})` : ""}: {new Date(i.at).toLocaleString("vi-VN")}
        {url && (
          <>
            {" — "}
            <a className="text-violet-700 underline" href={url} target="_blank" rel="noreferrer">{url.replace(/^https?:\/\//, "")}</a>
          </>
        )}
      </p>
    );
  };

  return (
    <div className="space-y-3">
      {!hasDeployment && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Hãy hoàn tất bước «Đăng ký & triển khai Testnet» trước — bản xuất bản ra ngoài dùng backend thanh toán và validation key của bản Testnet.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {TARGETS.map((t) => (
          <div key={t.id} className="space-y-2 rounded-xl border border-violet-100 p-3">
            <div className="flex items-center justify-between">
              <b>{t.icon} {t.name}</b>
              {!configured[t.id] && <a href="/plugins" className="text-xs text-amber-700 underline">chưa cấu hình</a>}
            </div>
            <p className="text-xs text-violet-900/60">{t.hint}</p>
            <button className="btn" disabled={!configured[t.id] || !hasDeployment || !!busy} onClick={() => run(t.id)}>
              {busy === t.id ? "Đang chạy…" : t.action}
            </button>
            {msg[t.id] && (
              <p className={`text-sm ${msg[t.id].ok ? "text-emerald-700" : "text-red-600"}`}>
                {msg[t.id].text}
              </p>
            )}
            {last(t.id)}
          </div>
        ))}
      </div>
      <p className="text-xs text-violet-900/50">Nếu chạy app ở domain mới (Vercel/Netlify/tên miền con), cập nhật App URL trên Pi Developer Portal cho đúng domain đó và giữ validation-key.txt ở gốc (đã kèm sẵn).</p>
    </div>
  );
}
