"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { piOAuthCallback } from "@/lib/client";
import { refreshMe } from "@/components/useMe";

// Redirect URI cho Pi Sign-in: https://<host>/auth/pi/callback (đăng ký trên Pi Developer Portal)
export default function PiOAuthCallback() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    piOAuthCallback()
      .then((next) => {
        refreshMe();
        router.replace(next);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)));
  }, [router]);

  return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      {err ? (
        <>
          <p className="font-semibold text-red-700">Đăng nhập không thành công / Sign-in failed</p>
          <p className="text-sm text-violet-900/70">{err}</p>
          <Link href="/" className="inline-block rounded-xl bg-violet-700 px-4 py-2 font-semibold text-white">
            Thử lại / Try again
          </Link>
        </>
      ) : (
        <p>Đang hoàn tất đăng nhập bằng Pi… / Completing Pi sign-in…</p>
      )}
    </div>
  );
}
