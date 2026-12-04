"use client";
import { useState } from "react";

export interface Guide {
  title: string;
  estimatedTime?: string;
  steps: string[];
  copy?: Record<string, string>;
  inputs: { name: string; label: string; secret?: boolean; required?: boolean }[];
  warning?: string;
  confirm: string;
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="ml-2 rounded-md border border-violet-200 px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-50"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? "Đã chép" : "Chép"}
    </button>
  );
}

/** Thẻ hướng dẫn từng bước cho các thao tác người dùng phải tự làm. */
export default function GuideCardView({
  guide,
  onConfirm,
  busy,
  hideConfirm,
}: {
  guide: Guide;
  onConfirm?: (values: Record<string, string>) => void;
  busy?: boolean;
  hideConfirm?: boolean;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const copyValues = Object.values(guide.copy ?? {});
  const missing = guide.inputs.some((i) => i.required && !values[i.name]?.trim());
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <b>{guide.title}</b>
        {guide.estimatedTime && <span className="rounded-full bg-violet-50 px-2 text-xs text-violet-800">⏱ {guide.estimatedTime}</span>}
      </div>
      <ol className="space-y-2 text-sm">
        {guide.steps.map((s, i) => {
          const copyable = copyValues.find((v) => v && s.includes(v));
          return (
            <li key={i} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-violet-700 text-xs text-white">{i + 1}</span>
              <span className="pt-0.5">
                {s}
                {copyable && <CopyBtn text={copyable} />}
              </span>
            </li>
          );
        })}
      </ol>
      {guide.warning && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">⚠️ {guide.warning}</p>}
      {guide.inputs.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {guide.inputs.map((i) => (
            <div key={i.name}>
              <label className="label">
                {i.label} {i.required && "*"}
              </label>
              <input
                className="input font-mono"
                type={i.secret ? "password" : "text"}
                autoComplete="off"
                value={values[i.name] ?? ""}
                onChange={(e) => setValues({ ...values, [i.name]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
      {!hideConfirm && onConfirm && (
        <button className="btn" disabled={busy || missing} onClick={() => onConfirm(values)}>
          {busy ? "Đang xử lý…" : guide.confirm}
        </button>
      )}
    </div>
  );
}
