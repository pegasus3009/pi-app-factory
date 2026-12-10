"use client";
import { useEffect, useState } from "react";
import type { Screen, VisualGuide as G } from "@/lib/visual-guides";

function Qr() {
  // Ô vuông giả lập mã QR (không phải mã thật)
  const cells = Array.from({ length: 49 }, (_, i) => ((i * 7919) % 5) < 2 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(i));
  return (
    <div className="grid h-20 w-20 grid-cols-7 gap-px rounded bg-white p-1">
      {cells.map((c, i) => <span key={i} className={c ? "bg-violet-950" : "bg-white"} />)}
    </div>
  );
}

function ScreenView({ s, k }: { s: Screen; k: number }) {
  const body = (
    <div key={k} className="vg-in flex h-full flex-col gap-2 p-3 text-[11px]">
      <div className="rounded bg-violet-100 px-2 py-1 font-semibold text-violet-900">{s.title}</div>
      {s.lines.map((l, i) => <div key={i} className="rounded bg-white/80 px-2 py-1 text-violet-950">{l}</div>)}
      {"list" in s && s.list && (
        <ul className="space-y-1">
          {s.list.map((l, i) => (
            <li key={i} className={`flex items-center gap-1 rounded px-2 py-1 ${i === s.check ? "vg-pulse bg-amber-100" : "bg-white/80"}`}>
              <span>{s.check !== undefined && i < s.check ? "✅" : "⬜"}</span>{l}
            </li>
          ))}
        </ul>
      )}
      {s.kind === "desktop" && s.qr && <div className="mx-auto mt-1"><Qr /></div>}
      {s.kind === "phone" && s.qr === "scan" && (
        <div className="relative mx-auto mt-1 grid h-24 w-24 place-items-center rounded-lg border-2 border-dashed border-violet-400">
          <Qr />
          <span className="vg-scan absolute inset-x-1 h-0.5 bg-green-500" />
        </div>
      )}
      {s.button && <div className="vg-pulse mt-auto rounded-lg bg-violet-700 px-2 py-1.5 text-center font-semibold text-white">{s.button}</div>}
    </div>
  );
  if (s.kind === "desktop")
    return (
      <div className="mx-auto w-64">
        <div className="h-40 overflow-hidden rounded-t-lg border-4 border-slate-700 bg-gradient-to-b from-violet-50 to-white">{body}</div>
        <div className="mx-auto h-2 w-72 -translate-x-4 rounded-b bg-slate-600" />
      </div>
    );
  return (
    <div className="mx-auto h-64 w-36 overflow-hidden rounded-[1.4rem] border-[6px] border-slate-800 bg-gradient-to-b from-violet-50 to-white shadow-lg">
      <div className="mx-auto mt-1 h-1 w-10 rounded bg-slate-800" />
      {body}
    </div>
  );
}

export default function VisualGuide({ g, compact = false }: { g: G; compact?: boolean }) {
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(true);
  const n = g.steps.length;
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 3800);
    return () => clearTimeout(t);
  }, [i, play, n]);
  const st = g.steps[i];
  return (
    <div className={`card space-y-3 ${compact ? "p-3" : ""}`}>
      <style>{`
        @keyframes vgIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .vg-in{animation:vgIn .45s ease-out}
        @keyframes vgPulse{0%,100%{box-shadow:0 0 0 0 rgba(124,58,237,.55)}50%{box-shadow:0 0 0 6px rgba(124,58,237,0)}}
        .vg-pulse{animation:vgPulse 1.4s infinite}
        @keyframes vgScan{0%{top:8%}50%{top:88%}100%{top:8%}}
        .vg-scan{animation:vgScan 1.8s ease-in-out infinite}
        @media (prefers-reduced-motion: reduce){.vg-in,.vg-pulse,.vg-scan{animation:none}}
      `}</style>
      <div className="flex items-start justify-between gap-2">
        <div>
          <b>{g.icon} {g.title}</b>
          <div className="text-xs text-violet-900/60">{g.titleEn} · 👤 {g.who} · ⏱ {g.when}</div>
        </div>
        <button className="btn-ghost shrink-0 text-xs" onClick={() => setPlay((p) => !p)} aria-label={play ? "Tạm dừng" : "Phát"}>{play ? "⏸" : "▶"}</button>
      </div>
      <div className="grid items-center gap-3 sm:grid-cols-[auto,1fr]">
        <ScreenView s={st.screen} k={i} />
        <div className="space-y-2">
          <div className="text-xs font-semibold text-violet-700">Bước {i + 1}/{n}</div>
          <p className="font-medium">{st.caption}</p>
          <p className="text-sm text-violet-900/60">{st.captionEn}</p>
          {st.tip && <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">💡 {st.tip}</p>}
          <div className="flex gap-1 pt-1">
            {g.steps.map((_, j) => (
              <button key={j} onClick={() => { setI(j); setPlay(false); }} aria-label={`Bước ${j + 1}`}
                className={`h-1.5 flex-1 rounded ${j === i ? "bg-violet-700" : j < i ? "bg-violet-300" : "bg-violet-100"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost text-xs" onClick={() => { setI((i - 1 + n) % n); setPlay(false); }}>← Trước</button>
            <button className="btn-ghost text-xs" onClick={() => { setI((i + 1) % n); setPlay(false); }}>Tiếp →</button>
          </div>
        </div>
      </div>
      {g.note && <p className="rounded-lg bg-red-50 px-2 py-1.5 text-xs text-red-900">🔐 {g.note}</p>}
      <p className="text-[10px] text-violet-900/40">Hình minh hoạ mô phỏng, giao diện thật có thể khác. {g.link && <>Trang: <a className="underline" href={g.link.href} target="_blank" rel="noreferrer">{g.link.label}</a></>}</p>
    </div>
  );
}

export function StepGuides({ ids, guides }: { ids: string[]; guides: G[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = ids.map((id) => guides.find((g) => g.id === id)).filter(Boolean) as G[];
  if (!list.length) return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {list.map((g) => (
          <button key={g.id} className={`btn-ghost text-xs ${open === g.id ? "bg-violet-100" : ""}`} onClick={() => setOpen(open === g.id ? null : g.id)}>
            🎬 Xem hướng dẫn: {g.title}
          </button>
        ))}
      </div>
      {open && <VisualGuide g={list.find((g) => g.id === open)!} compact />}
    </div>
  );
}
