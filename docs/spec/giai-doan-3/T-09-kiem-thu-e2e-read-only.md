# T-09: Kiểm thử E2E read-only

| | |
| --- | --- |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Vị trí mã nguồn | `tests/e2e` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | E2E: login → scrape → solve → export với dữ liệu mẫu lưu sẵn |
| Dữ liệu | Fixture HTML/modal đã lưu |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)

Được dùng bởi: —

## Mô tả

Viết E2E chạy toàn luồng với dữ liệu mẫu lưu sẵn (không gọi mạng thật), đảm bảo app không thực hiện thao tác ghi lên tài khoản.

## Điều kiện trước

- UC-07 xong.
- Có fixture HTML/modal.

## Luồng chính

1. Nạp fixture thay cho mạng thật.
2. Chạy: login (giả) → scrape → solve → export.
3. Kiểm tra không có lệnh ghi và kết quả đúng.

## Luồng thay thế / ngoại lệ

- Phát hiện gọi mạng thật: đánh dấu fail.

## Tiêu chí nghiệm thu

- [ ] E2E xanh với fixture.
- [ ] Không gọi mạng thật.
- [ ] Không thao tác ghi.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] E2E luồng chính.
- [ ] Chặn mạng thật.
- [ ] Không ghi.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
