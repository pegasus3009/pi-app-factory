"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { useMe } from "@/components/useMe";
import type { HackathonMember, ProjectHackathon } from "@/lib/types";

const DEADLINE = "2027-01-06T07:59:00Z"; // 5/1/2027 23:59 PT

interface PItem { key: string; label: string; ok: boolean; hint: string }
interface View {
  id: string;
  appName: string;
  hackathon: ProjectHackathon;
  listing: { nameEn?: string; taglineEn?: string; descShortEn?: string; demoScript?: string };
  preflight: { score: number; groups: { id: string; title: string; items: PItem[] }[] };
  testnetUrl: string;
  mainnetUrl?: string;
}

function useCountdown(to: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = Math.max(0, new Date(to).getTime() - now);
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4), s = Math.floor((ms % 6e4) / 1e3);
  return { ms, d, h, m, s };
}

function Teleprompter({ text, onClose }: { text: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  const [speed, setSpeed] = useState(1.2);
  const [size, setSize] = useState(34);
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf = 0, last = performance.now();
    const tick = (t: number) => {
      const el = box.current;
      if (el) el.scrollTop += ((t - last) / 16.7) * speed;
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const timer = setInterval(() => setSec((x) => x + 1), 1000);
    return () => { cancelAnimationFrame(raf); clearInterval(timer); };
  }, [run, speed]);
  const mm = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/20 p-2 text-sm">
        <button className="rounded bg-violet-600 px-3 py-1" onClick={() => setRun((r) => !r)}>{run ? "⏸ Dừng" : "▶ Chạy"}</button>
        <button className="rounded bg-white/10 px-3 py-1" onClick={() => { setRun(false); setSec(0); if (box.current) box.current.scrollTop = 0; }}>⟲ Từ đầu</button>
        <label>Tốc độ <input type="range" min={0.3} max={4} step={0.1} value={speed} onChange={(e) => setSpeed(+e.target.value)} /></label>
        <label>Cỡ chữ <input type="range" min={20} max={64} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <span className={`ml-auto font-mono text-lg ${sec >= 180 ? "text-red-400" : sec >= 165 ? "text-amber-300" : ""}`}>{mm} / 3:00</span>
        <button className="rounded bg-white/10 px-3 py-1" onClick={onClose}>✕</button>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto px-6 py-[40vh] text-center leading-snug" style={{ fontSize: size }}>
        {text.split(/\n+/).map((l, i) => <p key={i} className="mb-6">{l}</p>)}
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-1/2 h-px bg-violet-500/60" />
    </div>
  );
}

export default function HackathonPage() {
  const { me } = useMe();
  const cd = useCountdown(DEADLINE);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [pid, setPid] = useState("");
  const [v, setV] = useState<View | null>(null);
  const [h, setH] = useState<ProjectHackathon>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [prompter, setPrompter] = useState(false);

  useEffect(() => {
    if (!me?.user) return;
    const q = new URLSearchParams(window.location.search).get("project") ?? "";
    api<{ projects: { id: string; name: string }[] }>("/api/projects").then((r) => {
      setProjects(r.projects);
      setPid(q && r.projects.some((x) => x.id === q) ? q : r.projects[0]?.id ?? "");
    }).catch(() => undefined);
  }, [me?.user]);

  useEffect(() => {
    if (!pid) return;
    api<View>(`/api/projects/${pid}/hackathon`).then((r) => { setV(r); setH(r.hackathon); }).catch((e) => setMsg((e as Error).message));
  }, [pid]);

  async function save(patch: Partial<ProjectHackathon>) {
    const next = { ...h, ...patch };
    setH(next);
    setSaving(true); setMsg("");
    try { const r = await api<View>(`/api/projects/${pid}/hackathon`, { patch }); setV(r); setH(r.hackathon); setMsg("Đã lưu ✓"); }
    catch (e) { setMsg((e as Error).message); }
    finally { setSaving(false); }
  }

  const members = h.members ?? [];
  const setMember = (i: number, m: Partial<HackathonMember>) => setH({ ...h, members: members.map((x, j) => (j === i ? { ...x, ...m } : x)) });

  if (!me?.user) return <main className="mx-auto max-w-3xl p-6"><div className="card">Hãy đăng nhập để dùng bộ dự thi. / Please sign in.</div></main>;

  const all = v?.preflight.groups.flatMap((g) => g.items) ?? [];
  const must = all.filter((i) => i.key !== "mainnet_payment");
  const ready = must.filter((i) => i.ok).length;

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div className="card bg-gradient-to-br from-violet-700 to-fuchsia-600 text-white">
        <h1 className="text-2xl font-bold">🏆 Bộ dự thi Pi Next / Pi Next hackathon kit</h1>
        <p className="text-sm text-white/80">Hạn nộp: 5/1/2027, 23:59 giờ Thái Bình Dương (14:59 ngày 6/1/2027 giờ Việt Nam).</p>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[["ngày", cd.d], ["giờ", cd.h], ["phút", cd.m], ["giây", cd.s]].map(([l, n]) => (
            <div key={l as string} className="rounded-lg bg-white/15 py-2"><div className="text-2xl font-bold tabular-nums">{n}</div><div className="text-xs">{l}</div></div>
          ))}
        </div>
        <p className="mt-2 text-xs text-white/70">Thông tin theo trang chính thức <a className="underline" href="https://minepi.com/pi-next" target="_blank" rel="noreferrer">minepi.com/pi-next</a> — kiểm tra lại ở đó trước khi nộp.</p>
      </div>

      <div className="card flex flex-wrap items-center gap-2">
        <label className="label m-0">Dự án dự thi:</label>
        <select className="input flex-1" value={pid} onChange={(e) => setPid(e.target.value)}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {pid && <Link className="btn-ghost" href={`/projects/${pid}`}>Mở dự án →</Link>}
      </div>
      {!projects.length && <div className="card text-sm">Chưa có dự án. <Link className="underline" href="/dashboard">Tạo app mới</Link> trước.</div>}

      {v && (
        <>
          <section className="card space-y-2">
            <div className="flex items-baseline justify-between">
              <b>1. Điều kiện bài thi</b>
              <span className="text-sm font-semibold text-violet-700">{ready}/{must.length}</span>
            </div>
            <ul className="space-y-1 text-sm">
              {must.map((i) => (
                <li key={i.key} className="flex gap-2"><span>{i.ok ? "✅" : "⬜"}</span><span>{i.label}{!i.ok && <span className="block text-xs text-violet-900/60">{i.hint}</span>}</span></li>
              ))}
            </ul>
            <Link className="btn-ghost inline-block text-sm" href={`/projects/${pid}`}>Sửa các mục còn thiếu trong tab «✅ Kiểm tra phát hành» →</Link>
          </section>

          <section className="card space-y-2">
            <b>2. Đội thi / Team</b>
            <p className="text-xs text-violet-900/70">Mỗi thành viên phải TỰ đăng ký ở tab Hackathon trong Developer Console (developers.minepi.com). Chỉ một người nộp bài cho cả đội.</p>
            <input className="input" placeholder="Tên đội / Team name" value={h.teamName ?? ""} onChange={(e) => setH({ ...h, teamName: e.target.value })} />
            {members.map((m, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-violet-100 p-2 sm:grid-cols-[1fr,1fr,1fr,auto,auto]">
                <input className="input" placeholder="Họ tên" value={m.name} onChange={(e) => setMember(i, { name: e.target.value })} />
                <input className="input" placeholder="Pi username" value={m.piUsername ?? ""} onChange={(e) => setMember(i, { piUsername: e.target.value })} />
                <input className="input" placeholder="Vai trò (dev, design…)" value={m.role ?? ""} onChange={(e) => setMember(i, { role: e.target.value })} />
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!m.registered} onChange={(e) => setMember(i, { registered: e.target.checked })} /> Đã đăng ký</label>
                <button className="btn-ghost text-xs" onClick={() => setH({ ...h, members: members.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <div className="flex gap-2">
              <button className="btn-ghost text-sm" disabled={members.length >= 10} onClick={() => setH({ ...h, members: [...members, { name: "" }] })}>+ Thêm thành viên</button>
              <button className="btn text-sm" disabled={saving} onClick={() => save({ teamName: h.teamName, members })}>💾 Lưu đội</button>
            </div>
          </section>

          <section className="card space-y-2 text-sm">
            <b>3. PiNet (bắt buộc)</b>
            <ol className="list-decimal space-y-1 pl-5">
              <li>App phải có domain đã xác minh và đã được niêm yết trong Ecosystem (Mainnet).</li>
              <li>Developer Portal → mục PiNet Settings → bật subdomain <code>*.pinet.com</code> (Portal tự thêm vài ký tự ngẫu nhiên).</li>
              <li>Mở link PiNet bằng Chrome/Safari thường: app phải hiện nội dung, có nút đăng nhập Pi thay vì trang trắng.</li>
            </ol>
            <input className="input" placeholder="https://ten-app-xxxx.pinet.com" value={h.pinetUrl ?? ""} onChange={(e) => setH({ ...h, pinetUrl: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!h.pinetDone} onChange={(e) => setH({ ...h, pinetDone: e.target.checked })} /> Đã bật PiNet và thử trên trình duyệt thường</label>
              {h.pinetUrl && <a className="underline" href={h.pinetUrl} target="_blank" rel="noreferrer">Thử mở ↗</a>}
              <button className="btn text-sm" disabled={saving} onClick={() => save({ pinetUrl: h.pinetUrl ?? "", pinetDone: h.pinetDone })}>💾 Lưu</button>
            </div>
          </section>

          <section className="card space-y-2 text-sm">
            <b>4. Video demo ≤ 3 phút (công khai)</b>
            <p className="text-xs text-violet-900/70">Nêu: app làm gì, đi qua tính năng, người dùng mục tiêu, vấn đề giải quyết, và cách dùng Pi. Quay màn hình điện thoại khi dùng app trong Pi Browser; giọng đọc theo kịch bản.</p>
            {v.listing.demoScript ? (
              <>
                <textarea className="input h-40 text-xs" readOnly value={v.listing.demoScript} />
                <button className="btn" onClick={() => setPrompter(true)}>🎙 Mở máy nhắc chữ / Teleprompter</button>
              </>
            ) : (
              <p className="rounded bg-amber-50 p-2 text-amber-900">Chưa có kịch bản. Vào dự án → tab «✅ Kiểm tra phát hành» → «✨ AI làm giúp» để AI soạn kịch bản demo tiếng Anh.</p>
            )}
            <input className="input" placeholder="Link video công khai (YouTube, Drive chia sẻ công khai…)" value={h.videoUrl ?? ""} onChange={(e) => setH({ ...h, videoUrl: e.target.value })} />
            <button className="btn text-sm" disabled={saving} onClick={() => save({ videoUrl: h.videoUrl ?? "" })}>💾 Lưu link video</button>
          </section>

          <section className="card space-y-2 text-sm">
            <b>5. Nộp bài</b>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Hoàn tất mục 1–4 ở trên (tên &amp; mô tả tiếng Anh, logo, ảnh xem trước, privacy policy, PiNet, video).</li>
              <li>Một thành viên mở Developer Console → tab Hackathon → chọn app → điền thông tin và dán link video.</li>
              <li>Kiểm tra lại danh sách đội trên form, rồi nộp trước hạn.</li>
            </ol>
            <div className="rounded-lg bg-violet-50 p-2 text-xs">
              <div><b>Name:</b> {v.listing.nameEn || "—"}</div>
              <div><b>Tagline:</b> {v.listing.taglineEn || "—"}</div>
              <div><b>Short description:</b> {v.listing.descShortEn || "—"}</div>
              <div><b>App URL:</b> {v.mainnetUrl || v.testnetUrl}</div>
              {h.pinetUrl && <div><b>PiNet:</b> {h.pinetUrl}</div>}
              {h.videoUrl && <div><b>Video:</b> {h.videoUrl}</div>}
              {!!members.length && <div><b>Team:</b> {members.map((m) => `${m.name}${m.piUsername ? ` (@${m.piUsername})` : ""}${m.role ? ` – ${m.role}` : ""}`).join("; ")}</div>}
            </div>
            <label className="flex items-center gap-1"><input type="checkbox" checked={!!h.submitted} onChange={(e) => save({ submitted: e.target.checked })} /> Đội đã nộp bài trên Developer Console</label>
          </section>
          {msg && <p className="text-sm text-violet-700">{msg}</p>}
          {prompter && v.listing.demoScript && <Teleprompter text={v.listing.demoScript} onClose={() => setPrompter(false)} />}
        </>
      )}
    </main>
  );
}
