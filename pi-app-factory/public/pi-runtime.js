/* Pi App Factory runtime — được chèn tự động vào mọi app sinh ra.
 * Bọc Pi SDK: đăng nhập, thanh toán User-to-App (approve/complete phía server),
 * xử lý thanh toán dở dang. Ở chế độ "preview" (trong Studio) mọi thứ được giả lập.
 */
(function () {
  var cfg = window.PI_APP_CONFIG || { network: "preview" };
  var preview = cfg.network === "preview";
  var inited = false;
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
      initPromise = Promise.resolve(window.Pi.init({ version: "2.0", sandbox: !!cfg.sandbox })).then(function () {
        inited = true;
      }, function (e) {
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
  if (preview) {
    var bar = document.createElement("div");
    bar.textContent = "Chế độ xem trước — đăng nhập và thanh toán được giả lập";
    bar.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#5b21b6;color:#fff;font:12px system-ui;text-align:center;padding:4px";
    document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(bar); });
  }
  window.dispatchEvent(new Event("piapp:ready"));
})();
