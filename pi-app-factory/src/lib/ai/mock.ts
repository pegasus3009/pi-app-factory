// AI giả lập (AI_MOCK=true) để chạy thử toàn bộ pipeline mà không tốn chi phí AI.
export function mockGenerate(stage: string, prompt: string): string {
  if (stage === "listing") {
    return JSON.stringify({
      nameEn: "Demo Pi App",
      taglineEn: "Do more with Pi, simply",
      descShortEn: "A simple demo app for Pioneers.",
      descLongEn: "Demo Pi App helps Pioneers try a simple service and pay with Pi securely inside Pi Browser.",
      category: "Utilities",
      keywords: ["pi", "demo", "utility"],
      logoSvg: "<svg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'><rect width='512' height='512' rx='112' fill='#6D28D9'/><circle cx='256' cy='256' r='120' fill='#F5B300'/><script>alert(1)</script></svg>",
      demoScript: "0:00–0:20 Màn hình chào / Welcome screen\n0:20–1:00 Đăng nhập Pi / Pi login\n1:00–2:00 Thanh toán Test-π / Test-π payment",
    });
  }
  if (stage === "policy_redirect") {
    return JSON.stringify({
      alternatives: [
        { title: "Học xác suất vui", direction: "Website giáo dục giải thích xác suất bằng mini quiz và mô phỏng. Người dùng ủng hộ Pi để mở thêm bài học.", why: "Nội dung giáo dục, không có giải thưởng." },
        { title: "Tra cứu thống kê", direction: "Công cụ thống kê và biểu đồ dữ liệu công khai cho người học toán. Thanh toán Pi cho gói nâng cao.", why: "Chỉ cung cấp thông tin." },
      ],
    });
  }
  if (stage === "analyze") {
    const name = prompt.match(/Domain \.pi: (\S+)/)?.[1]?.replace(/\.pi$/, "") ?? "Demo";
    return JSON.stringify({
      appName: `${name[0].toUpperCase()}${name.slice(1)} Shop`,
      tagline: "Mua sắm nhanh bằng Pi",
      goal: "Bán sản phẩm nhỏ và nhận thanh toán Pi",
      audience: "Pioneer tại Việt Nam",
      features: ["Danh mục sản phẩm", "Giỏ hàng", "Thanh toán Pi", "Đơn hàng của tôi"],
      piUsage: "Thanh toán đơn hàng bằng Pi",
      language: "vi",
      style: "Tối giản, màu tím",
      suggestedSkills: ["ecommerce-basic"],
      domainProfile: { keywords: [name], industry: "Bán lẻ", concepts: [{ name: "Cửa hàng", description: "Bán hàng nhận Pi" }] },
      policy: { allowed: true, reasons: [] },
    });
  }
  if (stage === "blueprint") {
    return JSON.stringify({
      pages: [
        { id: "home", title: "Trang chủ", purpose: "Giới thiệu & sản phẩm" },
        { id: "cart", title: "Giỏ hàng", purpose: "Thanh toán" },
      ],
      products: [
        { id: "p1", name: "Cà phê hạt 250g", description: "Arabica Đà Lạt", pricePi: 0.5 },
        { id: "p2", name: "Cà phê phin", description: "Bộ phin nhôm", pricePi: 0.2 },
      ],
      paymentFlows: ["Thanh toán giỏ hàng qua PiApp.pay"],
      colors: { primary: "#6d28d9", background: "#faf5ff", text: "#1f1033" },
    });
  }
  const instruction = prompt.match(/Yêu cầu chỉnh sửa: (.+)/)?.[1] ?? "";
  return `${stage === "edit" ? `TÓM TẮT: ${instruction}\n` : ""}\`\`\`html
<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Demo Shop</title>
<style>body{font-family:system-ui;margin:0;background:#faf5ff;color:#1f1033}header,main,footer{padding:16px}button{background:#6d28d9;color:#fff;border:0;border-radius:10px;padding:10px 14px}.card{background:#fff;border-radius:12px;padding:12px;margin:8px 0}</style>
</head><body>
<header><b>Demo Shop</b> <span id="who"></span> <button id="login">Đăng nhập với Pi</button></header>
<main>
<div class="card"><b>Cà phê hạt 250g</b> — 0.5 π <button onclick="buy(0.5,'Cà phê hạt')">Mua</button></div>
<div class="card"><b>Cà phê phin</b> — 0.2 π <button onclick="buy(0.2,'Cà phê phin')">Mua</button></div>
<p id="msg"></p>${instruction ? `<p>${instruction.replace(/</g, "&lt;")}</p>` : ""}
</main>
<footer><a href="#terms">Điều khoản sử dụng</a> · <a href="#privacy">Chính sách bảo mật</a>
<section id="terms"><h3>Điều khoản sử dụng</h3><p>Bản nháp.</p></section>
<section id="privacy"><h3>Chính sách bảo mật</h3><p>Bản nháp.</p></section></footer>
<script>
document.getElementById('login').onclick=async()=>{const u=await PiApp.login();document.getElementById('who').textContent='@'+u.username};
async function buy(amount,name){try{const r=await PiApp.pay({amount,memo:'Mua '+name,metadata:{name}});document.getElementById('msg').textContent='Đã thanh toán! txid: '+r.txid}catch(e){document.getElementById('msg').textContent=e.message}}
</script>
</body></html>
\`\`\``;
}
