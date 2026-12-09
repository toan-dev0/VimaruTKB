# UC-21: Đổi tòa cần tiết nghỉ trong mỗi buổi sáng/chiều

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/services/solver, src/shared/courseGroups, manager/ipc, Planner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Tòa cụ thể A1/A6/B1/B2/C1/C2; đổi tòa phải có tiết nghỉ; thể chất tối đa 1 buổi, A/C |
| Dữ liệu | buildingOfRoom trả mã tòa cụ thể; sportCourses theo nhóm môn |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-19 Thư viện khung giờ & tạo phương án khác không lặp bố cục](UC-19-thu-vien-khung-gio-va-phuong-an-khac.md)

Được dùng bởi: —

## Mô tả

Trong mỗi buổi sáng/chiều, hai lớp liền kề phải cùng tòa; được đổi sang tòa khác nếu có ít nhất một tiết nghỉ. Tòa dùng mã cụ thể A1, A6, B1, B2, C1, C2…; thể chất tối đa một buổi, không liền kề B, ưu tiên tiết nghỉ khi gần A/C.

## Điều kiện trước

- Solver/Planner đã có.
- Có tên phòng thật.

## Luồng chính

1. Trích mã tòa cụ thể từ phòng (A4, A3, B5, C2, ...).
2. Hai lớp liền kề trong cùng buổi phải cùng tòa.
3. Đổi tòa chỉ hợp lệ khi có ít nhất một tiết nghỉ giữa hai lớp.
4. Thể chất tối đa một buổi; không liền kề tòa B, nhưng có tiết nghỉ thì được.
5. Thể chất liền kề tòa A/C hợp lệ nhưng được ưu tiên phương án có tiết nghỉ.
6. Solver cá nhân và xếp lịch nhóm đều áp dụng; UI ghi rõ quy tắc.

## Luồng thay thế / ngoại lệ

- Tòa khác nhau nhưng khác buổi sáng/chiều: hợp lệ.
- Phòng không xác định tòa: bỏ qua ràng buộc cho lớp đó.
- Không có lịch thỏa: gợi ý chọn lớp cùng tòa.

## Tiêu chí nghiệm thu

- [ ] Không có hai lớp liền kề khác tòa trong cùng buổi.
- [ ] Đổi tòa có tiết nghỉ hợp lệ; đổi tòa liền kề bị loại.
- [ ] Thể chất + A/C hợp lệ; thể chất + B chỉ hợp lệ khi có tiết nghỉ.
- [ ] Thể chất gần A/C ưu tiên có tiết nghỉ.
- [ ] Lịch 7 môn thật vẫn tạo được.
- [ ] Joint solver tôn trọng quy tắc.
- [ ] Có test unit/UI và ghi chú tài liệu.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Mã tòa cụ thể.
- [ ] Liền kề khác tòa bị loại.
- [ ] Đổi tòa có tiết nghỉ hợp lệ.
- [ ] Thể chất với B cần tiết nghỉ.
- [ ] Thể chất A/C ưu tiên tiết nghỉ.
- [ ] Real 7 môn.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
