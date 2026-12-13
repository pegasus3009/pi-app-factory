"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/client";
import { refreshMe } from "@/components/useMe";
import GuideCardView, { type Guide } from "@/components/GuideCard";
import PreviewPane from "@/components/PreviewPane";
import PublishPanel from "@/components/PublishPanel";
import DesignPicker from "@/components/DesignPicker";
import { designSpec, suggestDesign, type DesignSelection } from "@/lib/design";
import { templateById } from "@/lib/templates";
import { StepGuides } from "@/components/VisualGuide";
import { GUIDES, GUIDE_FOR_STEP } from "@/lib/visual-guides";
import { useMe } from "@/components/useMe";
import { useUiMode } from "@/components/useUiMode";
import { PHASES, SIMPLE, setUiMode } from "@/lib/simple";
import Preflight from "@/components/Preflight";
import AgentKit from "@/components/AgentKit";

type State = "locked" | "todo" | "running" | "waiting_user" | "done" | "failed";
interface StepRun { key: string; state: State; error?: string; evidence?: Record<string, unknown> }
interface StepDef { key: string; stage: string; title: string; kind: "AI" | "USER" | "VERIFY"; description: string; optional?: boolean }
interface Brief {
  appName: string; tagline: string; goal: string; audience: string; features: string[]; piUsage: string; style: string;
  suggestedSkills: string[]; policy: { allowed: boolean; reasons: string[]; alternatives?: { title: string; direction: string; why: string }[] };
  domainProfile?: { keywords: string[]; industry: string; concepts: { name: string; description: string }[] };
}
interface Blueprint {
  appType: string; skills: string[]; pages: { id: string; title: string; purpose: string }[];
  products?: { id: string; name: string; description: string; pricePi: number }[]; paymentFlows: string[];
  colors: Record<string, string>; estimatedCredits: number; styleNotes?: string; design?: DesignSelection;
}
interface Project {
  id: string; name: string; slug: string; idea: string; domainPi?: string; direction?: string; templateId?: string; chatBusy?: boolean; brief?: Brief;
  integrations?: Record<string, { url?: string; repo?: string; version?: number; hosts?: string[]; at: string }>; blueprint?: Blueprint;
  versions: { version: number; changelog: string; createdAt: string; size: number }[]; currentVersion: number;
  steps: StepRun[]; deployments: Record<string, { hostSlug: string; version: number } | undefined>;
  chat: { role: string; text: string; at: string }[];
  external?: { repo: string; branch: string; framework: string; score: number; auditAt: string; appUrl?: string };
}
interface Data {
  project: Project; pipeline: StepDef[]; guides: Record<string, Guide | null>; urls: { testnet: string; mainnet: string };
  checklist: { items: { key: string; label: string; auto: boolean }[]; auto: Record<string, boolean>; saved: Record<string, boolean> };
  payments: { id: string; network: string; amount: number; memo: string; status: string; txid?: string; createdAt: string }[];
}

const ICON: Record<State, string> = { locked: "🔒", todo: "⚪", running: "⏳", waiting_user: "👉", done: "✅", failed: "❌" };
const KIND: Record<string, string> = { AI: "🤖 AI", USER: "👤 Bạn", VERIFY: "✔️ Kiểm tra" };

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Data | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [tab, setTab] = useState<"preview" | "chat" | "brief" | "versions" | "payments" | "publish" | "preflight">("preview");
  const { me } = useMe();
  const mode = useUiMode();
  const simple = mode === "simple";
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Lỗi mạng thoáng qua khi poll (vd. «Failed to fetch») không hiện ra nếu đã có dữ liệu
  const load = useCallback(
    () =>
      api<Data>(`/api/projects/${id}`)
        .then((x) => setD(x))
        .catch((e) => setD((cur) => (cur ? cur : (setErr(e.message), cur)))),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);
  const running = d?.project.steps.some((s) => s.state === "running") || d?.project.chatBusy || busy;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      load();
      refreshMe();
    }, 3000);
    return () => clearInterval(t);
  }, [running, load]);

  if (!d) return <div className="card">{err || "Đang tải…"}</div>;
  const p = d.project;
  const cur = p.steps.find((s) => s.state !== "done");
  const activeKey = sel ?? cur?.key ?? "launch";
  const def = d.pipeline.find((s) => s.key === activeKey)!;
  const run = p.steps.find((s) => s.key === activeKey)!;

  const act = async (key: string, payload?: Record<string, unknown>) => {
    setBusy(true);
    setErr("");
    try {
      await api(`/api/projects/${id}/action`, { key, payload });
      setSel(null);
      await load();
      refreshMe();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      await load();
    } finally {
      setBusy(false);
    }
  };

  const askEdit = async (instruction: string) => {
    setErr("");
    try {
      await api(`/api/projects/${id}/chat`, { instruction });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    await load();
    refreshMe();
  };

  const modeToggle = (
    <div className="flex overflow-hidden rounded-lg border border-violet-200 text-xs">
      <button onClick={() => setUiMode("simple")} className={`px-2.5 py-1 ${simple ? "bg-violet-700 text-white" : ""}`}>🙂 Đơn giản</button>
      <button onClick={() => setUiMode("pro")} className={`px-2.5 py-1 ${!simple ? "bg-violet-700 text-white" : ""}`}>🛠 Chuyên gia</button>
    </div>
  );
  const doneCount = p.steps.filter((s) => s.state === "done").length;
  const pct = Math.round((doneCount / p.steps.length) * 100);
  const sx = SIMPLE[activeKey];

  const stepSection = simple ? (
    <section className="card space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">{sx?.title ?? def.title}</h2>
        {sx && run.state !== "done" && <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm"><b>Việc cần làm:</b> {sx.todo}</p>}
        {sx && (
          <details className="text-sm text-violet-900/70">
            <summary className="cursor-pointer text-violet-700">❓ Tại sao có bước này?</summary>
            <p className="mt-1">{sx.why}</p>
          </details>
        )}
      </div>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {run.state === "failed" && run.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{run.error}</p>}
      {run.state === "running" && <p className="animate-pulse text-violet-700">⏳ Đang làm việc, bạn chờ một chút nhé…</p>}
      <StepPanel key={`${activeKey}:${run.state}`} d={d} stepKey={activeKey} run={run} act={act} busy={busy} simple />
    </section>
  ) : (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs">{KIND[def.kind]}</span>
        <h2 className="text-lg font-bold">{def.title}</h2>
        <span className="text-sm text-violet-900/50">— {def.description}</span>
      </div>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {run.state === "failed" && run.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{run.error}</p>}
      {run.state === "running" && <p className="animate-pulse text-violet-700">⏳ AI đang làm việc… (có thể mất 1–3 phút với bước sinh app)</p>}
      <StepPanel key={`${activeKey}:${run.state}`} d={d} stepKey={activeKey} run={run} act={act} busy={busy} />
    </section>
  );

  return (
    <div className={simple ? "mx-auto max-w-4xl space-y-6" : "grid gap-6 lg:grid-cols-[300px_1fr]"}>
      {simple ? (
        <section className="card space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold">{p.brief?.appName ?? p.name}</h1>
              <p className="text-xs text-violet-900/50">{p.domainPi ?? p.slug}</p>
            </div>
            {modeToggle}
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-violet-900/60">
              <span>Tiến độ / Progress</span>
              <span>{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-violet-100">
              <div className="h-2 rounded-full bg-violet-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <ol className="grid grid-cols-3 gap-2">
            {PHASES.map((ph, i) => {
              const runs = ph.steps.map((k) => p.steps.find((x) => x.key === k)).filter(Boolean) as StepRun[];
              const done = runs.every((r) => r.state === "done");
              const active = (ph.steps as readonly string[]).includes(activeKey);
              const started = runs.some((r) => r.state !== "locked");
              return (
                <li key={ph.id}>
                  <button
                    disabled={!started}
                    onClick={() => {
                      const first = runs.find((r) => r.state !== "done" && r.state !== "locked") ?? runs.filter((r) => r.state !== "locked").at(-1);
                      if (first) setSel(first.key);
                    }}
                    className={`w-full rounded-xl border p-2 text-left transition disabled:opacity-40 ${active ? "border-violet-600 bg-violet-50" : "border-violet-100"}`}
                  >
                    <span className="text-xs text-violet-900/50">Bước {i + 1}</span>
                    <b className="block text-sm">{done ? "✅" : ph.icon} {ph.title}</b>
                  </button>
                </li>
              );
            })}
          </ol>
          {(() => {
            const ph = PHASES.find((x) => (x.steps as readonly string[]).includes(activeKey));
            if (!ph) return null;
            return (
              <div className="flex flex-wrap gap-1.5 text-xs">
                {ph.steps.map((k) => {
                  const r = p.steps.find((x) => x.key === k);
                  if (!r) return null;
                  return (
                    <button
                      key={k}
                      disabled={r.state === "locked"}
                      onClick={() => setSel(k)}
                      className={`rounded-full border px-2.5 py-1 disabled:opacity-40 ${k === activeKey ? "border-violet-700 bg-violet-700 text-white" : "border-violet-200"}`}
                    >
                      {ICON[r.state]} {SIMPLE[k]?.title ?? k}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </section>
      ) : (
        <aside className="card h-fit space-y-1 lg:sticky lg:top-20">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h1 className="truncate text-lg font-bold">{p.name}</h1>
            {modeToggle}
          </div>
          <p className="mb-3 text-xs text-violet-900/50">{p.domainPi ?? p.slug}</p>
          {d.pipeline.map((s, i) => {
            const r = p.steps.find((x) => x.key === s.key)!;
            const header = i === 0 || d.pipeline[i - 1].stage !== s.stage ? s.stage : null;
            return (
              <div key={s.key}>
                {header && <div className="mt-3 mb-1 text-xs font-semibold text-violet-900/50">{header}</div>}
                <button
                  disabled={r.state === "locked"}
                  onClick={() => setSel(s.key)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm disabled:opacity-40 ${activeKey === s.key ? "bg-violet-100" : "hover:bg-violet-50"}`}
                >
                  <span>{ICON[r.state]}</span>
                  <span className="flex-1">{s.title}</span>
                  <span className="text-[10px] text-violet-900/40">{s.kind}</span>
                </button>
              </div>
            );
          })}
        </aside>
      )}

      <div className="min-w-0 space-y-6">
        {stepSection}

        <section className="card">
          <div className="mb-4 flex flex-wrap gap-1 text-sm">
            {(
              [
                ["preview", "Xem trước"],
                ...(p.external ? [] : ([["chat", simple ? "Chỉnh sửa" : "Chỉnh sửa bằng chat"]] as const)),
                ["preflight", "✅ Kiểm tra phát hành"],
                ...(simple ? [] : ([["brief", "Brief & Blueprint"]] as const)),
                ["versions", `Phiên bản (${p.versions.length})`],
                ["payments", "Giao dịch"],
                ...(me?.isAdmin && !p.external ? ([["publish", "🔌 Xuất bản & Git"]] as const) : []),
              ] as const
            ).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 ${tab === k ? "bg-violet-700 text-white" : "hover:bg-violet-50"}`}>
                {l}
              </button>
            ))}
            {p.versions.length > 0 && !simple && (
              <a className="ml-auto rounded-lg px-3 py-1.5 text-violet-700 hover:bg-violet-50" href={`/api/projects/${id}/export`}>
                ⬇ Xuất mã nguồn
              </a>
            )}
          </div>
          {tab === "preview" && p.external && <ExternalPreview ext={p.external} />}
          {tab === "preview" && !p.external && (
            <div className="space-y-2">
              <PreviewPane
                projectId={id}
                version={p.currentVersion}
                hasVersions={p.versions.length > 0}
                aiRunning={p.steps.some((s) => s.key === "build" && s.state === "running")}
                chatBusy={!!p.chatBusy}
                onAsk={askEdit}
              />
              {p.versions.length > 0 && <Restyle appName={p.brief?.appName ?? p.name} initial={p.blueprint?.design} busy={!!p.chatBusy || running} onApply={askEdit} />}
              <div className="flex justify-center gap-3 text-xs">
                {p.deployments.testnet && <a className="text-violet-700 underline" href={d.urls.testnet} target="_blank">Mở bản Testnet</a>}
                {p.deployments.mainnet && <a className="text-violet-700 underline" href={d.urls.mainnet} target="_blank">Mở bản Mainnet</a>}
              </div>
            </div>
          )}
          {tab === "publish" && me?.isAdmin && (
            <PublishPanel projectId={id} integrations={p.integrations} hasDeployment={!!p.deployments.testnet} onDone={load} />
          )}
          {tab === "preflight" && (
            <Preflight
              projectId={id}
              onChange={load}
              stamp={p.steps.map((s) => s.state).join(",")}
              manualSteps={p.external ? p.steps.filter((s) => EXTERNAL_STEPS.includes(s.key) && (s.state === "todo" || s.state === "waiting_user")).map((s) => s.key) : []}
              onGoStep={(k) => {
                setSel(k);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onGoTab={(t) => setTab(t as typeof tab)}
            />
          )}
          {tab === "chat" && <Chat d={d} id={id} reload={load} setBusy={setBusy} />}
          {tab === "brief" && <BriefView p={p} />}
          {tab === "versions" && <Versions d={d} id={id} reload={load} />}
          {tab === "payments" && (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-violet-900/50">
                <tr><th>Mạng</th><th>Số π</th><th>Nội dung</th><th>Trạng thái</th><th>txid</th></tr>
              </thead>
              <tbody>
                {d.payments.map((x) => (
                  <tr key={x.id} className="border-t border-violet-50">
                    <td>{x.network}</td><td>{x.amount}</td><td>{x.memo}</td><td>{x.status}</td>
                    <td className="max-w-40 truncate font-mono text-xs">{x.txid}</td>
                  </tr>
                ))}
                {!d.payments.length && <tr><td colSpan={5} className="py-3 text-violet-900/50">Chưa có giao dịch.</td></tr>}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

function StepPanel({ d, stepKey, run, act, busy, simple = false }: { d: Data; stepKey: string; run: StepRun; act: (k: string, p?: Record<string, unknown>) => void; busy: boolean; simple?: boolean }) {
  const p = d.project;
  const [brief, setBrief] = useState<Brief | undefined>(p.brief);
  const [manual, setManual] = useState<Record<string, boolean>>(d.checklist.saved || {});
  const [direction, setDirection] = useState(p.direction ?? "");
  const [styleNotes, setStyleNotes] = useState(p.blueprint?.styleNotes ?? "");
  const [design, setDesign] = useState<DesignSelection>(
    () =>
      p.blueprint?.design ??
      templateById(p.templateId)?.design ??
      suggestDesign([p.idea, p.direction, p.brief?.appName, p.brief?.style, p.blueprint?.appType].filter(Boolean).join(" ")),
  );
  const rerun = (step: string, label = "Chạy lại") => (
    <button className="btn-ghost" disabled={busy || run.state === "running"} onClick={() => act("rerun", { step })}>
      🔁 {label}
    </button>
  );
  if (run.state === "locked") return <p className="text-violet-900/60">Hoàn tất các bước trước để mở khóa bước này.</p>;

  if (p.external && EXTERNAL_STEPS.includes(stepKey)) {
    if (run.state === "done") return <p className="text-sm">✅ Đã đánh dấu hoàn tất.</p>;
    return <ExternalStep stepKey={stepKey} ext={p.external} busy={busy} onDone={(appUrl) => act(stepKey, { manual: true, appUrl })} />;
  }
  switch (stepKey) {
    case "analyze": {
      if (run.state === "running") return null;
      const blocked = run.state === "failed" && p.brief?.policy && !p.brief.policy.allowed;
      const alts = blocked ? p.brief?.policy.alternatives ?? [] : [];
      const redirectBox = (
        <div className="space-y-3">
          {alts.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">💡 Hướng đi an toàn AI gợi ý — chọn một / Pick a compliant direction:</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {alts.map((a) => (
                  <button
                    key={a.title}
                    type="button"
                    onClick={() => setDirection(a.direction)}
                    className={`rounded-xl border p-3 text-left text-sm transition ${direction === a.direction ? "border-violet-600 bg-violet-50 ring-2 ring-violet-300" : "border-violet-200 hover:bg-violet-50"}`}
                  >
                    <b>{a.title}</b>
                    <span className="mt-1 block">{a.direction}</span>
                    {a.why && <span className="mt-1 block text-xs text-emerald-700">✔ {a.why}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="block text-sm font-semibold">
            ✍️ Định hướng nội dung của bạn / Your content direction
            <textarea
              className="input mt-1 min-h-28 font-normal"
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              placeholder="Ví dụ: Website giáo dục về xác suất và thống kê cho học sinh, có quiz và bài học; người dùng trả Pi để mở khóa khóa học nâng cao."
            />
          </label>
          <p className="text-xs text-violet-900/60">Mô tả app làm gì, cho ai và dùng Pi thế nào. Tránh cá cược, quay thưởng, đầu tư/làm giàu, mua bán Pi. / Describe what the app does, for whom, and how it uses Pi.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={busy || direction.trim().length < 10} onClick={() => act("redirect", { direction })}>
              🔁 Phân tích lại theo định hướng này
            </button>
            {!blocked && rerun("analyze", run.state === "done" ? "Phân tích lại (giữ nguyên)" : "Chạy phân tích")}
            {blocked && alts.length === 0 && rerun("analyze", "Chạy lại để AI gợi ý hướng đi")}
          </div>
        </div>
      );
      if (blocked) return redirectBox;
      if (run.state === "done")
        return (
          <div className="space-y-3">
            <p>✅ Đã phân tích.{p.direction ? " Theo định hướng: " : ""}{p.direction && <i>{p.direction}</i>}</p>
            <details>
              <summary className="cursor-pointer text-sm text-violet-700">Đổi định hướng nội dung / Change direction</summary>
              <div className="mt-2">{redirectBox}</div>
            </details>
          </div>
        );
      return (
        <div className="space-y-3">
          {rerun("analyze", "Chạy phân tích")}
          <details>
            <summary className="cursor-pointer text-sm text-violet-700">Thêm định hướng nội dung (tuỳ chọn) / Optional direction</summary>
            <div className="mt-2">{redirectBox}</div>
          </details>
        </div>
      );
    }
    case "blueprint":
      return run.state === "running" ? null : rerun("blueprint", run.state === "done" ? "Lập lại Blueprint" : "Lập Blueprint");
    case "build":
      return run.state === "running" ? (
        <p className="text-sm">🎨 Xem AI vẽ giao diện trực tiếp ở khung <b>Xem trước</b> bên dưới. Khi xong, bật <b>✏️ Chạm để sửa</b> để chọn phần muốn chỉnh.</p>
      ) : (
        rerun("build", run.state === "done" ? "Sinh lại app" : "Sinh app")
      );
    case "brief_review":
      if (!brief) return null;
      return (
        <div className="space-y-3">
          {brief.domainProfile && (
            <div className="rounded-xl bg-violet-50 p-3 text-sm">
              <b>Phân tích domain:</b> ngành {brief.domainProfile.industry}; từ khóa {brief.domainProfile.keywords?.join(", ")}
              <ul className="mt-1 list-disc pl-5">
                {brief.domainProfile.concepts?.map((c) => <li key={c.name}><b>{c.name}</b>: {c.description}</li>)}
              </ul>
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Tên app" value={brief.appName} onChange={(v) => setBrief({ ...brief, appName: v })} />
            <Field label="Khẩu hiệu" value={brief.tagline} onChange={(v) => setBrief({ ...brief, tagline: v })} />
            <Field label="Mục tiêu" value={brief.goal} onChange={(v) => setBrief({ ...brief, goal: v })} />
            <Field label="Đối tượng" value={brief.audience} onChange={(v) => setBrief({ ...brief, audience: v })} />
            <Field label="Cách dùng Pi" value={brief.piUsage} onChange={(v) => setBrief({ ...brief, piUsage: v })} />
            <Field label="Phong cách" value={brief.style} onChange={(v) => setBrief({ ...brief, style: v })} />
          </div>
          <div>
            <label className="label">Tính năng (mỗi dòng một tính năng)</label>
            <textarea className="input min-h-28" value={brief.features.join("\n")} onChange={(e) => setBrief({ ...brief, features: e.target.value.split("\n") })} />
          </div>
          <p className="text-sm">Loại app (Skill): <b>{brief.suggestedSkills.join(", ")}</b></p>
          <div className="flex gap-2">
            <button className="btn" disabled={busy} onClick={() => act("brief_review", { brief: { ...brief, features: brief.features.filter((f) => f.trim()) } })}>
              Duyệt & lập Blueprint →
            </button>
            {rerun("analyze", "Phân tích lại")}
          </div>
        </div>
      );
    case "blueprint_review": {
      const bp = p.blueprint;
      if (!bp) return null;
      return (
        <div className="space-y-3 text-sm">
          <p>Skill: {bp.skills.map((s) => <span key={s} className="mr-1 rounded bg-violet-100 px-1.5 py-0.5 text-xs">{s}</span>)}</p>
          <div>
            <b>Trang:</b>
            <ul className="list-disc pl-5">{bp.pages.map((x) => <li key={x.id}>{x.title} — {x.purpose}</li>)}</ul>
          </div>
          {!!bp.products?.length && (
            <div>
              <b>Sản phẩm / gói:</b>
              <ul className="list-disc pl-5">{bp.products.map((x) => <li key={x.id}>{x.name} — {x.pricePi} π</li>)}</ul>
            </div>
          )}
          <div className="flex items-center gap-2">
            <b>Màu:</b>
            {Object.entries(bp.colors).map(([k, v]) => <span key={k} title={k} className="h-6 w-6 rounded border" style={{ background: v }} />)}
          </div>
          <div className="space-y-2 rounded-xl border border-violet-100 p-3">
            <p className="font-semibold">🎨 Chọn hệ thiết kế / Design reference <span className="text-xs font-normal text-violet-900/60">— đã gợi ý theo ý tưởng, bấm để đổi</span></p>
            <DesignPicker value={design} onChange={setDesign} appName={p.brief?.appName ?? p.name} />
          </div>
          <label className="block font-semibold">
            ✍️ Ghi chú thêm (tuỳ chọn) / Extra notes
            <textarea
              className="input mt-1 min-h-24 font-normal"
              value={styleNotes}
              onChange={(e) => setStyleNotes(e.target.value)}
              placeholder="VD: Phong cách hiện đại, nền sáng, màu chủ đạo xanh ngọc; trang chủ có banner lớn, 3 thẻ tính năng, nút «Bắt đầu» nổi bật; dùng nhiều emoji minh hoạ."
            />
          </label>
          <p>Bước sinh app (AI hệ thống) cần giữ chỗ tối đa ~<b>{bp.estimatedCredits}</b> credit; chỉ trừ theo mức dùng thật, phần dư trả lại ngay.</p>
          <div className="flex gap-2">
            <button className="btn" disabled={busy} onClick={() => act("blueprint_review", { styleNotes, design })}>Duyệt & sinh app →</button>
            {rerun("blueprint", "Lập lại")}
          </div>
        </div>
      );
    }
    case "qa": {
      const ev = run.evidence as { checks?: { key: string; label: string; ok: boolean }[] } | undefined;
      return (
        <div className="space-y-3 text-sm">
          <ul>{ev?.checks?.map((c) => <li key={c.key}>{c.ok ? "✅" : "❌"} {c.label}</li>)}</ul>
          {run.state !== "done" && (
            <div className="flex gap-2">
              <button className="btn" disabled={busy} onClick={() => act("qa")}>Kiểm tra lại</button>
              {rerun("build", "Sinh lại app")}
            </div>
          )}
          {run.state !== "done" && <p className="text-violet-900/60">Mẹo: mở tab “Chỉnh sửa bằng chat” và yêu cầu AI sửa các mục ❌.</p>}
        </div>
      );
    }
    case "preview_review":
      return (
        <div className="space-y-2 text-sm">
          <p>Xem bản preview bên dưới (đăng nhập & thanh toán được giả lập). Muốn sửa gì, bật <b>✏️ Chạm để sửa</b> trong khung Xem trước rồi chạm vào phần cần chỉnh, hoặc dùng tab “Chỉnh sửa bằng chat”.</p>
          {run.state !== "done" && <button className="btn" disabled={busy} onClick={() => act("preview_review")}>Tôi hài lòng — sang bước Testnet →</button>}
        </div>
      );
    case "mainnet_checklist":
      return (
        <div className="space-y-3 text-sm">
          {d.guides.mainnet_checklist && <GuideCardView guide={d.guides.mainnet_checklist} hideConfirm />}
          <ul className="space-y-1.5">
            {d.checklist.items.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                {c.auto ? (
                  <span>{d.checklist.auto[c.key] ? "✅" : "❌"}</span>
                ) : (
                  <input type="checkbox" className="mt-1" checked={!!manual[c.key]} onChange={(e) => setManual({ ...manual, [c.key]: e.target.checked })} />
                )}
                <span>{c.label} {c.auto && <span className="text-xs text-violet-900/40">(tự động)</span>}</span>
              </li>
            ))}
          </ul>
          {run.state !== "done" && <button className="btn" disabled={busy} onClick={() => act("mainnet_checklist", { checklist: manual })}>Kiểm tra checklist</button>}
        </div>
      );
    case "testnet_payment":
    case "mainnet_smoke": {
      if (run.state === "done")
        return <p className="text-sm">✅ Đã có giao dịch {stepKey === "testnet_payment" ? "Test-π" : "Pi thật"} hoàn tất — luồng thanh toán chạy tốt.</p>;
      const base = stepKey === "testnet_payment" ? d.urls.testnet : d.urls.mainnet;
      const testUrl = `${base.replace(/\/$/, "")}/pi-test`;
      const g = d.guides[stepKey];
      return (
        <div className="space-y-3 text-sm">
          <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3">
            <p className="font-semibold">⚡ Thử thanh toán một chạm / One-tap payment test</p>
            <p>
              Mở trang dưới đây <b>trong Pi Browser</b> và bấm «Bắt đầu thử». Trang sẽ đăng nhập, tạo giao dịch 0.01 π, duyệt và xác nhận — rồi tự đánh dấu bước này.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a className="btn" href={testUrl} target="_blank" rel="noreferrer">📱 Mở trang thử thanh toán</a>
              <button className="rounded-lg border border-violet-200 bg-white px-3 py-1.5" onClick={() => navigator.clipboard.writeText(testUrl)}>📋 Chép link</button>
            </div>
            <code className="block break-all text-xs text-violet-900/60">{testUrl}</code>
          </div>
          <StepGuides ids={GUIDE_FOR_STEP[stepKey] ?? []} guides={GUIDES} />
          {simple ? (
            <button className="rounded-lg border border-violet-200 px-3 py-1.5" disabled={busy} onClick={() => act(stepKey)}>🔄 Tôi đã thử xong — kiểm tra lại</button>
          ) : (
            g && <GuideCardView guide={g} busy={busy} onConfirm={(values) => act(stepKey, values)} />
          )}
        </div>
      );
    }
    case "launch":
      return (
        <div className="space-y-2 text-sm">
          <p>🎉 App của bạn đang chạy. Tiếp tục cải tiến qua chat; mỗi thay đổi tự cập nhật bản Testnet, và bạn chủ động phát hành lên Mainnet ở tab “Phiên bản”.</p>
          <p>Mainnet: <a className="text-violet-700 underline" href={d.urls.mainnet} target="_blank">{d.urls.mainnet}</a></p>
          {run.state !== "done" && <button className="btn" disabled={busy} onClick={() => act("launch")}>Đánh dấu đã phát hành</button>}
        </div>
      );
    default: {
      const g = d.guides[stepKey];
      if (!g) return null;
      if (run.state === "done") return <p className="text-sm">✅ Đã hoàn tất bước này.</p>;
      const reg = stepKey === "testnet_register" || stepKey === "mainnet_register";
      return (
        <div className="space-y-3">
          <StepGuides ids={GUIDE_FOR_STEP[stepKey] ?? []} guides={GUIDES} />
          <GuideCardView guide={g} busy={busy} onConfirm={(values) => act(stepKey, values)} />
          {reg && (
            <AgentKit
              appName={p.brief?.appName ?? p.name}
              tagline={p.brief?.tagline ?? ""}
              network={stepKey === "testnet_register" ? "testnet" : "mainnet"}
              appUrl={stepKey === "testnet_register" ? d.urls.testnet : d.urls.mainnet}
            />
          )}
        </div>
      );
    }
  }
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Chat({ d, id, reload, setBusy }: { d: Data; id: string; reload: () => Promise<unknown>; setBusy: (b: boolean) => void }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  if (!d.project.versions.length) return <p className="text-violet-900/60">Chỉnh sửa bằng chat sẽ mở sau khi app được sinh.</p>;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setBusy(true);
    setErr("");
    try {
      await api(`/api/projects/${id}/chat`, { instruction: text });
      setText("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
      setBusy(false);
      await reload();
      refreshMe();
    }
  };
  return (
    <div className="space-y-3">
      <div className="max-h-80 space-y-2 overflow-y-auto">
        {d.project.chat.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "ml-auto bg-violet-700 text-white" : "bg-violet-50"}`}>{m.text}</div>
        ))}
        {d.project.chatBusy && <div className="max-w-[85%] animate-pulse rounded-xl bg-violet-50 px-3 py-2 text-sm">⏳ AI đang sửa… xem trực tiếp ở tab «Xem trước».</div>}
        {!d.project.chat.length && <p className="text-sm text-violet-900/50">VD: “Đổi màu chủ đạo sang xanh lá”, “Thêm trang đặt lịch”, “Viết lại phần giới thiệu ngắn gọn hơn”.</p>}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Bạn muốn thay đổi gì?" disabled={sending || d.project.chatBusy} />
        <button className="btn" disabled={sending || d.project.chatBusy || !text.trim()}>{sending || d.project.chatBusy ? "AI đang sửa…" : "Gửi"}</button>
      </form>
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}

function BriefView({ p }: { p: Project }) {
  return (
    <div className="grid gap-4 text-sm md:grid-cols-2">
      <div>
        <h3 className="mb-1 font-semibold">Ý tưởng gốc</h3>
        <p className="text-violet-900/70">{p.idea}</p>
        {p.brief && <pre className="mt-3 overflow-auto rounded-xl bg-violet-50 p-3 text-xs">{JSON.stringify(p.brief, null, 2)}</pre>}
      </div>
      <div>
        <h3 className="mb-1 font-semibold">Blueprint</h3>
        {p.blueprint ? <pre className="overflow-auto rounded-xl bg-violet-50 p-3 text-xs">{JSON.stringify(p.blueprint, null, 2)}</pre> : <p className="text-violet-900/60">Chưa có.</p>}
      </div>
    </div>
  );
}

function Versions({ d, id, reload }: { d: Data; id: string; reload: () => Promise<unknown> }) {
  const [err, setErr] = useState("");
  const p = d.project;
  const set = async (version: number, publishTo?: "mainnet") => {
    setErr("");
    if (publishTo && !confirm(`Phát hành v${version} lên Mainnet? Người dùng thật sẽ thấy phiên bản này.`)) return;
    try {
      await api(`/api/projects/${id}/version`, { version, publishTo });
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <div className="space-y-2 text-sm">
      {err && <p className="text-red-600">{err}</p>}
      {[...p.versions].reverse().map((v) => (
        <div key={v.version} className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-100 p-3">
          <b>v{v.version}</b>
          {v.version === p.currentVersion && <span className="rounded bg-violet-100 px-1.5 text-xs">hiện tại</span>}
          {p.deployments.testnet?.version === v.version && <span className="rounded bg-amber-100 px-1.5 text-xs">Testnet</span>}
          {p.deployments.mainnet?.version === v.version && <span className="rounded bg-green-100 px-1.5 text-xs">Mainnet</span>}
          <span className="flex-1 text-violet-900/70">{v.changelog}</span>
          <span className="text-xs text-violet-900/40">{new Date(v.createdAt).toLocaleString("vi-VN")}</span>
          {v.version !== p.currentVersion && <button className="btn-ghost !py-1" onClick={() => set(v.version)}>Quay lui</button>}
          {p.deployments.mainnet && p.deployments.mainnet.version !== v.version && (
            <button className="btn !py-1" onClick={() => set(v.version, "mainnet")}>Phát hành Mainnet</button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Đổi phong cách cho app đã sinh: chọn từ kho thiết kế rồi nhờ AI áp dụng (tạo phiên bản mới). */
function Restyle({ appName, initial, busy, onApply }: { appName: string; initial?: DesignSelection; busy: boolean; onApply: (instruction: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<DesignSelection>(initial ?? suggestDesign(appName));
  return (
    <details className="rounded-xl border border-violet-100 p-3" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer text-sm font-semibold text-violet-800">🎨 Đổi phong cách thiết kế / Restyle</summary>
      {open && (
        <div className="mt-3 space-y-3">
          <DesignPicker value={v} onChange={setV} appName={appName} />
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              onApply(
                `Áp dụng hệ thiết kế dưới đây cho TOÀN BỘ app. Giữ nguyên nội dung, dữ liệu, chức năng, đăng nhập và thanh toán Pi; chỉ đổi giao diện, bố cục và chuyển động cho đúng đặc tả.\n\n${designSpec(v)}`,
              )
            }
          >
            {busy ? "AI đang làm việc…" : "Áp dụng phong cách này (tạo phiên bản mới)"}
          </button>
        </div>
      )}
    </details>
  );
}

const EXTERNAL_STEPS = ["testnet_register", "testnet_verify", "testnet_payment", "mainnet_checklist", "mainnet_register", "mainnet_smoke"];
const EXTERNAL_TODO: Record<string, string[]> = {
  testnet_register: [
    "Trên Developer Portal (develop.pi trong Pi Browser) tạo app mạng Testnet.",
    "App URL = địa chỉ app đang chạy (vd bản publish của Lovable).",
    "Chép API key vào secret của backend app (Supabase → Edge Functions → Secrets: PI_API_KEY). Không dán key vào Factory hay chat.",
  ],
  testnet_verify: ["Đặt validation key Portal cấp vào public/validation-key.txt của repo, publish lại app.", "Bấm Verify trên Portal."],
  testnet_payment: ["Mở app trong Pi Browser, thanh toán thử bằng Test-π.", "Kiểm tra giao dịch hoàn tất (approve → complete) trong app."],
  mainnet_checklist: ["Đủ Privacy Policy & Terms, nội dung tuân thủ Pi Developer Terms.", "Đã có KYC và ví Mainnet."],
  mainnet_register: ["Tạo app MỚI mạng Mainnet trên Portal, URL mới, API key mới (đặt vào secret Mainnet).", "Đổi biến sandbox của app sang false, validation key Mainnet mới."],
  mainnet_smoke: ["Thanh toán thật một khoản nhỏ trong app Mainnet và kiểm tra hoàn tất."],
};

function ExternalStep({ stepKey, ext, busy, onDone }: { stepKey: string; ext: NonNullable<Project["external"]>; busy: boolean; onDone: (appUrl?: string) => void }) {
  const [url, setUrl] = useState(ext.appUrl ?? "");
  return (
    <div className="space-y-3 text-sm">
      <p className="rounded-lg bg-violet-50 px-3 py-2">📥 App nhập từ GitHub <b>{ext.repo}</b> chạy trên hosting riêng — bạn tự làm bước này rồi đánh dấu xong.</p>
      <ol className="list-decimal space-y-1 pl-5">{(EXTERNAL_TODO[stepKey] ?? []).map((t) => <li key={t}>{t}</li>)}</ol>
      <StepGuides ids={GUIDE_FOR_STEP[stepKey] ?? []} guides={GUIDES} />
      {stepKey === "testnet_register" && <input className="input" placeholder="App URL Testnet (https://…)" value={url} onChange={(e) => setUrl(e.target.value)} />}
      <button className="btn" disabled={busy} onClick={() => onDone(url.trim() || undefined)}>✅ Tôi đã làm xong bước này</button>
    </div>
  );
}

function ExternalPreview({ ext }: { ext: NonNullable<Project["external"]> }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl border border-violet-100 p-3">
        <p>📥 <b>App có sẵn</b> từ <a className="text-violet-700 underline" href={`https://github.com/${ext.repo}`} target="_blank" rel="noreferrer">{ext.repo}</a> @{ext.branch} · {ext.framework}</p>
        <p className="text-xs text-violet-900/60">Điểm tích hợp Pi: {ext.score}% · kiểm tra lúc {new Date(ext.auditAt).toLocaleString("vi-VN")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {ext.appUrl && <a className="btn" href={ext.appUrl} target="_blank" rel="noreferrer">📱 Mở app</a>}
        <a className="btn-ghost" href={`/import?repo=${encodeURIComponent(`https://github.com/${ext.repo}`)}`}>🔍 Kiểm tra lại mã</a>
      </div>
      <p className="text-xs text-violet-900/60">Sửa app ở nơi gốc (Lovable / GitHub). Factory theo dõi các bước Portal, hồ sơ niêm yết và bộ dự thi Pi Next.</p>
    </div>
  );
}
