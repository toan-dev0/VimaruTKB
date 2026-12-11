# T-06: Bộ giải CSP thuần TypeScript

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/services/solver/` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Backtracking: biến=môn, giá trị=section; ràng buộc cứng + mục tiêu + sinh nghiệm |
| Dữ liệu | Course/Section/Block + blocked cells |

## Phụ thuộc

- [T-04 Mô hình dữ liệu chuẩn hoá & cache cục bộ](../giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md)
- [T-05 Tiện ích thời gian: tiết → sáng/chiều & parse lịch](../giai-doan-1/T-05-tien-ich-thoi-gian-tiet-sang-chieu.md)

Được dùng bởi: UC-07, UC-08

## Mô tả

Giải bài toán xếp lịch: mỗi môn chọn 1 section; ràng buộc cứng (đúng 1 lớp/môn, không trùng ô, cấm ô người dùng chặn, loại section đã đạt/không đủ ĐK, chọn 1 nhóm thể thao); tối ưu (ít ngày, ít tiết trống, tránh tiết 9–10); sinh nhiều nghiệm. Lớp đã đầy sinh viên vẫn được tính như lớp bình thường.

## Điều kiện trước

- Có dữ liệu section (T-04) và tiện ích thời gian (T-05).

## Luồng chính

1. Dựng biến x[môn][section]; tiền xử lý: loại section không hợp lệ hoặc dùng ô bị chặn.
2. Backtracking với kiểm tra trùng ô; ràng buộc nhóm thể thao chọn 1.
3. Chấm điểm mục tiêu và chọn nghiệm tốt nhất; hỗ trợ lấy nghiệm kế tiếp (nogood/randomize).
4. Trả nghiệm hoặc báo vô nghiệm kèm lý do gợi ý.

## Luồng thay thế / ngoại lệ

- Vô nghiệm: trả danh sách ràng buộc có thể nới (ô bị chặn, môn không có lớp hợp lệ).
- Quá nhiều môn: giới hạn thời gian, vẫn trả nghiệm tốt nhất tìm được.

## Tiêu chí nghiệm thu

- [ ] Trả nghiệm hợp lệ hoặc báo vô nghiệm rõ ràng.
- [ ] Mọi nghiệm tuân thủ 100% ràng buộc cứng.
- [ ] Bấm 'tạo khác' trả nghiệm chưa xuất hiện; hết nghiệm báo rõ.
- [ ] Chạy < 1 giây với dữ liệu HK thực tế (≤10 môn, ≤ ~60 section).
- [ ] Lớp đã đầy sinh viên vẫn được tính như lớp bình thường.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Ràng buộc trùng lịch.
- [ ] Ô người dùng chặn.
- [ ] Trường hợp vô nghiệm.
- [ ] Sinh nghiệm khác (nogood).
- [ ] Lớp đã đầy vẫn được tính.
- [ ] Hiệu năng.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
