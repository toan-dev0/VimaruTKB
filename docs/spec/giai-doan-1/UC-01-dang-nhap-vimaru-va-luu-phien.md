# UC-01: Đăng nhập Vimaru (read-only) & lưu phiên

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/auth/, src/renderer/screens/Login` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Form đăng nhập; kiểm tra thành công; lưu storage_state |
| Dữ liệu | storage_state (không lưu mật khẩu) |

## Phụ thuộc

- [T-01 Khung dự án Electron + TypeScript + React](T-01-khung-du-an-electron-typescript-react.md)
- [T-03 Lớp automation read-only & quản lý phiên](T-03-lop-automation-read-only-va-phien.md)

Được dùng bởi: UC-02, UC-12

## Mô tả

Người dùng nhập mã sinh viên + mật khẩu; app đăng nhập `dktt.vimaru.edu.vn`, xác nhận vào được trang chính, lưu phiên để lần sau không nhập lại.

## Điều kiện trước

- Có kết nối tới dktt.vimaru.edu.vn.

## Luồng chính

1. Hiển thị form (Mã sinh viên, Mật khẩu).
2. Điền `#name`, `#password` và bấm nút ĐĂNG NHẬP.
3. Kiểm tra đăng nhập thành công (thấy menu/Đăng ký học phần).
4. Lưu storage_state; xoá mật khẩu khỏi bộ nhớ.

## Luồng thay thế / ngoại lệ

- Sai mật khẩu: báo lỗi, không lưu phiên.
- Tài khoản bị khoá hoặc trang đổi form: báo lỗi rõ ràng.

## Tiêu chí nghiệm thu

- [ ] Đăng nhập đúng → vào được trang chính và lưu phiên.
- [ ] Đăng nhập sai → thông báo lỗi, không lưu phiên.
- [ ] Mật khẩu không được ghi ra đĩa hay log.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Đăng nhập đúng và sai.
- [ ] Không lưu mật khẩu.
- [ ] Khôi phục phiên không cần nhập lại.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
