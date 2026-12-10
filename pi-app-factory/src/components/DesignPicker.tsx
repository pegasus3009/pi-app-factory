"use client";
import { useMemo } from "react";
import { HOME, NAV, ONBOARDING, PAY, STYLES, sampleHtml, type DesignPattern, type DesignSelection } from "@/lib/design";

function Chips({ label, list, value, onPick }: { label: string; list: DesignPattern[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-violet-900/70">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            title={p.desc}
            onClick={() => onPick(p.id)}
            className={`rounded-full border px-3 py-1 text-xs transition ${value === p.id ? "border-violet-700 bg-violet-700 text-white" : "border-violet-200 bg-white hover:bg-violet-50"}`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Kho hệ thiết kế: chọn phong cách + bố cục, xem trước màn mẫu tức thì (không tốn credit). */
export default function DesignPicker({ value, onChange, appName }: { value: DesignSelection; onChange: (v: DesignSelection) => void; appName?: string }) {
  const doc = useMemo(() => sampleHtml(value, appName), [value, appName]);
  const set = (k: keyof DesignSelection) => (id: string) => onChange({ ...value, [k]: id });
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_260px]">
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-xs font-semibold text-violet-900/70">Phong cách / Style</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {STYLES.map((s) => {
              const k = s.tokens;
              const on = value.styleId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => set("styleId")(s.id)}
                  className={`rounded-xl border p-2 text-left transition ${on ? "border-violet-700 ring-2 ring-violet-300" : "border-violet-100 hover:border-violet-300"}`}
                >
                  <div className="mb-1.5 flex h-10 items-end gap-1 rounded-lg p-1.5" style={{ background: k.bg, border: `1px solid ${k.border}` }}>
                    <span className="h-full flex-1 rounded" style={{ background: k.surface, borderRadius: Math.min(k.radius, 10), boxShadow: k.shadow }} />
                    <span className="h-4 w-8 rounded" style={{ background: k.primary, borderRadius: Math.min(k.radius, 10) }} />
                    <span className="h-4 w-4 rounded-full" style={{ background: k.accent }} />
                  </div>
                  <b className="block text-xs">{s.name}</b>
                  <span className="block text-[11px] leading-tight text-violet-900/60">{s.mood}</span>
                </button>
              );
            })}
          </div>
        </div>
        <Chips label="Trang chủ / Home" list={HOME} value={value.home} onPick={set("home")} />
        <Chips label="Giới thiệu / Onboarding" list={ONBOARDING} value={value.onboarding} onPick={set("onboarding")} />
        <Chips label="Điều hướng / Navigation" list={NAV} value={value.nav} onPick={set("nav")} />
        <Chips label="Thanh toán Pi / Payment" list={PAY} value={value.pay} onPick={set("pay")} />
      </div>
      <div className="space-y-1">
        <p className="text-xs font-semibold text-violet-900/70">Xem trước màn mẫu / Sample</p>
        <iframe title="Mẫu thiết kế" srcDoc={doc} sandbox="" className="h-[460px] w-full rounded-2xl border-[6px] border-violet-950 bg-white" />
        <p className="text-[11px] text-violet-900/50">Màn mẫu minh hoạ phong cách; app thật do AI viết theo đúng hệ thiết kế này.</p>
      </div>
    </div>
  );
}
