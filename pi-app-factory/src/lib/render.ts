// Chèn Pi SDK + runtime vào <head> của app sinh ra.
export function injectRuntime(
  html: string,
  cfg: { hostSlug?: string; network: "testnet" | "mainnet" | "preview"; sandbox?: boolean; apiBase?: string },
) {
  const conf = JSON.stringify(cfg).replace(/</g, "\\u003c");
  // apiBase: khi app được lưu trữ ngoài Factory (Vercel/Netlify/GitHub Pages) → gọi runtime & backend thanh toán của Factory
  const tags =
    (cfg.network === "preview" ? "" : `<script src="https://sdk.minepi.com/pi-sdk.js"></script>`) +
    `<script>window.PI_APP_CONFIG=${conf};</script><script src="${cfg.apiBase ?? ""}/pi-runtime.js"></script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + tags);
  return tags + html;
}

export const htmlHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store",
};
