## Skill: pi-payment-u2a
- Gọi `const r = await PiApp.pay({ amount, memo, metadata })`; r = { status: "completed", paymentId, txid } hoặc ném lỗi (người dùng hủy/ lỗi).
- Luôn try/catch, hiện thông báo thân thiện khi hủy hoặc lỗi; nút thanh toán bị vô hiệu khi đang xử lý.
- KHÔNG tự viết lời gọi Pi.createPayment hay gọi API server — runtime đã lo phần approve/complete phía server.
