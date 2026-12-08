# UC-05: Lưới thời khóa biểu & tích ô nghỉ/bận

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/components/TimetableGrid` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Lưới Thứ 2..7 × tiết 1..10, vạch sáng/chiều; toggle ô bận |
| Dữ liệu | blocked cells (lưu cục bộ) |

## Phụ thuộc

- [UC-04 Màn hình dữ liệu kỳ học (danh sách môn + trạng thái)](../giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md)

Được dùng bởi: UC-07

## Mô tả

Lưới thời khóa biểu trực quan; người dùng chạm vào ô (thứ/tiết) để đánh dấu bận/nghỉ. Lưu lại các ô bận để dùng khi giải.

## Điều kiện trước

- Có dữ liệu kỳ học (UC-04).

## Luồng chính

1. Vẽ lưới cột Thứ 2..7, dòng tiết 1..10, vạch phân cách giữa tiết 5 và 6.
2. Chạm ô để bật/tắt 'bận' (đổi màu).
3. Lưu blocked cells và khôi phục khi mở lại.

## Luồng thay thế / ngoại lệ

- Xoá nhanh: nút 'bỏ chọn tất cả'.

## Tiêu chí nghiệm thu

- [ ] Lưới hiển thị đúng thứ/tiết và sáng/chiều.
- [ ] Toggle ô bận và lưu lại được.
- [ ] Hiển thị được các lớp đã xếp (khi có).

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Toggle ô bận.
- [ ] Lưu/khôi phục blocked cells.
- [ ] Render đúng thứ/tiết.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
