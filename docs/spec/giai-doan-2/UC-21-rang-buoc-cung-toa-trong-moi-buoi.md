# UC-21: Ràng buộc cùng tòa trong mỗi buổi sáng/chiều

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/services/solver, src/shared/courseGroups, manager/ipc, Planner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Không xếp môn không thể chất khác tòa trong cùng buổi; thể chất được đi cùng A/C |
| Dữ liệu | buildingOfRoom từ phòng thật; sportCourses theo nhóm môn |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-19 Thư viện khung giờ & tạo phương án khác không lặp bố cục](UC-19-thu-vien-khung-gio-va-phuong-an-khac.md)

Được dùng bởi: —

## Mô tả

Tránh việc trong cùng buổi sáng/chiều phải di chuyển giữa các tòa A/B/C; môn thể chất có ngoại lệ được đi cùng tòa A hoặc C.

## Điều kiện trước

- Solver/Planner đã có.
- Có tên phòng thật.

## Luồng chính

1. Trích tòa A/B/C từ phòng (312-A4, 204A4, 310-B5, 304C2).
2. Trong mỗi buổi sáng/chiều, các môn không thể chất phải cùng tòa.
3. Môn thể chất được đi cùng tòa A/C, không đi cùng B.
4. Tối đa một buổi thể chất trong cùng buổi.
5. Solver cá nhân và xếp lịch nhóm đều áp dụng; UI ghi rõ quy tắc.

## Luồng thay thế / ngoại lệ

- Tòa khác nhau nhưng khác buổi sáng/chiều: hợp lệ.
- Phòng không xác định tòa: bỏ qua ràng buộc cho lớp đó.
- Không có lịch thỏa: gợi ý chọn lớp cùng tòa.

## Tiêu chí nghiệm thu

- [ ] Không có hai môn không thể chất khác tòa trong cùng buổi.
- [ ] Thể chất + A/C hợp lệ; thể chất + B bị loại.
- [ ] Lịch 7 môn thật vẫn tạo được.
- [ ] Joint solver tôn trọng quy tắc.
- [ ] Có test unit/UI và ghi chú tài liệu.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Nhận diện tòa.
- [ ] Khác tòa cùng buổi bị loại.
- [ ] Cùng tòa/khác buổi hợp lệ.
- [ ] Ngoại lệ thể chất.
- [ ] Real 7 môn.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
