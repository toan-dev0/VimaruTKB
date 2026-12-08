# T-07: Làm mới dữ liệu & xử lý lỗi mạng/phiên hết hạn

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/vimaru` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Refresh; phát hiện hết phiên; retry có giới hạn |
| Dữ liệu | Cache + storage_state |

## Phụ thuộc

- [T-04 Mô hình dữ liệu chuẩn hoá & cache cục bộ](../giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md)

Được dùng bởi: UC-04

## Mô tả

Cơ chế làm mới dữ liệu; phát hiện phiên hết hạn để yêu cầu đăng nhập lại; retry có giới hạn; thông báo lỗi thân thiện.

## Điều kiện trước

- Có cache (T-04).

## Luồng chính

1. Làm mới: tải lại và cập nhật cache.
2. Phát hiện phiên hết hạn → yêu cầu đăng nhập lại.
3. Retry có giới hạn khi lỗi mạng; thông báo rõ.

## Luồng thay thế / ngoại lệ

- Mất mạng: giữ dữ liệu cũ + banner.

## Tiêu chí nghiệm thu

- [ ] Làm mới cập nhật cache.
- [ ] Phiên hết hạn được phát hiện.
- [ ] Lỗi mạng có thông báo + retry.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Làm mới.
- [ ] Phiên hết hạn.
- [ ] Lỗi mạng.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
