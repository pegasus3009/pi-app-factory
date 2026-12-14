// Chèn Pi SDK + runtime vào <head> của app sinh ra.

/**
 * Khi app chạy trong sandbox (CSP sandbox / iframe sandbox không có allow-same-origin), origin là "null"
 * và mọi truy cập localStorage/sessionStorage ném SecurityError → app sinh ra sẽ hỏng.
 * Đoạn này thay bằng bộ nhớ tạm trong RAM (mất khi tải lại trang) để app vẫn chạy được.
 */
export const STORAGE_SHIM = `(function(){function mk(){var m={};var s={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[String(k)]=String(v)},removeItem:function(k){delete m[String(k)]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null}};Object.defineProperty(s,"length",{get:function(){return Object.keys(m).length}});return s}["localStorage","sessionStorage"].forEach(function(n){try{window[n].getItem("__paf")}catch(e){try{Object.defineProperty(window,n,{value:mk(),configurable:true})}catch(_){}}})})();`;

export function injectRuntime(
  html: string,
  cfg: { hostSlug?: string; network: "testnet" | "mainnet" | "preview"; sandbox?: boolean; apiBase?: string },
) {
  const conf = JSON.stringify(cfg).replace(/</g, "\\u003c");
  // apiBase: khi app được lưu trữ ngoài Factory (Vercel/Netlify/GitHub Pages) → gọi runtime & backend thanh toán của Factory
  const tags =
    `<script>${STORAGE_SHIM}</script>` +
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

/** CSP sandbox: tài liệu có origin "null" — không đọc được cookie/localStorage của Studio, không gọi API Studio cùng origin. */
export const SANDBOX_CSP = "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads";

/**
 * Header cho HTML của app sinh ra phục vụ tại /a/<slug>.
 * - Có APPS_BASE_DOMAIN: app đã ở origin riêng (<slug>.domain) → không cần sandbox.
 * - Chưa có: app nằm chung origin với Studio → bắt buộc sandbox (tắt bằng APPS_PATH_SANDBOX=false, KHÔNG khuyến nghị).
 */
export function appHtmlHeaders(env: Record<string, string | undefined> = process.env): Record<string, string> {
  const isolated = !!env.APPS_BASE_DOMAIN?.trim();
  if (isolated || env.APPS_PATH_SANDBOX === "false") return { ...htmlHeaders };
  return { ...htmlHeaders, "Content-Security-Policy": SANDBOX_CSP };
}
