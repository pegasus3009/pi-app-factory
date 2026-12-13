"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { TEMPLATES, TEMPLATE_CATEGORIES, searchTemplates, type AppTemplate, type TemplateCategory } from "@/lib/templates";
import { STYLES, sampleHtml } from "@/lib/design";
import { featureById } from "@/lib/features";

function TemplateCard({ t, onOpen }: { t: AppTemplate; onOpen: () => void }) {
  const style = STYLES.find((s) => s.id === t.design.styleId);
  // Xem trước nhỏ: dựng sẵn từ hệ thiết kế, không tốn AI; tải lười để trang nhẹ
  const doc = useMemo(() => sampleHtml(t.design, t.name), [t]);
  return (
    <article className="card flex flex-col gap-3 p-3 transition hover:border-violet-300 hover:shadow-md">
      <button type="button" onClick={onOpen} className="relative block h-56 overflow-hidden rounded-xl border border-violet-100 text-left" aria-label={`Xem mẫu ${t.name}`}>
        <iframe title={`Xem trước ${t.name}`} srcDoc={doc} sandbox="" loading="lazy" tabIndex={-1} className="pointer-events-none block h-[374px] w-[166.7%] origin-top-left scale-[.6] bg-white" />
        {t.isNew && <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950">Mới</span>}
      </button>
      <div className="flex-1">
        <h3 className="font-bold">{t.icon} {t.name}</h3>
        <p className="text-sm text-violet-900/70">{t.desc}</p>
        <p className="mt-1 text-xs text-violet-900/50">🎨 {style?.name} · {TEMPLATE_CATEGORIES[t.category].name}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        {t.features.slice(0, 4).map((id) => {
          const f = featureById(id);
          return f ? <span key={id} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-900/80">{f.icon} {f.name}</span> : null;
        })}
        {t.features.length > 4 && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-900/60">+{t.features.length - 4}</span>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onOpen} className="flex-1 rounded-xl border border-violet-200 px-3 py-2 text-sm hover:bg-violet-50">Chi tiết</button>
        <Link href={`/dashboard?tpl=${t.id}`} className="btn flex-1 text-center text-sm">Dùng mẫu</Link>
      </div>
    </article>
  );
}

function Detail({ t, onClose }: { t: AppTemplate; onClose: () => void }) {
  const doc = useMemo(() => sampleHtml(t.design, t.name), [t]);
  const style = STYLES.find((s) => s.id === t.design.styleId);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-violet-950/40 p-3" role="dialog" aria-modal="true" aria-label={t.name} onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{t.icon} {t.name}</h2>
            <p className="text-sm text-violet-900/70">{t.desc}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-violet-900/60 hover:bg-violet-50" aria-label="Đóng">✕</button>
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_260px]">
          <div className="space-y-3 text-sm">
            <p className="rounded-xl bg-violet-50 p-3"><b>Ý tưởng mẫu:</b> {t.ideaExample}</p>
            <div>
              <b>Trang chính</b>
              <p className="text-violet-900/70">{t.pages.join(" → ")}</p>
            </div>
            <div>
              <b>Tính năng dựng sẵn</b>
              <ul className="mt-1 space-y-1">
                {t.features.map((id) => {
                  const f = featureById(id);
                  return f ? <li key={id}>{f.icon} <b>{f.name}</b> <span className="text-violet-900/60">— {f.desc}</span></li> : null;
                })}
              </ul>
            </div>
            <div>
              <b>Cách thu Pi</b>
              <p className="text-violet-900/70">{t.piModel}</p>
            </div>
            <div>
              <b>Quy tắc nội dung</b>
              <ul className="list-inside list-disc text-violet-900/70">{t.rules.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <p className="text-xs text-violet-900/50">Phong cách: {style?.name} — {style?.mood}</p>
            <Link href={`/dashboard?tpl=${t.id}`} className="btn inline-block">Dùng mẫu này →</Link>
          </div>
          <iframe title={`Xem trước ${t.name}`} srcDoc={doc} sandbox="" className="h-[460px] w-full rounded-2xl border-[6px] border-violet-950 bg-white" />
        </div>
      </div>
    </div>
  );
}

/** Thư viện mẫu web app: lọc theo ngành, tìm kiếm, xem trước tức thì, dùng mẫu để tạo dự án. */
export default function TemplatesPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<TemplateCategory | "">("");
  const [open, setOpen] = useState<AppTemplate | null>(null);
  const list = useMemo(() => searchTemplates(q, cat), [q, cat]);
  const cats = Object.entries(TEMPLATE_CATEGORIES) as [TemplateCategory, { icon: string; name: string }][];
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">🧩 Thư viện mẫu app</h1>
        <p className="text-violet-900/70">
          {TEMPLATES.length} mẫu theo ngành, mỗi mẫu có sẵn hệ thiết kế, bố cục, tính năng dựng sẵn và quy tắc tuân thủ Pi. Chọn một mẫu, sửa ý tưởng theo ý bạn, AI sẽ làm phần còn lại.
        </p>
      </header>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input className="input sm:max-w-xs" placeholder="Tìm mẫu: quán ăn, khoá học, sự kiện…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm mẫu" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo ngành">
          <button type="button" aria-pressed={!cat} onClick={() => setCat("")} className={`rounded-full border px-3 py-1 text-sm ${!cat ? "border-violet-700 bg-violet-700 text-white" : "border-violet-200 bg-white hover:bg-violet-50"}`}>
            Tất cả
          </button>
          {cats.map(([id, c]) => (
            <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(cat === id ? "" : id)} className={`rounded-full border px-3 py-1 text-sm ${cat === id ? "border-violet-700 bg-violet-700 text-white" : "border-violet-200 bg-white hover:bg-violet-50"}`}>
              {c.icon} {c.name}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <div className="card text-violet-900/60">Không tìm thấy mẫu phù hợp. Bạn vẫn có thể <Link className="text-violet-700 underline" href="/dashboard">tự nhập ý tưởng</Link>.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => <TemplateCard key={t.id} t={t} onOpen={() => setOpen(t)} />)}
        </div>
      )}
      {open && <Detail t={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
