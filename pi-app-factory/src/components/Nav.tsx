"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMe } from "./useMe";
import { api } from "@/lib/client";

const LINKS = [
  { href: "/dashboard", label: "Dự án" },
  { href: "/batch", label: "Hàng loạt" },
  { href: "/import", label: "📥 Nhập app" },
  { href: "/guides", label: "📖 Hướng dẫn" },
  { href: "/hackathon", label: "🏆 Pi Next" },
  { href: "/skills", label: "Skill" },
  { href: "/settings", label: "AI & Credit" },
];

export default function Nav() {
  const { me } = useMe();
  const path = usePathname();
  const router = useRouter();
  if (path.startsWith("/a/")) return null;
  return (
    <header className="sticky top-0 z-10 border-b border-violet-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-violet-800">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-700 text-white">π</span>
          <span className="hidden sm:inline">{me?.settings.appName ?? "Pi App Factory"}</span>
        </Link>
        {me?.user && (
          <nav className="flex gap-1 overflow-x-auto text-sm">
            {[...LINKS, ...(me.isAdmin ? [{ href: "/plugins", label: "🔌 Plugin" }] : [])].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 whitespace-nowrap ${path.startsWith(l.href) ? "bg-violet-100 text-violet-900" : "text-violet-900/70 hover:bg-violet-50"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-3 text-sm">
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
