/* Pi App Factory runtime — được chèn tự động vào mọi app sinh ra.
 * Bọc Pi SDK: đăng nhập, thanh toán User-to-App (approve/complete phía server),
 * xử lý thanh toán dở dang. Ở chế độ "preview" (trong Studio) mọi thứ được giả lập.
 */
(function () {
  var cfg = window.PI_APP_CONFIG || { network: "preview" };
  var preview = cfg.network === "preview";
  var api = (cfg.apiBase || "") + "/api/apps/" + encodeURIComponent(cfg.hostSlug || "") + "/payments/";

  function post(action, body) {
    return fetch(api + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error || "Lỗi máy chủ");
        return j;
      });
    });
  }

  function isPiBrowser() {
    return typeof window.Pi !== "undefined" && (/PiBrowser/i.test(navigator.userAgent) || !!cfg.sandbox);
  }

  var initPromise = null;
  // Pi SDK 2.0: Pi.init trả về Promise — phải chờ xong mới authenticate/createPayment
  function init() {
    if (preview) return Promise.resolve();
    if (typeof window.Pi === "undefined") return Promise.reject(new Error("Hãy mở app trong Pi Browser. / Please open this app in Pi Browser."));
    if (!initPromise) {
      initPromise = Promise.resolve(window.Pi.init({ version: "2.0", sandbox: !!cfg.sandbox })).catch(function (e) {
        initPromise = null;
        throw e;
      });
    }
    return initPromise;
  }

  function onIncompletePaymentFound(payment) {
    return post("incomplete", { paymentId: payment.identifier }).catch(function (e) {
      console.warn("Không xử lý được thanh toán dở dang", e);
    });
  }

  var PiApp = {
    user: null,
    network: cfg.network,
    isPiBrowser: isPiBrowser,
    login: function () {
      if (preview) {
        PiApp.user = { username: "demo_user" };
        return Promise.resolve(PiApp.user);
      }
      return init().then(function () {
        return window.Pi.authenticate(["username", "payments"], onIncompletePaymentFound);
      }).then(function (auth) {
        PiApp.user = { username: auth.user.username };
        window.dispatchEvent(new CustomEvent("piapp:login", { detail: PiApp.user }));
        return PiApp.user;
      });
    },
    pay: function (opts) {
      var amount = Number(opts && opts.amount);
      if (!(amount > 0)) return Promise.reject(new Error("Số tiền không hợp lệ"));
      var memo = String((opts && opts.memo) || "Thanh toán").slice(0, 100);
      var metadata = (opts && opts.metadata) || {};
      if (preview) {
        return new Promise(function (resolve, reject) {
          if (window.confirm("[Xem trước] Giả lập thanh toán " + amount + " π — " + memo + "?")) {
            resolve({ status: "completed", paymentId: "preview_" + Date.now(), txid: "preview_tx" });
          } else reject(new Error("Người dùng đã hủy thanh toán"));
        });
      }
      var ready = PiApp.user ? Promise.resolve() : PiApp.login();
      return ready.then(function () {
        return new Promise(function (resolve, reject) {
          window.Pi.createPayment(
            { amount: amount, memo: memo, metadata: metadata },
            {
              onReadyForServerApproval: function (paymentId) {
                post("approve", { paymentId: paymentId }).catch(reject);
              },
              onReadyForServerCompletion: function (paymentId, txid) {
                post("complete", { paymentId: paymentId, txid: txid })
                  .then(function () {
                    resolve({ status: "completed", paymentId: paymentId, txid: txid });
                  })
                  .catch(reject);
              },
              onCancel: function () {
                reject(new Error("Người dùng đã hủy thanh toán"));
              },
              onError: function (error) {
                reject(error instanceof Error ? error : new Error(String((error && error.message) || error)));
              },
            }
          );
        });
      });
    },
  };

  window.PiApp = PiApp;

  /* ── PiKit: bộ helper giao diện dựng sẵn (Feature Kit) — app sinh ra dùng thay vì tự viết lại ── */
  var ns = "pk:" + (cfg.hostSlug || location.pathname.replace(/[^a-z0-9]+/gi, "-") || "app") + ":";
  function jget(k, d) {
    try { var v = localStorage.getItem(ns + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function jset(k, v) {
    try { localStorage.setItem(ns + k, JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy / chế độ riêng tư */ }
    return v;
  }
  function emit(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail })); }
  function round(n) { return Math.round(Number(n) * 1e7) / 1e7; }

  var store = {
    get: jget,
    set: jset,
    del: function (k) { try { localStorage.removeItem(ns + k); } catch (e) { /* bỏ qua */ } },
    push: function (k, item, max) {
      var a = jget(k, []);
      if (!Array.isArray(a)) a = [];
      a.unshift(item);
      return jset(k, a.slice(0, max || 200));
    },
  };

  var toastBox = null;
  function toast(msg, type) {
    if (!document.body) return;
    if (!toastBox) {
      toastBox = document.createElement("div");
      toastBox.setAttribute("role", "status");
      toastBox.setAttribute("aria-live", "polite");
      toastBox.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(72px + env(safe-area-inset-bottom));z-index:99998;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(92vw,420px)";
      document.body.appendChild(toastBox);
    }
    var bg = type === "err" ? "#B42318" : type === "ok" ? "#067647" : "#1F2937";
    var t = document.createElement("div");
    t.textContent = String(msg);
    t.style.cssText = "background:" + bg + ";color:#fff;padding:10px 14px;border-radius:12px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.2);opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;max-width:100%";
    toastBox.appendChild(t);
    requestAnimationFrame(function () { t.style.opacity = "1"; t.style.transform = "none"; });
    setTimeout(function () {
      t.style.opacity = "0";
      setTimeout(function () { t.remove(); }, 250);
    }, type === "err" ? 4000 : 2400);
  }

  var cart = {
    items: function () { return jget("cart", []); },
    count: function () { return cart.items().reduce(function (s, i) { return s + (i.qty || 1); }, 0); },
    total: function () { return round(cart.items().reduce(function (s, i) { return s + Number(i.price || 0) * (i.qty || 1); }, 0)); },
    add: function (item, qty) {
      var a = cart.items();
      var f = a.find(function (i) { return i.id === item.id; });
      if (f) f.qty = (f.qty || 1) + (qty || 1);
      else a.push({ id: item.id, name: item.name, price: Number(item.price) || 0, qty: qty || 1 });
      jset("cart", a);
      emit("pikit:cart", cart.items());
      return a;
    },
    setQty: function (id, qty) {
      var a = cart.items().map(function (i) { return i.id === id ? Object.assign({}, i, { qty: qty }) : i; }).filter(function (i) { return i.qty > 0; });
      jset("cart", a);
      emit("pikit:cart", a);
      return a;
    },
    remove: function (id) { return cart.setQty(id, 0); },
    clear: function () { jset("cart", []); emit("pikit:cart", []); },
  };

  var fav = {
    all: function () { return jget("fav", []); },
    has: function (id) { return fav.all().indexOf(id) >= 0; },
    toggle: function (id) {
      var a = fav.all();
      var on = a.indexOf(id) < 0;
      jset("fav", on ? a.concat([id]) : a.filter(function (x) { return x !== id; }));
      emit("pikit:fav", { id: id, on: on });
      return on;
    },
  };

  var dayKey = function (d) { return d.toISOString().slice(0, 10); };
  var streak = {
    get: function () { return jget("streak", { count: 0, last: null }); },
    hit: function () {
      var s = streak.get();
      var today = dayKey(new Date());
      if (s.last === today) return s;
      var y = new Date(); y.setDate(y.getDate() - 1);
      s = { count: s.last === dayKey(y) ? s.count + 1 : 1, last: today };
      jset("streak", s);
      emit("pikit:streak", s);
      return s;
    },
  };

  var theme = {
    get: function () { return document.documentElement.getAttribute("data-theme") || "light"; },
    set: function (t) { document.documentElement.setAttribute("data-theme", t); jset("theme", t); emit("pikit:theme", t); },
    toggle: function () { theme.set(theme.get() === "dark" ? "light" : "dark"); return theme.get(); },
    init: function () {
      var t = jget("theme", null) || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.setAttribute("data-theme", t);
      return t;
    },
  };

  var dict = {};
  var i18n = {
    lang: jget("lang", (navigator.language || "vi").slice(0, 2) === "en" ? "en" : "vi"),
    init: function (d, lang) { dict = d || {}; i18n.set(jget("lang", lang || i18n.lang)); },
    t: function (k) { var l = dict[i18n.lang] || {}; return l[k] != null ? l[k] : ((dict.vi || {})[k] != null ? dict.vi[k] : k); },
    set: function (lang) {
      i18n.lang = lang;
      jset("lang", lang);
      document.documentElement.lang = lang;
      document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = i18n.t(el.getAttribute("data-i18n")); });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) { el.setAttribute("placeholder", i18n.t(el.getAttribute("data-i18n-placeholder"))); });
      emit("pikit:lang", lang);
    },
  };

  var router = {
    current: null,
    go: function (id) { location.hash = "#/" + id; },
    start: function (home) {
      function show() {
        var id = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || home;
        var pages = document.querySelectorAll("[data-page]");
        var found = false;
        pages.forEach(function (p) { if (p.getAttribute("data-page") === id) found = true; });
        if (!found) id = home;
        pages.forEach(function (p) { p.hidden = p.getAttribute("data-page") !== id; });
        document.querySelectorAll("[data-nav]").forEach(function (a) {
          var on = a.getAttribute("data-nav") === id;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
        });
        router.current = id;
        window.scrollTo(0, 0);
        emit("pikit:page", id);
      }
      window.addEventListener("hashchange", show);
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show();
    },
  };

  function copy(text) {
    var done = function () { toast(i18n.lang === "en" ? "Copied" : "Đã sao chép", "ok"); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(String(text)).then(done, function () { toast(String(text)); });
    toast(String(text));
    return Promise.resolve();
  }

  function share(o) {
    o = o || {};
    var data = { title: o.title || document.title, text: o.text || "", url: o.url || location.href };
    if (navigator.share) return navigator.share(data).catch(function () { /* người dùng huỷ */ });
    return copy(data.url);
  }

  function countdown(el, iso, onDone) {
    var end = Date.parse(iso);
    function tick() {
      var ms = end - Date.now();
      if (!(ms > 0)) { el.textContent = i18n.lang === "en" ? "Started" : "Đã diễn ra"; clearInterval(h); if (onDone) onDone(); return; }
      var s = Math.floor(ms / 1000);
      var d = Math.floor(s / 86400), hh = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, ss = s % 60;
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      el.textContent = (d ? d + "d " : "") + p(hh) + ":" + p(m) + ":" + p(ss);
    }
    var h = setInterval(tick, 1000);
    tick();
    return function () { clearInterval(h); };
  }

  window.PiKit = {
    store: store,
    toast: toast,
    cart: cart,
    fav: fav,
    streak: streak,
    theme: theme,
    i18n: i18n,
    t: function (k) { return i18n.t(k); },
    router: router,
    copy: copy,
    share: share,
    countdown: countdown,
    /** Định dạng số Pi: 1.5 → "1.5 π" */
    fmtPi: function (n) { return round(n).toLocaleString(i18n.lang === "en" ? "en-US" : "vi-VN", { maximumFractionDigits: 7 }) + " π"; },
    /** Bỏ dấu tiếng Việt + chữ thường, để tìm kiếm */
    norm: function (s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); },
    /** Mã xác nhận 6 ký tự dễ đọc từ chuỗi bất kỳ (vd paymentId) */
    code: function (s) {
      var h = 2166136261, a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
      s = String(s || Date.now());
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      for (var j = 0; j < 6; j++) { out += a[h % a.length]; h = Math.floor(h / a.length) || (h ^ 0x9e3779b9) >>> 0; }
      return out;
    },
  };

  if (preview) {
    var bar = document.createElement("div");
    bar.textContent = "Chế độ xem trước — đăng nhập và thanh toán được giả lập";
    bar.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#5b21b6;color:#fff;font:12px system-ui;text-align:center;padding:4px";
    document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(bar); });
  }
  window.dispatchEvent(new Event("piapp:ready"));
})();
