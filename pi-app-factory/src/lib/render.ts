// Chèn Pi SDK + runtime vào <head> của app sinh ra.
export function injectRuntime(html: string, cfg: { hostSlug?: string; network: "testnet" | "mainnet" | "preview"; sandbox?: boolean }) {
  const conf = JSON.stringify(cfg).replace(/</g, "\\u003c");
  const tags =
    (cfg.network === "preview" ? "" : `<script src="https://sdk.minepi.com/pi-sdk.js"></script>`) +
    `<script>window.PI_APP_CONFIG=${conf};</script><script src="/pi-runtime.js"></script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + tags);
  return tags + html;
}

export const htmlHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store",
};
