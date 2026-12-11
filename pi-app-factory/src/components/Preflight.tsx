"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiText } from "@/lib/client";

interface Item { key: string; label: string; ok: boolean; hint: string; fix?: string; required: string }
interface Listing {
  nameEn?: string; taglineEn?: string; descShortEn?: string; descLongEn?: string; category?: string;
  keywords?: string[]; logoSvg?: string; previews?: string[]; demoScript?: string; demoVideoDone?: boolean;
}
interface View {
  preflight: { groups: { id: string; title: string; items: Item[] }[]; score: number; done: number; total: number; deadline: string };
  listing: Listing;
  appName: string;
  testnetUrl: string;
  hasVersion: boolean;
  currentVersion: number;
}

function daysLeft(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

function download(name: string, href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}

async function svgToPng(svg: string, size = 512): Promise<string> {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(img, 0, 0, size, size);
  return c.toDataURL("image/png");
}

/** Thu nhỏ ảnh tải lên thành JPEG ≤ ~400KB. */
async function compress(file: File): Promise<string> {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  const scale = Math.min(1, 1080 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

/** Kiểm tra trước khi phát hành + bộ hồ sơ niêm yết (logo, mô tả EN, ảnh, kịch bản demo). */
export default function Preflight({
  projectId,
  onChange,
  onGoStep,
  onGoTab,
  stamp,
  manualSteps = [],
}: {
  projectId: string;
  onChange?: () => void;
  onGoStep?: (k: string) => void;
  onGoTab?: (t: string) => void;
  /** Đổi khi trạng thái dự án đổi → tải lại danh sách. */
  stamp?: string;
  /** Bước Portal người dùng tự đánh dấu được ngay (app nhập từ GitHub). */
  manualSteps?: string[];
}) {
  const [v, setV] = useState<View | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [form, setForm] = useState<Listing>({});
  const kit = useRef<HTMLDivElement>(null);

  const load = useCallback(
    () =>
      api<View>(`/api/projects/${projectId}/preflight`)
        .then((x) => {
          setV(x);
          setForm(x.listing);
        })
        .catch((e) => setErr(e.message)),
    [projectId],
  );
  useEffect(() => {
    load();
  }, [load, stamp]);

  const tick = async (step: string) => {
    setBusy("tick:" + step);
    setErr("");
    try {
      await api(`/api/projects/${projectId}/action`, { key: step, payload: { manual: true } });
      await load();
      onChange?.();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const post = async (label: string, body: Record<string, unknown>) => {
    setBusy(label);
    setErr("");
    try {
      const x = await api<View>(`/api/projects/${projectId}/preflight`, body);
      setV(x);
      setForm(x.listing);
      onChange?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };

  /** Chụp màn hình app ở kích thước điện thoại từ bản hiện tại (không cần AI). */
  const capture = async () => {
    if (!v?.hasVersion) return;
    setBusy("capture");
    setErr("");
    try {
      const html = await apiText(`/api/projects/${projectId}/preview?v=${v.currentVersion}`);
      const frame = document.createElement("iframe");
      frame.style.cssText = "position:fixed;left:-10000px;top:0;width:390px;height:844px;border:0";
      document.body.appendChild(frame);
      await new Promise<void>((res) => {
        frame.onload = () => res();
        frame.srcdoc = html;
      });
      await new Promise((r) => setTimeout(r, 1200));
      const { toJpeg } = await import("html-to-image");
      const doc = frame.contentDocument!;
      // Bỏ thanh «Chế độ xem trước» của runtime khỏi ảnh chụp
      doc.querySelectorAll("body > div").forEach((el) => {
        if (el.textContent?.startsWith("Chế độ xem trước")) el.remove();
      });
      const shots: string[] = [];
      const height = doc.documentElement.scrollHeight;
      // Tối đa 3 ảnh: đầu trang, giữa, cuối
      const offsets = [0, Math.max(0, Math.round(height / 2 - 422)), Math.max(0, height - 844)].filter((o, i, a) => a.indexOf(o) === i);
      for (const y of offsets) {
        frame.contentWindow!.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 300));
        const shot = await toJpeg(doc.body, {
          quality: 0.85,
          width: 390,
          height: 844,
          canvasWidth: 780,
          canvasHeight: 1688,
          backgroundColor: getComputedStyle(doc.body).backgroundColor || "#ffffff",
          style: { transform: `translateY(-${y}px)` },
        });
        shots.push(shot);
      }
      frame.remove();
      for (const s of shots) await api(`/api/projects/${projectId}/preflight`, { action: "save", patch: { addPreview: s } });
      await load();
    } catch (e) {
      setErr("Không chụp tự động được (" + (e instanceof Error ? e.message : String(e)) + "). Hãy tải ảnh chụp màn hình lên.");
    } finally {
      setBusy("");
    }
  };

  const fix = (f?: string) => {
    if (!f) return;
    if (f === "generate_listing") post("generate", { action: "generate" });
    else if (f === "capture") capture();
    else if (f === "demo" || f === "listing") kit.current?.scrollIntoView({ behavior: "smooth" });
    else if (f === "hackathon") window.location.assign(`/hackathon?project=${projectId}`);
    else if (f.startsWith("step:")) onGoStep?.(f.slice(5));
    else if (f.startsWith("tab:")) onGoTab?.(f.slice(4));
  };

  if (!v) return <p className="text-sm text-violet-900/60">{err || "Đang kiểm tra…"}</p>;
  const pf = v.preflight;
  const left = daysLeft(pf.deadline);
  const l = v.listing;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-violet-900/60">Mức sẵn sàng / Readiness</p>
            <p className="text-3xl font-bold">{pf.score}%</p>
          </div>
          <p className="text-sm text-violet-900/70">
            {pf.done}/{pf.total} mục đạt
            {left > 0 && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">🏆 Pi Next: còn {left} ngày (hạn 5/1/2027)</span>
            )}
          </p>
        </div>
        <div className="h-2 rounded-full bg-violet-100">
          <div className={`h-2 rounded-full transition-all ${pf.score === 100 ? "bg-emerald-500" : "bg-violet-600"}`} style={{ width: `${pf.score}%` }} />
        </div>
      </div>

      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      {pf.groups.map((g) => (
        <div key={g.id} className="space-y-2">
          <h3 className="font-semibold">{g.title}</h3>
          <ul className="space-y-1.5">
            {g.items.map((it) => (
              <li key={it.key} className="flex items-start gap-2 rounded-lg border border-violet-100 px-3 py-2 text-sm">
                {!it.ok && it.fix?.startsWith("step:") && manualSteps.includes(it.fix.slice(5)) ? (
                  <button
                    title="Đánh dấu đã làm xong / Mark as done"
                    aria-label={`Đánh dấu đã xong: ${it.label}`}
                    disabled={!!busy}
                    onClick={() => tick(it.fix!.slice(5))}
                    className="grid h-5 w-5 shrink-0 place-items-center rounded border-2 border-violet-500 bg-white text-xs hover:bg-violet-100 disabled:opacity-50"
                  >
                    {busy === "tick:" + it.fix.slice(5) ? "…" : ""}
                  </button>
                ) : (
                  <span>{it.ok ? "✅" : "⬜"}</span>
                )}
                <div className="min-w-0 flex-1">
                  <b className={it.ok ? "font-normal" : ""}>{it.label}</b>
                  {!it.ok && <p className="text-xs text-violet-900/60">{it.hint}</p>}
                </div>
                {!it.ok && it.fix && (
                  <button className="whitespace-nowrap rounded-lg bg-violet-700 px-2.5 py-1 text-xs text-white disabled:opacity-50" disabled={!!busy} onClick={() => fix(it.fix)}>
                    {it.fix === "generate_listing" ? "✨ AI làm giúp" : it.fix === "capture" ? "📸 Chụp tự động" : it.fix === "hackathon" ? "🏆 Bộ dự thi" : "Làm ngay →"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div ref={kit} className="space-y-4 rounded-2xl border border-violet-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">🧰 Bộ hồ sơ niêm yết / Listing kit</h3>
          <button className="btn" disabled={!!busy} onClick={() => post("generate", { action: "generate" })}>
            {busy === "generate" ? "AI đang soạn…" : "✨ AI soạn toàn bộ hồ sơ"}
          </button>
        </div>
        <p className="text-xs text-violet-900/60">Dùng cho danh mục hệ sinh thái Pi và bài nộp Pi Next (tên/mô tả tiếng Anh, logo, ảnh xem trước, video demo ≤ 3 phút, privacy policy).</p>

        <div className="grid gap-4 md:grid-cols-[140px_1fr]">
          <div className="space-y-2">
            {l.logoSvg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="Logo" className="h-32 w-32 rounded-2xl border border-violet-100" src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(l.logoSvg)} />
            ) : (
              <div className="grid h-32 w-32 place-items-center rounded-2xl border border-dashed border-violet-200 text-xs text-violet-900/50">Chưa có logo</div>
            )}
            {l.logoSvg && (
              <div className="flex gap-2 text-xs">
                <button className="text-violet-700 underline" onClick={async () => download("logo-512.png", await svgToPng(l.logoSvg!))}>PNG</button>
                <button className="text-violet-700 underline" onClick={() => download("logo.svg", "data:image/svg+xml;charset=utf-8," + encodeURIComponent(l.logoSvg!))}>SVG</button>
              </div>
            )}
          </div>
          <div className="space-y-2 text-sm">
            {(
              [
                ["nameEn", "Tên tiếng Anh / App name", 40],
                ["taglineEn", "Khẩu hiệu / Tagline", 90],
                ["descShortEn", "Mô tả ngắn / Short description", 160],
                ["category", "Danh mục / Category", 40],
              ] as const
            ).map(([k, label, max]) => (
              <label key={k} className="block">
                <span className="text-xs text-violet-900/60">{label}</span>
                <input className="input" maxLength={max} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <label className="block">
              <span className="text-xs text-violet-900/60">Mô tả dài / Long description</span>
              <textarea className="input min-h-28" maxLength={1500} value={form.descLongEn ?? ""} onChange={(e) => setForm({ ...form, descLongEn: e.target.value })} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button className="btn" disabled={!!busy} onClick={() => post("save", { action: "save", patch: form as Record<string, unknown> })}>Lưu</button>
              <button
                className="rounded-lg border border-violet-200 px-3 py-1.5"
                onClick={() =>
                  navigator.clipboard.writeText(
                    [form.nameEn, form.taglineEn, "", form.descShortEn, "", form.descLongEn, "", `Category: ${form.category ?? ""}`, `Keywords: ${(l.keywords ?? []).join(", ")}`, `Testnet: ${v.testnetUrl}`].join("\n"),
                  )
                }
              >
                📋 Chép tất cả
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b className="text-sm">📸 Ảnh xem trước ({l.previews?.length ?? 0}/5)</b>
            <div className="flex gap-2 text-sm">
              <button className="rounded-lg border border-violet-200 px-3 py-1.5 disabled:opacity-50" disabled={!!busy || !v.hasVersion} onClick={capture}>
                {busy === "capture" ? "Đang chụp…" : "Chụp tự động"}
              </button>
              <label className="cursor-pointer rounded-lg border border-violet-200 px-3 py-1.5">
                Tải ảnh lên
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) await post("upload", { action: "save", patch: { addPreview: await compress(f) } });
                  }}
                />
              </label>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(l.previews ?? []).map((src, i) => (
              <div key={i} className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`Preview ${i + 1}`} src={src} className="h-48 rounded-xl border border-violet-100" />
                <div className="absolute right-1 top-1 flex gap-1">
                  <button className="rounded bg-white/90 px-1.5 text-xs" onClick={() => download(`preview-${i + 1}.jpg`, src)}>⬇</button>
                  <button className="rounded bg-white/90 px-1.5 text-xs" onClick={() => post("remove", { action: "save", patch: { removePreview: i } })}>✕</button>
                </div>
              </div>
            ))}
            {!l.previews?.length && <p className="text-xs text-violet-900/50">Chưa có ảnh. Bấm «Chụp tự động» để chụp app ở khổ điện thoại.</p>}
          </div>
        </div>

        <div className="space-y-2">
          <b className="text-sm">🎬 Video demo ≤ 3 phút</b>
          {l.demoScript ? (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-violet-50 p-3 text-xs">{l.demoScript}</pre>
          ) : (
            <p className="text-xs text-violet-900/50">Bấm «✨ AI soạn toàn bộ hồ sơ» để có kịch bản quay theo từng mốc thời gian.</p>
          )}
          <p className="text-xs text-violet-900/60">Mẹo: dùng tính năng ghi màn hình của điện thoại, mở app trong Pi Browser và làm theo kịch bản.</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!l.demoVideoDone} onChange={(e) => post("demo", { action: "save", patch: { demoVideoDone: e.target.checked } })} />
            Tôi đã quay xong video demo (≤ 3 phút)
          </label>
        </div>
      </div>
    </div>
  );
}
