# UC-12: Cài đặt: nhớ đăng nhập & xoá dữ liệu cục bộ

| | |
| --- | --- |
| Phân hệ | E. Cài đặt (Settings) |
| Vị trí mã nguồn | `src/renderer/screens/Settings, src/main/store` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Bật/tắt nhớ đăng nhập (OS keyring); xoá cache/phiên |
| Dữ liệu | keyring + userData |

## Phụ thuộc

- [UC-01 Đăng nhập Vimaru (read-only) & lưu phiên](../giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md)

Được dùng bởi: —

## Mô tả

Bật/tắt 'nhớ đăng nhập' lưu qua OS keyring (Windows Credential Manager / Linux Secret Service); xoá sạch cache, phiên, mật khẩu đã lưu.

## Điều kiện trước

- UC-01 xong.

## Luồng chính

1. Bật/tắt nhớ đăng nhập.
2. Nếu bật: lưu qua OS keyring, không plaintext.
3. Nút 'Xoá dữ liệu cục bộ' xoá cache + phiên + mục keyring.

## Luồng thay thế / ngoại lệ

- Keyring không khả dụng: chỉ lưu phiên (cookie), không lưu mật khẩu.

## Tiêu chí nghiệm thu

- [ ] Bật/tắt nhớ đúng hành vi.
- [ ] Xoá sạch dữ liệu cục bộ.
- [ ] Không lưu mật khẩu plaintext.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Bật/tắt nhớ đăng nhập.
- [ ] Xoá dữ liệu.
- [ ] Không plaintext.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
