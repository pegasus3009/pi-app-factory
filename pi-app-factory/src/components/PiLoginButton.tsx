"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isPiBrowser, oauthAvailable, piLogin, piOAuthSignIn } from "@/lib/client";
import { refreshMe, type Me } from "./useMe";

/**
 * Trong Pi Browser: đăng nhập bằng Pi SDK (Pi.authenticate).
 * Trình duyệt thường: "Đăng nhập bằng Pi" qua Pi Sign-in (OAuth) — người dùng xác nhận trong Pi Browser.
 */
export default function PiLoginButton({ me, className, next = "/dashboard" }: { me: Me | null; className?: string; next?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // Chỉ xác định chế độ sau khi chạy trên trình duyệt (tránh lệch khi render phía máy chủ)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // Ưu tiên Pi Sign-in (OAuth) ở mọi trình duyệt, kể cả Pi Browser, khi domain đã đăng ký redirect URI.
  // Pi SDK vẫn có ở nút phụ trong Pi Browser (cần cho thanh toán Pi).
  const oauthOk = !!me && mounted && oauthAvailable(me.settings.oauth);
  const mode: "sdk" | "oauth" | null = !me || !mounted ? null : oauthOk ? "oauth" : "sdk";
  const showSdkAlt = oauthOk && isPiBrowser();

  const click = async (use: "sdk" | "oauth" | null = mode) => {
    if (!me) return;
    setErr("");
    if (use === "oauth" && me.settings.oauth) {
      setBusy(true);
      piOAuthSignIn(me.settings.oauth.clientId, next);
      return;
    }
    setBusy(true);
    try {
      await piLogin(me.settings.sandbox);
      refreshMe();
      router.push(next);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <button disabled={busy || !mode} onClick={() => click()} className={className}>
        {busy ? "Đang đăng nhập…" : mode === "oauth" ? "Đăng nhập bằng Pi" : "Đăng nhập với Pi"}
      </button>
      {mode === "oauth" && !isPiBrowser() && <p className="text-xs opacity-80">Bạn sẽ xác nhận đăng nhập trong ứng dụng Pi Browser. / You will confirm in Pi Browser.</p>}
      {showSdkAlt && (
        <button type="button" disabled={busy} onClick={() => click("sdk")} className="block text-xs underline opacity-80">
          Đăng nhập qua Pi SDK (cách cũ) / Sign in with Pi SDK
        </button>
      )}
      {err && <p className="rounded-lg bg-white/15 px-3 py-2 text-sm">{err}</p>}
    </div>
  );
}
