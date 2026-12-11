"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { refreshMe, useMe } from "@/components/useMe";

interface Batch {
  id: string;
  status: string;
  createdAt: string;
  items: { line: string; projectId?: string; status: string; error?: string }[];
}

const SAMPLE = `caphe.pi | quán cà phê nhỏ ở Đà Lạt bán cà phê hạt
hoctienganh.pi | quiz luyện từ vựng tiếng Anh
Đặt lịch cắt tóc cho tiệm tóc nam ở Hà Nội`;

export default function BatchPage() {
  const [text, setText] = useState("");
  const [lang, setLang] = useState("vi");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { me } = useMe();
  const admin = !!me?.isAdmin;

  useEffect(() => {
    if (!admin) return;
    const load = () => api<{ batches: Batch[] }>("/api/batch").then((r) => setBatches(r.batches)).catch(() => undefined);
    load();
    const t = setInterval(() => {
      load();
      refreshMe();
    }, 4000);
    return () => clearInterval(t);
  }, [admin]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/batch", { text, language: lang });
      setText("");
      const r = await api<{ batches: Batch[] }>("/api/batch");
      setBatches(r.batches);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const ICON: Record<string, string> = { queued: "⚪", running: "⏳", done: "✅", failed: "❌" };
  if (!me) return <main className="mx-auto max-w-3xl p-6 text-sm text-violet-900/60">Đang tải…</main>;
  if (!admin)
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="card text-sm">🔒 «Hàng loạt» chỉ dành cho quản trị. / Batch creation is admin-only. <Link className="underline" href="/dashboard">Về Dự án</Link></div>
      </main>
    );
  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <form onSubmit={submit} className="card h-fit space-y-4">
        <h2 className="text-lg font-bold">🏭 Sản xuất hàng loạt</h2>
        <p className="text-sm text-violet-900/60">
          Mỗi dòng là một app: một ý tưởng, hoặc <code>domain.pi | ghi chú</code>. AI sẽ phân tích → lập Blueprint → sinh app → kiểm thử, rồi dừng ở bước
          “Xem trước” để bạn duyệt từng app và tự làm các bước Testnet/Mainnet.
        </p>
        <textarea className="input min-h-48 font-mono" placeholder={SAMPLE} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2">
          <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
          <button type="button" className="btn-ghost whitespace-nowrap" onClick={() => setText(SAMPLE)}>Dùng mẫu</button>
        </div>
        <button className="btn w-full" disabled={busy || !text.trim()}>{busy ? "Đang tạo lô…" : `Chạy ${text.split("\n").filter((l) => l.trim()).length} app`}</button>
        {err && <p className="text-sm text-red-600">{err}</p>}
      </form>
      <section className="space-y-3">
        {batches.length === 0 && <div className="card text-violet-900/60">Chưa có lô nào.</div>}
        {batches.map((b) => (
          <div key={b.id} className="card">
            <div className="mb-2 flex justify-between text-sm">
              <b>Lô {new Date(b.createdAt).toLocaleString("vi-VN")}</b>
              <span>{b.status === "done" ? "Hoàn tất" : b.status === "running" ? "Đang chạy…" : "Chờ"}</span>
            </div>
            <ul className="space-y-1 text-sm">
              {b.items.map((it, i) => (
                <li key={i} className="flex gap-2">
                  <span>{ICON[it.status]}</span>
                  <span className="flex-1">{it.line}{it.error && <span className="block text-xs text-red-600">{it.error}</span>}</span>
                  {it.projectId && <Link className="text-violet-700 underline" href={`/projects/${it.projectId}`}>Mở</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
