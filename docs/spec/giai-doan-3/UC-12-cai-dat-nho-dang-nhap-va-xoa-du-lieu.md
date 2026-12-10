# UC-12: Cài đặt: nhớ đăng nhập & xoá dữ liệu cục bộ

| | |
| --- | --- |
| Phân hệ | E. Cài đặt (Settings) |
| Vị trí mã nguồn | `src/renderer/screens/Settings, src/main/store` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Bật/tắt nhớ đăng nhập (OS keyring); nút Đăng xuất; xoá cache/phiên |
| Dữ liệu | keyring + userData |

## Phụ thuộc

- [UC-01 Đăng nhập Vimaru (read-only) & quản lý phiên tạm](../giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md)

Được dùng bởi: —

## Mô tả

Bật/tắt 'nhớ đăng nhập' lưu qua OS keyring (Windows Credential Manager / Linux Secret Service); có nút Đăng xuất rõ ràng; xoá sạch cache, phiên, mật khẩu đã lưu.

## Điều kiện trước

- UC-01 xong.

## Luồng chính

1. Bật/tắt nhớ đăng nhập.
2. Nếu bật: lưu qua OS keyring, không plaintext.
3. Nút 'Đăng xuất' đăng xuất Vimaru, xoá phiên và quay lại màn hình đăng nhập; giữ dữ liệu đã tải.
4. Nút 'Xoá dữ liệu cục bộ' xoá cache + phiên + mục keyring.

## Luồng thay thế / ngoại lệ

- Keyring không khả dụng: chỉ lưu phiên (cookie), không lưu mật khẩu.
- Đăng xuất khi mất mạng: vẫn xoá phiên cục bộ và về màn hình đăng nhập.

## Tiêu chí nghiệm thu

- [ ] Bật/tắt nhớ đúng hành vi.
- [ ] Có nút Đăng xuất và đăng xuất được tài khoản hiện tại.
- [ ] Đăng xuất giữ nguyên dữ liệu đã tải.
- [ ] Xoá sạch dữ liệu cục bộ.
- [ ] Không lưu mật khẩu plaintext.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Bật/tắt nhớ đăng nhập.
- [ ] Nút Đăng xuất.
- [ ] Xoá dữ liệu.
- [ ] Không plaintext.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
