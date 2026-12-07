import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Pi App Factory — Tạo Pi App bằng AI",
  description: "Từ ý tưởng đến Pi App trên Mainnet, từng bước, do AI xây dựng.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen antialiased">
        <Suspense>
          <Nav />
        </Suspense>
        <main className="mx-auto max-w-6xl px-4 py-6">
          <Suspense fallback={<div className="card">Đang tải…</div>}>{children}</Suspense>
        </main>
        <Suspense>
          <Footer />
        </Suspense>
      </body>
    </html>
  );
}
