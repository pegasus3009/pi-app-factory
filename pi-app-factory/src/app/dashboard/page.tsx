"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useMe, refreshMe } from "@/components/useMe";
import PiLoginButton from "@/components/PiLoginButton";
import { TEMPLATES } from "@/lib/templates";

interface Row {
  id: string;
  name: string;
  slug: string;
  domainPi?: string;
  progress: number;
  current: { key: string; state: string; title: string } | null;
  deployments: Record<string, { hostSlug: string } | undefined>;
  updatedAt: string;
}

const STATE_LABEL: Record<string, string> = {
  todo: "Sẵn sàng",
  running: "AI đang làm…",
  waiting_user: "Chờ bạn",
  failed: "Lỗi",
  locked: "Khóa",
  done: "Xong",
};

export default function Dashboard() {
  const { me } = useMe();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [idea, setIdea] = useState("");
  const [domain, setDomain] = useState("");
  const [lang, setLang] = useState("vi");
  const [tpl, setTpl] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const load = () => api<{ projects: Row[] }>("/api/projects").then((r) => setRows(r.projects)).catch(() => undefined);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  if (me && !me.user) {
    return (
      <div className="card space-y-3">
        <p>Bạn chưa đăng nhập. / You are not signed in.</p>
        <PiLoginButton me={me} className="rounded-xl bg-violet-700 px-5 py-3 font-semibold text-white disabled:opacity-60" />
        <p className="text-sm">
          <Link className="text-violet-700 underline" href="/">
            Về trang chủ / Home
          </Link>
        </p>
      </div>
    );
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ id: string }>("/api/projects", { idea, domainPi: domain || undefined, language: lang, templateId: tpl || undefined });
      refreshMe();
      router.push(`/projects/${r.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={create} className="card h-fit space-y-4">
        <h2 className="text-lg font-bold">✨ Tạo Pi App mới</h2>
        <div>
          <label className="label">Bắt đầu từ mẫu (tuỳ chọn) / Start from a template</label>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.desc}
                onClick={() => {
                  if (tpl === t.id) return setTpl("");
                  setTpl(t.id);
                  if (!idea.trim() || TEMPLATES.some((x) => x.ideaExample === idea)) setIdea(t.ideaExample);
                }}
                className={`rounded-xl border p-2 text-left text-xs transition ${tpl === t.id ? "border-violet-700 bg-violet-50 ring-2 ring-violet-200" : "border-violet-100 hover:border-violet-300"}`}
              >
                <b className="block text-sm">{t.icon} {t.name}</b>
                <span className="text-violet-900/60">{t.desc}</span>
              </button>
            ))}
          </div>
          {tpl && (
            <p className="mt-2 rounded-lg bg-violet-50 px-2 py-1.5 text-xs text-violet-900/80">
              💡 {TEMPLATES.find((t) => t.id === tpl)?.piModel} <br />📏 {TEMPLATES.find((t) => t.id === tpl)?.rules.join(" · ")}
            </p>
          )}
        </div>
        <div>
          <label className="label">Ý tưởng của bạn</label>
          <textarea
            className="input min-h-28"
            placeholder="VD: Quán cà phê nhỏ ở Đà Lạt, bán cà phê hạt và nhận thanh toán Pi"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Domain .pi (không bắt buộc)</label>
          <input className="input" placeholder="caphe.pi" value={domain} onChange={(e) => setDomain(e.target.value)} />
        </div>
        <div>
          <label className="label">Ngôn ngữ app</label>
          <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
            <option value="vi+en">Việt + Anh</option>
          </select>
        </div>
        <button className="btn w-full" disabled={busy || (!idea.trim() && !domain.trim())}>
          {busy ? "Đang tạo…" : "Bắt đầu — AI phân tích ý tưởng"}
        </button>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <p className="text-xs text-violet-900/50">
          {me?.ai?.mode === "byok" ? `Đang dùng AI riêng (${me.ai.provider}).` : `Đang dùng AI hệ thống — trừ credit theo mức sử dụng.`}
        </p>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Dự án của bạn ({rows.length})</h2>
        {rows.length === 0 && <div className="card text-violet-900/60">Chưa có dự án nào. Hãy bắt đầu với một ý tưởng!</div>}
        {rows.map((p) => (
          <Link key={p.id} href={`/projects/${p.id}`} className="card block transition hover:border-violet-300">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{p.name}</div>
                <div className="text-xs text-violet-900/50">
                  {p.domainPi ?? p.slug} · {p.deployments.mainnet ? "🟢 Mainnet" : p.deployments.testnet ? "🟡 Testnet" : "⚪ Chưa triển khai"}
                </div>
              </div>
              {p.current && (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    p.current.state === "waiting_user" || p.current.state === "todo"
                      ? "bg-amber-100 text-amber-900"
                      : p.current.state === "failed"
                        ? "bg-red-100 text-red-800"
                        : "bg-violet-100 text-violet-800"
                  }`}
                >
                  {p.current.title} · {STATE_LABEL[p.current.state]}
                </span>
              )}
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100">
              <div className="h-full bg-violet-600" style={{ width: `${p.progress}%` }} />
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
