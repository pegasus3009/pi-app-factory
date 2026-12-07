"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const path = usePathname();
  if (path.startsWith("/a/")) return null;
  return (
    <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-violet-900/50">
      <nav className="flex flex-wrap gap-4 border-t border-violet-100 pt-4">
        <Link href="/privacy" className="hover:text-violet-800">
          Chính sách quyền riêng tư / Privacy
        </Link>
        <Link href="/terms" className="hover:text-violet-800">
          Điều khoản sử dụng / Terms
        </Link>
      </nav>
    </footer>
  );
}
