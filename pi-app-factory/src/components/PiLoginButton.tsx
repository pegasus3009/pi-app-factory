"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isMobileDevice, isPiBrowser, oauthAvailable, piLogin, piOAuthSignIn } from "@/lib/client";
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
  // Pi Browser: Pi Sign-in (OAuth) CHƯA được Pi hỗ trợ bên trong Pi Browser → dùng Pi SDK.
  // Trình duyệt thường: Pi Sign-in (OAuth) khi domain đã đăng ký redirect URI.
  // Điện thoại ngoài Pi Browser: Pi Sign-in cùng máy bị lỗi phía Pi (pi-platform-docs#649) → hướng dẫn mở trong Pi Browser.
  const inPi = mounted && isPiBrowser();
  const mobileOutside = mounted && !inPi && isMobileDevice();
  const oauthOk = !!me && mounted && !inPi && !mobileOutside && oauthAvailable(me.settings.oauth);
  const mode: "sdk" | "oauth" | "open-pi" | null = !me || !mounted ? null : mobileOutside ? "open-pi" : oauthOk ? "oauth" : "sdk";
  const [copied, setCopied] = useState(false);
  const pageUrl = mounted ? location.origin : "";

  const click = async (use: typeof mode = mode) => {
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

  if (mode === "open-pi") {
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(pageUrl);
        setCopied(true);
      } catch {
        setCopied(false);
      }
    };
    return (
      <div className="space-y-2">
        <button onClick={copy} className={className}>
          {copied ? "Đã chép link ✓ / Copied" : "Chép link để mở trong Pi Browser"}
        </button>
        <p className="text-xs opacity-80">
          Trên điện thoại, hãy mở <b>{pageUrl.replace(/^https?:\/\//, "")}</b> trong ứng dụng <b>Pi Browser</b> rồi bấm «Đăng nhập với Pi».
          <br />
          On a phone, open this site inside the Pi Browser app and tap «Đăng nhập với Pi».
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button disabled={busy || !mode} onClick={() => click()} className={className}>
        {busy ? "Đang đăng nhập…" : mode === "oauth" ? "Đăng nhập bằng Pi" : "Đăng nhập với Pi"}
      </button>
      {mode === "oauth" && <p className="text-xs opacity-80">Bạn sẽ xác nhận đăng nhập trong ứng dụng Pi Browser. / You will confirm in Pi Browser.</p>}
      {err && inPi && (
        <p className="text-xs opacity-80">Mẹo: đóng hẳn Pi Browser, mở lại rồi thử lần nữa. / Tip: fully close Pi Browser, reopen and retry.</p>
      )}
      {err && <p className="rounded-lg bg-white/15 px-3 py-2 text-sm">{err}</p>}
    </div>
  );
}
