# T-03: Lớp automation & quản lý phiên

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/automation/` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Hàm mở trang ẩn/hiện, chờ selector, đọc DOM; lưu/khôi phục storage_state |
| Dữ liệu | storage_state (cookie) cục bộ |

## Phụ thuộc

- [T-01 Khung dự án Electron + TypeScript + React](T-01-khung-du-an-electron-typescript-react.md)

Được dùng bởi: UC-01, UC-02, UC-03, UC-10, T-07

## Mô tả

Bọc Chromium (cửa sổ ẩn hoặc hiện) để đăng nhập/đọc dữ liệu. Chỉ module Đăng ký (UC-10) được click nút Đăng ký sau khi người dùng xác nhận; không bấm Đổi lịch/Hủy. Quản lý cookie để tái dùng phiên.

## Điều kiện trước

- T-01 xong.
- Có Chromium (Electron có sẵn hoặc Chromium hệ thống).

## Luồng chính

1. Mở trang trong cửa sổ ẩn/hiện theo yêu cầu, chờ theo selector (không dùng networkidle vì Blazor giữ WebSocket).
2. Đọc DOM/text trả về cho service; chỉ module Đăng ký được click Đăng ký sau xác nhận.
3. Lưu storage_state (cookie) sau khi đăng nhập; khôi phục ở lần sau.
4. Đóng trang/giải phóng tài nguyên sau khi đọc xong.

## Luồng thay thế / ngoại lệ

- Blazor circuit đứt: reload trang và thử lại có giới hạn (vd 2 lần) rồi báo lỗi.
- Mất mạng: trả lỗi có kiểu để UI thông báo.

## Tiêu chí nghiệm thu

- [ ] Mở được trang và đọc được DOM theo selector.
- [ ] Không có lệnh click Đổi lịch/Hủy; click Đăng ký chỉ trong UC-10 sau xác nhận.
- [ ] Lưu và khôi phục được phiên qua storage_state.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Đọc dữ liệu khi có phiên hợp lệ.
- [ ] Khôi phục phiên không cần đăng nhập lại.
- [ ] Xử lý lỗi circuit/mạng có kiểm soát.
- [ ] Rà soát mã: click Đăng ký chỉ ở module có xác nhận; không click Đổi lịch/Hủy.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
