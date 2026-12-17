# UC-01: Đăng nhập Vimaru (read-only) & quản lý phiên tạm

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/auth/, src/renderer/screens/Login` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Form đăng nhập; kiểm tra thành công; lưu storage_state tạm |
| Dữ liệu | storage_state (không lưu mật khẩu) |

## Phụ thuộc

- [T-01 Khung dự án Electron + TypeScript + React](T-01-khung-du-an-electron-typescript-react.md)
- [T-03 Lớp automation read-only & quản lý phiên](T-03-lop-automation-read-only-va-phien.md)

Được dùng bởi: UC-02, UC-12, UC-15

## Mô tả

Người dùng nhập mã sinh viên + mật khẩu; app đăng nhập `dktt.vimaru.edu.vn`, xác nhận vào được trang chính, lưu phiên để tải dữ liệu. Nếu web có phòng chờ, app hiển thị đang đợi và số thứ tự cho đến khi được vào. App giữ phiên để xếp lịch và tự đăng ký; chỉ đăng xuất khi người dùng bấm Đăng xuất (UC-12) hoặc phiên hết hạn.

## Điều kiện trước

- Có kết nối tới dktt.vimaru.edu.vn.

## Luồng chính

1. Hiển thị form (Mã sinh viên, Mật khẩu).
2. Nếu gặp trang chờ (admission), hiển thị trạng thái, vị trí hàng đợi và tự chờ đến khi được vào.
3. Hiển thị 'đang đăng nhập' trong lúc gửi thông tin.
4. Điền `#name`, `#password` và bấm nút ĐĂNG NHẬP.
5. Kiểm tra đăng nhập thành công (thấy menu/Đăng ký học phần).
6. Lưu storage_state; xoá mật khẩu khỏi bộ nhớ.

## Luồng thay thế / ngoại lệ

- Sai mật khẩu: báo lỗi, không lưu phiên.
- Tài khoản bị khoá hoặc trang đổi form: báo lỗi rõ ràng.
- Hàng đợi quá lâu: báo hết thời gian chờ, cho thử lại.

## Tiêu chí nghiệm thu

- [ ] Đăng nhập đúng → vào được trang chính và lưu phiên tạm.
- [ ] Đăng nhập sai → thông báo lỗi, không lưu phiên.
- [ ] Phiên được giữ để xếp lịch/tự đăng ký; chỉ xoá khi bấm Đăng xuất (UC-12).
- [ ] Hiển thị được đang đăng nhập / đang đợi / vị trí hàng đợi.
- [ ] Mật khẩu không được ghi ra đĩa hay log.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Đăng nhập đúng và sai.
- [ ] Không lưu mật khẩu.
- [ ] Khôi phục phiên tạm để tải dữ liệu.
- [ ] Giữ phiên để xếp lịch/tự đăng ký.
- [ ] Báo vị trí hàng đợi.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
