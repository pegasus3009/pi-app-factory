"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMe } from "./useMe";
import { api } from "@/lib/client";

const LINKS = [
  { href: "/dashboard", label: "Dự án" },
  { href: "/templates", label: "🧩 Mẫu" },
  { href: "/import", label: "📥 Nhập app" },
  { href: "/hackathon", label: "🏆 Pi Next" },
];
const MORE = [
  { href: "/guides", label: "📖 Hướng dẫn" },
  { href: "/skills", label: "🧩 Skill" },
  { href: "/settings", label: "⚙️ AI & Credit" },
];

export default function Nav() {
  const { me } = useMe();
  const path = usePathname();
  const router = useRouter();
  if (path.startsWith("/a/")) return null;
  return (
    <header className="sticky top-0 z-10 border-b border-violet-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-violet-800">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-700 text-white">π</span>
          <span className="hidden sm:inline">{me?.settings.appName ?? "Pi App Factory"}</span>
        </Link>
        {me?.user && (
          <nav className="flex items-center gap-1 text-sm">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 whitespace-nowrap ${path.startsWith(l.href) ? "bg-violet-100 text-violet-900" : "text-violet-900/70 hover:bg-violet-50"}`}
              >
                {l.label}
              </Link>
            ))}
            <details key={path} className="relative">
              <summary
                className={`cursor-pointer list-none rounded-lg px-3 py-1.5 whitespace-nowrap [&::-webkit-details-marker]:hidden ${[...MORE, { href: "/plugins" }, { href: "/batch" }].some((l) => path.startsWith(l.href)) ? "bg-violet-100 text-violet-900" : "text-violet-900/70 hover:bg-violet-50"}`}
              >
                ☰ Thêm
              </summary>
              <div className="absolute right-0 z-20 mt-1 w-48 sm:left-0 sm:right-auto rounded-xl border border-violet-100 bg-white p-1 shadow-lg">
                {[...MORE, ...(me.isAdmin ? [{ href: "/batch", label: "📦 Hàng loạt" }, { href: "/plugins", label: "🔌 Plugin kết nối" }] : [])].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`block rounded-lg px-3 py-2 ${path.startsWith(l.href) ? "bg-violet-100 text-violet-900" : "text-violet-900/80 hover:bg-violet-50"}`}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </details>
          </nav>
        )}
        <div className="ml-auto flex items-center gap-3 text-sm">
          {me?.settings?.network === "testnet" && (
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800" title="Bản thử nghiệm dùng Test-π / Testnet build">
              🧪 Testnet
            </span>
          )}
          {me?.user ? (
            <>
              <Link href="/settings" className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-900" title="Credit">
                {Math.floor(me.balance ?? 0)} credit
              </Link>
              <span className="hidden text-violet-900/70 md:inline">@{me.user.username}</span>
              <button
                className="text-violet-900/60 hover:text-violet-900"
                onClick={async () => {
                  await api("/api/auth/logout", {});
                  router.push("/");
                  location.reload();
                }}
              >
                Đăng xuất
              </button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
