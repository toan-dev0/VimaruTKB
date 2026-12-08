# UC-07: Tạo thời khóa biểu tự động

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/screens/Planner` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Nút 'Tạo thời khóa biểu'; gọi solver; hiển thị phương án |
| Dữ liệu | Môn chọn + blocked cells + sections |

## Phụ thuộc

- [T-06 Bộ giải CSP thuần TypeScript](T-06-bo-giai-csp-thuan-typescript.md)
- [UC-05 Lưới thời khóa biểu & tích ô nghỉ/bận](UC-05-luoi-thoi-khoa-bieu-va-o-nghi.md)
- [UC-06 Chọn môn cần đăng ký](UC-06-chon-mon-can-dang-ky.md)

Được dùng bởi: UC-08, UC-09

## Mô tả

Gửi môn đã chọn + ô bận cho bộ giải, nhận và hiển thị một phương án thời khóa biểu hợp lệ; nếu vô nghiệm thì thông báo và gợi ý nới ràng buộc.

## Điều kiện trước

- Đã chọn môn (UC-06), có ô bận (UC-05), solver sẵn sàng (T-06).

## Luồng chính

1. Thu thập input: môn chọn, blocked cells, sections.
2. Gọi solver, nhận nghiệm đầu tiên.
3. Hiển thị phương án (TKB + danh sách lớp kèm phòng/GV).
4. Lưu phương án hiện tại để so sánh khi 'tạo khác'.

## Luồng thay thế / ngoại lệ

- Vô nghiệm: hiển thị lý do và nút bỏ bớt ô bận/môn.

## Tiêu chí nghiệm thu

- [ ] Ra TKB hợp lệ (không trùng, tôn trọng ô bận).
- [ ] Vô nghiệm có thông báo + gợi ý.
- [ ] Hiển thị phòng và GV cho từng lớp.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Luồng chuẩn ra nghiệm.
- [ ] Vô nghiệm có thông báo.
- [ ] Hiển thị chi tiết lớp.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
