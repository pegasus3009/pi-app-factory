"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { GitStatus } from "@/lib/gitsync";

export default function GitSync({ projectId, configured, onDone }: { projectId: string; configured: boolean; onDone: () => void }) {
  const [s, setS] = useState<GitStatus | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(() => {
    if (!configured) return;
    api<GitStatus>(`/api/projects/${projectId}/git`).then(setS).catch((e) => setMsg({ ok: false, text: (e as Error).message }));
  }, [projectId, configured]);
  useEffect(() => { load(); }, [load]);

  const run = async (action: string, extra: Record<string, unknown> = {}) => {
    setBusy(action + (extra.force ? "-force" : "")); setMsg(null);
    try {
      const r = await api<{ message: string; status: GitStatus }>(`/api/projects/${projectId}/git`, { action, ...extra });
      setS(r.status); setMsg({ ok: true, text: r.message }); onDone();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message }); load();
    } finally { setBusy(""); }
  };

  return (
    <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <b>🐙 GitHub — đồng bộ 2 chiều</b>
        {!configured && <a href="/plugins" className="text-xs text-amber-700 underline">chưa cấu hình</a>}
      </div>
      <p className="text-xs text-violet-900/60">
        Factory ⇄ repo <code>pi-app-&lt;slug&gt;</code>. Sửa <code>src/index.html</code> trên GitHub (hoặc bằng Claude Code/Cursor) → Factory kéo về thành phiên bản mới. Mỗi phiên bản mới trong Factory → tự đẩy lên GitHub.
      </p>
      {s?.linked && (
        <div className="grid gap-1 rounded-lg bg-white p-2 text-xs sm:grid-cols-2">
          <div>Repo: <a className="text-violet-700 underline" href={s.url} target="_blank" rel="noreferrer">{s.repo}</a> @{s.branch}</div>
          <div>Đã đồng bộ: v{s.syncedVersion} · commit {s.remoteCommit}</div>
          <div>{s.localAhead ? `⬆ Factory có v${s.currentVersion} chưa đẩy` : "✅ Factory đã lên GitHub"}</div>
          <div>{s.remoteAhead ? "⬇ GitHub có thay đổi chưa kéo" : "✅ Không có gì mới trên GitHub"}</div>
          <div>{s.hook ? "🔔 Tự kéo khi có push (webhook)" : "🔕 Chưa có webhook — bấm Kéo về thủ công"}</div>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={s.autoPush} disabled={!!busy} onChange={(e) => run("settings", { autoPush: e.target.checked })} /> Tự đẩy phiên bản mới
          </label>
        </div>
      )}
      {s?.conflict && (
        <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
          <p>⚠️ {s.conflict}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn text-xs" disabled={!!busy} onClick={() => run("push", { force: true })}>Giữ bản Factory (ghi đè lên GitHub)</button>
            <button className="btn-ghost text-xs" disabled={!!busy} onClick={() => run("pull", { force: true })}>Lấy bản GitHub (thành phiên bản mới)</button>
          </div>
          <p className="text-xs">Không mất gì: commit cũ vẫn trong lịch sử Git, phiên bản cũ vẫn trong tab Phiên bản.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!configured || !!busy} onClick={() => run("push")}>{busy === "push" ? "Đang đẩy…" : s?.linked ? "⬆ Đẩy lên" : "🔗 Tạo repo & đẩy lên"}</button>
        {s?.linked && <button className="btn-ghost" disabled={!!busy} onClick={() => run("pull")}>{busy === "pull" ? "Đang kéo…" : "⬇ Kéo về"}</button>}
        {s?.linked && <button className="btn-ghost" disabled={!!busy} onClick={load}>↻</button>}
        {s?.linked && (
          <button className="ml-auto text-xs text-violet-900/50 underline" disabled={!!busy} onClick={() => confirm("Bỏ liên kết repo? Repo trên GitHub vẫn giữ nguyên.") && run("settings", { unlink: true })}>
            Bỏ liên kết
          </button>
        )}
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
