# UC-14: Chọn giáo viên mong muốn / không mong muốn khi xếp lịch

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/shared/teacherPrefs.ts, src/services/solver, src/services/joint, src/renderer/src/screens/Planner.tsx, GroupPlanner.tsx` |
| Tác nhân | Sinh viên / nhóm |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | Bảng chọn GV theo từng môn; bảng GV chung cho môn học chung; teacherPreferences trong solve/joint |
| Dữ liệu | Danh sách GV lấy từ lớp học phần; prefer/avoid theo môn, cá nhân hoặc dùng chung cho môn chung |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-13 Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản](UC-13-hoc-chung-nhieu-tai-khoan.md)

Được dùng bởi: —

## Mô tả

Cho phép chọn giáo viên mong muốn hoặc không mong muốn cho từng môn, rồi đưa ràng buộc này vào bộ giải cá nhân và bộ giải học chung.

## Điều kiện trước

- UC-07 và UC-13 xong.
- Có dữ liệu lớp học phần kèm giảng viên.

## Luồng chính

1. Tải danh sách giáo viên của các môn đã chọn (từ cache hoặc modal read-only).
2. Với mỗi môn, người dùng chọn GV mong muốn / không mong muốn.
3. Bộ giải loại lớp có GV không mong muốn; ưu tiên lớp có GV mong muốn.
4. Trong tab Học chung, môn từ 2 thành viên trở lên gộp vào một bảng chọn GV chung.
5. Lựa chọn GV chung được áp dụng cho mọi thành viên đang chọn môn đó.
6. Hiển thị TKB và bảng chi tiết kèm GV đã chọn.

## Luồng thay thế / ngoại lệ

- GV không mong muốn làm vô nghiệm: báo rõ và gợi ý bỏ lựa chọn đó.
- Không tải được danh sách GV: báo lỗi, vẫn xếp lịch không ưu tiên GV.
- GV mong muốn không có lịch phù hợp: dùng lớp khác, ghi rõ trong kết quả.

## Tiêu chí nghiệm thu

- [ ] Chọn được GV mong muốn/không mong muốn theo từng môn.
- [ ] Lớp có GV không mong muốn không xuất hiện trong TKB nếu còn phương án.
- [ ] GV mong muốn được ưu tiên khi không vi phạm ràng buộc.
- [ ] Học chung vẫn tối ưu môn chung và tôn trọng lựa chọn GV.
- [ ] Môn học chung dùng chung một bộ chọn GV, không chọn lệch giữa các thành viên.
- [ ] Có test unit/UI và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Ẩn GV bị tránh.
- [ ] Ưu tiên GV mong muốn.
- [ ] Vô nghiệm do GV bị tránh.
- [ ] UI chọn GV.
- [ ] Joint tôn trọng prefer/avoid.
- [ ] GV chung áp dụng cho mọi thành viên môn chung.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
