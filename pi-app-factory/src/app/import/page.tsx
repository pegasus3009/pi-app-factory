"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useMe } from "@/components/useMe";
import type { AuditResult } from "@/lib/audit";

const ICON = { ok: "✅", warn: "⚠️", fail: "❌", na: "➖" } as const;

export default function ImportPage() {
  const { me } = useMe();
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [r, setR] = useState<AuditResult | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const [domainPi, setDomainPi] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("repo");
    if (q) queueMicrotask(() => setRepo(q));
  }, []);
  async function addProject() {
    if (!r) return;
    setAdding(true); setAddErr("");
    try {
      const out = await api<{ id: string }>("/api/import/project", { repo: `https://github.com/${r.repo}/tree/${r.branch}`, domainPi: domainPi || undefined, appUrl: appUrl || undefined });
      router.push(`/projects/${out.id}`);
    } catch (x) { setAddErr((x as Error).message); setAdding(false); }
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(""); setR(null);
    try { setR(await api<AuditResult>("/api/import", { repo })); }
    catch (x) { setErr((x as Error).message); }
    finally { setBusy(false); }
  }

  if (!me?.user) return <main className="mx-auto max-w-3xl p-6"><div className="card">Hãy đăng nhập để dùng tính năng này. / Please sign in.</div></main>;

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">📥 Nhập app có sẵn / Import an existing app</h1>
        <p className="text-sm text-violet-900/70">
          Dán link GitHub của app (app Lovable: bật GitHub sync trong Lovable rồi dán link repo). Factory đọc mã, chấm mức tích hợp Pi và viết sẵn lời nhắn sửa cho Lovable / Claude Code. Chỉ đọc, không ghi gì vào repo.
        </p>
      </div>
      <form onSubmit={run} className="card flex flex-col gap-2 sm:flex-row">
        <input className="input flex-1" placeholder="https://github.com/ten-ban/ten-repo" value={repo} onChange={(e) => setRepo(e.target.value)} />
        <button className="btn" disabled={busy || !repo.trim()}>{busy ? "Đang đọc mã…" : "🔍 Kiểm tra / Audit"}</button>
      </form>
      {err && <div className="card border-red-200 bg-red-50 text-sm text-red-800">{err}</div>}
      {r && (
        <>
          <div className="card space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b>{r.repo} <span className="font-normal text-violet-900/60">@{r.branch} · {r.framework} · {r.scanned} file</span></b>
              <span className={`text-2xl font-bold ${r.score >= 80 ? "text-green-700" : r.score >= 50 ? "text-amber-600" : "text-red-700"}`}>{r.score}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-violet-100"><div className="h-full bg-violet-600" style={{ width: `${r.score}%` }} /></div>
          </div>
          <div className="card divide-y divide-violet-100 p-0">
            {r.items.map((i) => (
              <details key={i.id} className="p-3" open={i.status === "fail"}>
                <summary className="cursor-pointer font-medium">{ICON[i.status]} {i.title}</summary>
                <p className="mt-1 text-sm text-violet-900/80">{i.detail}</p>
                {i.status !== "ok" && i.status !== "na" && i.fix && <p className="mt-1 text-sm">🔧 {i.fix}</p>}
                {!!i.files?.length && <p className="mt-1 break-all font-mono text-xs text-violet-900/60">{i.files.slice(0, 6).join(" · ")}</p>}
              </details>
            ))}
          </div>
          {r.items.some((i) => i.id === "secret" && i.status === "fail") && (
            <div className="card border-red-300 bg-red-50 text-sm text-red-900">
              🔐 Nghi lộ API key. Đừng dán khoá vào đây hay vào chat. Vào Developer Portal tạo khoá mới, rồi chỉ lưu khoá mới trong secret của máy chủ.
            </div>
          )}
          {r.fixPrompt ? (
            <div className="card space-y-2">
              <b>🤖 Lời nhắn sửa cho AI (dán vào Lovable hoặc Claude Code)</b>
              <textarea className="input h-56 font-mono text-xs" readOnly value={r.fixPrompt} />
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={() => { navigator.clipboard.writeText(r.fixPrompt); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                  {copied ? "Đã chép ✓" : "📋 Chép lời nhắn"}
                </button>
                <a className="btn-ghost" href="https://lovable.dev/projects" target="_blank" rel="noreferrer">Mở Lovable ↗</a>
                <a className="btn-ghost" href={`https://github.com/${r.repo}`} target="_blank" rel="noreferrer">Mở repo ↗</a>
              </div>
              <p className="text-xs text-violet-900/60">Sửa xong, bấm Kiểm tra lại để xem điểm mới. Sau đó đăng ký app trên Developer Portal như dự án bình thường.</p>
            </div>
          ) : (
            <div className="card space-y-3 border-green-200 bg-green-50 text-sm text-green-900">
              <p>🎉 Đạt 100% — không còn mục cần sửa. Nhập app vào danh sách dự án để theo dõi các bước Testnet → Mainnet, hồ sơ niêm yết và bộ dự thi Pi Next.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className="input" placeholder="Domain .pi (tuỳ chọn), vd photo.pi" value={domainPi} onChange={(e) => setDomainPi(e.target.value)} />
                <input className="input" placeholder="App URL đang chạy (tuỳ chọn), https://…" value={appUrl} onChange={(e) => setAppUrl(e.target.value)} />
              </div>
              <button className="btn" disabled={adding} onClick={addProject}>{adding ? "Đang nhập…" : "➕ Nhập vào danh sách dự án"}</button>
              {addErr && <p className="text-red-700">{addErr}</p>}
              <p className="text-xs text-green-900/70">App vẫn chạy trên hosting và backend của riêng nó (vd Lovable + Supabase); Factory không lưu API key của app này.</p>
            </div>
          )}
        </>
      )}
    </main>
  );
}
