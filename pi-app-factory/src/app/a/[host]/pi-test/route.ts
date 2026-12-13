import { appContext } from "@/lib/payments";
import { injectRuntime, appHtmlHeaders } from "@/lib/render";

// Trang «Thử thanh toán Pi một chạm»: cùng origin với app (đúng App URL đã đăng ký), dùng backend thanh toán chung.
// Hoàn tất xong, bước «Giao dịch Test-Pi» / «Kiểm tra Mainnet» được tự đánh dấu.
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(_req: Request, ctx: RouteContext<"/a/[host]/pi-test">) {
  const { host } = await ctx.params;
  const app = await appContext(host);
  if (!app) return new Response("App không tồn tại", { status: 404 });
  const name = esc(app.project.brief?.appName ?? app.project.name);
  const testnet = app.network === "testnet";
  const amount = 0.01;
  const page = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Thử thanh toán Pi — ${name}</title>
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#F7F5FF;color:#1E1B2E}
main{max-width:460px;margin:0 auto;padding:20px}
.card{background:#fff;border:1px solid #E6E1FA;border-radius:18px;padding:18px;box-shadow:0 6px 20px rgba(76,29,149,.08);margin-bottom:14px}
h1{font-size:22px;margin:4px 0}.muted{color:#6B6785;font-size:14px}
.badge{display:inline-block;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;background:${testnet ? "#FEF3C7;color:#92400E" : "#DCFCE7;color:#166534"}}
ol{list-style:none;padding:0;margin:0}li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px dashed #EEE}li:last-child{border:0}
.ic{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#F1EEFF;font-size:14px;flex:none}
li.ok .ic{background:#DCFCE7}li.run .ic{background:#FEF3C7;animation:p 1s infinite}li.err .ic{background:#FEE2E2}
@keyframes p{50%{transform:scale(1.15)}}
button{width:100%;border:0;border-radius:14px;padding:14px;font-size:17px;font-weight:700;background:#6D28D9;color:#fff;transition:transform .15s}
button:active{transform:scale(.97)}button:disabled{opacity:.5}
.result{border-radius:14px;padding:14px;margin-top:12px;display:none}.result.ok{display:block;background:#DCFCE7;color:#14532D}.result.err{display:block;background:#FEE2E2;color:#7F1D1D}
code{word-break:break-all;font-size:12px}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head><body><main>
<div class="card"><span class="badge">${testnet ? "TESTNET · Test-π" : "MAINNET · Pi thật"}</span>
<h1>Thử thanh toán Pi</h1><p class="muted">${name} — kiểm tra trọn luồng thanh toán ${amount} π. / One-tap Pi payment test.</p></div>
<div class="card"><ol id="steps">
<li data-k="login"><span class="ic">1</span><span>Đăng nhập Pi / Sign in</span></li>
<li data-k="create"><span class="ic">2</span><span>Tạo giao dịch ${amount} π / Create payment</span></li>
<li data-k="approve"><span class="ic">3</span><span>Máy chủ duyệt / Server approval</span></li>
<li data-k="complete"><span class="ic">4</span><span>Xác nhận trên blockchain / Confirmed</span></li>
</ol></div>
<button id="go">Bắt đầu thử / Start test</button>
<div id="res" class="result"></div>
<p class="muted" id="hint"></p>
</main>
<script>
(function(){
  var $=function(s){return document.querySelector(s)};
  function mark(k,st){var li=document.querySelector('li[data-k="'+k+'"]');if(!li)return;li.className=st;li.querySelector('.ic').textContent=st==='ok'?'✓':st==='err'?'!':'…';}
  function done(ok,html){var r=$('#res');r.className='result '+(ok?'ok':'err');r.innerHTML=html;$('#go').disabled=false;}
  if(!/PiBrowser/i.test(navigator.userAgent)&&!(window.PI_APP_CONFIG&&window.PI_APP_CONFIG.sandbox)){
    $('#hint').innerHTML='⚠️ Hãy mở trang này trong <b>Pi Browser</b> (trình duyệt thường không thanh toán được). Địa chỉ: <code>'+location.href+'</code>';
  }
  $('#go').onclick=function(){
    $('#go').disabled=true;$('#res').className='result';
    ['login','create','approve','complete'].forEach(function(k){var li=document.querySelector('li[data-k="'+k+'"]');li.className='';});
    mark('login','run');
    var origFetch=window.fetch;
    window.fetch=function(u,o){
      var s=String(u);
      if(s.indexOf('/payments/approve')>=0){mark('create','ok');mark('approve','run');}
      if(s.indexOf('/payments/complete')>=0){mark('approve','ok');mark('complete','run');}
      return origFetch.apply(this,arguments);
    };
    window.PiApp.login().then(function(u){
      mark('login','ok');mark('create','run');
      return window.PiApp.pay({amount:${amount},memo:'Thử thanh toán Pi App Factory',metadata:{factoryTest:true}});
    }).then(function(r){
      ['create','approve','complete'].forEach(function(k){mark(k,'ok')});
      done(true,'🎉 <b>Thanh toán thử thành công!</b><br>Quay lại Pi App Factory — bước kiểm tra đã được tự đánh dấu.<br><span class="muted">Payment test succeeded.</span><br><code>txid: '+(r.txid||'')+'</code>');
    }).catch(function(e){
      var cur=document.querySelector('li.run');if(cur)mark(cur.getAttribute('data-k'),'err');
      var m=(e&&e.message)||String(e);
      var tip=/hủy|cancel/i.test(m)?'Bạn đã huỷ giao dịch. Bấm thử lại khi sẵn sàng.':/API key|cấu hình/i.test(m)?'App chưa có API key: quay lại bước «Đăng ký app» trong Factory.':'Kiểm tra: app đã được Pi xác minh địa chỉ chưa, và ví Pi có đủ '+(${testnet ? "'Test-π'" : "'Pi'"})+'.';
      done(false,'❌ <b>Chưa thành công:</b> '+m.replace(/[<>&]/g,'')+'<br>'+tip);
    }).finally(function(){window.fetch=origFetch;});
  };
})();
</script></body></html>`;
  const html = injectRuntime(page, { hostSlug: host, network: app.network, sandbox: app.registration?.sandbox });
  return new Response(html, { headers: appHtmlHeaders() });
}
