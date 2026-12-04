## Skill: ecommerce-basic
- Trang chủ: hero, danh mục, sản phẩm nổi bật.
- Danh sách sản phẩm lấy từ mảng `PRODUCTS` (id, name, description, pricePi, emoji hoặc màu nền minh họa) — dùng đúng sản phẩm trong Blueprint.
- Giỏ hàng lưu localStorage; trang giỏ: tăng/giảm/xóa, tổng tiền (π, 2 chữ số thập phân tối đa 7).
- Thanh toán: yêu cầu PiApp.login() trước, sau đó PiApp.pay({amount: tổng, memo: "Đơn hàng <mã>", metadata:{orderId, items}}).
- Thành công: lưu đơn vào localStorage "orders", hiện trang "Đơn hàng của tôi" có txid.
- Không bán hàng cấm, không quy đổi Pi sang tiền pháp định.
