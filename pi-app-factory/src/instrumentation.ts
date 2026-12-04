// Chạy một lần khi máy chủ khởi động: nạp config để kiểm tra bí mật production ngay,
// thay vì chỉ lỗi ở request đầu tiên. Bí mật yếu => dừng tiến trình (systemd/deploy sẽ báo lỗi).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    await import("./lib/config");
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
