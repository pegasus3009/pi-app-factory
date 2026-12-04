"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMe, refreshMe } from "@/components/useMe";
import { api, piLogin } from "@/lib/client";

const STEPS = [
  ["💡", "Ý tưởng", "Nhập ý tưởng hoặc domain .pi"],
  ["🧠", "AI phân tích", "Idea Brief + Blueprint"],
  ["🛠️", "AI sinh app", "Giao diện, nội dung, Pi SDK"],
  ["🧪", "Testnet", "Hướng dẫn từng bước, giao dịch thử"],
  ["🚀", "Mainnet", "Checklist & phát hành"],
  ["🌐", "Domain .pi", "Gắn domain, vận hành"],
];

export default function Home() {
  const { me } = useMe();
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [devName, setDevName] = useState("");

  const login = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr("");
    try {
      await fn();
      refreshMe();
      router.push("/dashboard");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-violet-700 to-fuchsia-600 p-8 text-white md:p-12">
        <p className="mb-2 text-sm font-medium text-white/80">Nhà máy sản xuất Pi App chạy bằng AI</p>
        <h1 className="max-w-2xl text-3xl leading-tight font-bold md:text-5xl">Bạn có ý tưởng. AI làm phần còn lại — từ Testnet đến Mainnet.</h1>
        <p className="mt-4 max-w-xl text-white/85">
          Không cần biết lập trình. AI viết nội dung, giao diện, tích hợp thanh toán Pi và hướng dẫn bạn từng bước trên Pi Developer Portal.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {me?.user ? (
            <Link href="/dashboard" className="rounded-xl bg-white px-5 py-3 font-semibold text-violet-800">
              Vào bảng điều khiển →
            </Link>
          ) : (
            <button disabled={busy} onClick={() => login(() => piLogin(me?.settings.sandbox ?? false))} className="rounded-xl bg-white px-5 py-3 font-semibold text-violet-800 disabled:opacity-60">
              {busy ? "Đang đăng nhập…" : "Đăng nhập với Pi"}
            </button>
          )}
        </div>
        {!me?.user && me?.settings.allowDevLogin && (
          <form
            className="mt-4 flex max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              login(() => api("/api/auth/dev", { username: devName }));
            }}
          >
            <input className="input text-violet-950" placeholder="Tên thử (chế độ dev)" value={devName} onChange={(e) => setDevName(e.target.value)} />
            <button className="btn-ghost" disabled={busy}>
              Đăng nhập thử
            </button>
          </form>
        )}
        {err && <p className="mt-3 rounded-lg bg-white/15 px-3 py-2 text-sm">{err}</p>}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Quy trình 6 giai đoạn</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {STEPS.map(([icon, t, d], i) => (
            <div key={t} className="card">
              <div className="text-2xl">{icon}</div>
              <div className="mt-2 text-xs text-violet-900/50">Bước {i + 1}</div>
              <div className="font-semibold">{t}</div>
              <div className="text-sm text-violet-900/60">{d}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card">
          <h3 className="font-semibold">🤖 AI hệ thống hoặc AI của bạn</h3>
          <p className="mt-1 text-sm text-violet-900/70">Trả credit bằng Pi để dùng AI hệ thống, hoặc kết nối khóa API riêng (Claude, OpenAI-compatible, Gemini).</p>
        </div>
        <div className="card">
          <h3 className="font-semibold">🧩 Skill tái sử dụng</h3>
          <p className="mt-1 text-sm text-violet-900/70">Mỗi loại app, tính năng, quy trình được đóng gói thành Skill có phiên bản — dùng lại cho hàng trăm app.</p>
        </div>
        <div className="card">
          <h3 className="font-semibold">🏭 Sản xuất hàng loạt</h3>
          <p className="mt-1 text-sm text-violet-900/70">Dán danh sách ý tưởng hoặc domain .pi — AI sinh song song, bạn duyệt từng app.</p>
        </div>
      </section>

      <p className="text-xs text-violet-900/50">
        Pi App Factory là công cụ độc lập, không phải sản phẩm chính thức của Pi Network. Chúng tôi không bao giờ hỏi passphrase ví của bạn.
      </p>
    </div>
  );
}
