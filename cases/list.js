// Danh sách vụ án có trên web. Thêm vụ mới: thêm mã vào mảng dưới (tools/make_case.py tự làm việc này).
// Vụ đầu tiên là vụ mặc định trên trang chủ.
window.KBS_CASE_LIST = ["dem-khong-ai-nho", "hoa-su-p2", "di-chuc-duoi-day-ly"];
window.KBS_CASE_VER = "1796913576";
window.KBS_CASE_LIST.forEach(function (id) {
  document.write('<script src="cases/' + id + '.js?v=' + (window.KBS_CASE_VER || "1") + '"><\/script>');
});
// vụ có mật khẩu: giải mã (nếu máy này đã mở) hoặc hỏi mật khẩu. Phải chạy sau các file vụ án.
document.write('<script src="cases/unlock.js?v=' + (window.KBS_CASE_VER || "1") + '"><\/script>');
