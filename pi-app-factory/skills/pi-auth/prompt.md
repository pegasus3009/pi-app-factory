## Skill: pi-auth
- Dùng `await PiApp.login()` (trả về {username}) khi người dùng bấm "Đăng nhập với Pi" hoặc trước khi thanh toán.
- Hiển thị `PiApp.user?.username` ở header sau khi đăng nhập.
- Nếu `PiApp.isPiBrowser()` là false: hiện banner nhẹ "Hãy mở app trong Pi Browser để đăng nhập và thanh toán".
