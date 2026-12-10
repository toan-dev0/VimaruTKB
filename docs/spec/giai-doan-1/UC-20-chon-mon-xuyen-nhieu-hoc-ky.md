# UC-20: Chọn môn xuyên nhiều học kỳ

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/src/screens/SelectCourses.tsx, Planner.tsx, GroupPlanner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Giữ lựa chọn khi chuyển học kỳ/tab và khôi phục sau khi mở lại app |
| Dữ liệu | selected codes + map mã môn → học kỳ; localStorage theo regId |

## Phụ thuộc

- [UC-06 Chọn môn cần đăng ký](../giai-doan-2/UC-06-chon-mon-can-dang-ky.md)
- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)

Được dùng bởi: —

## Mô tả

Cho phép chọn môn từ nhiều học kỳ khác nhau để xếp chung một thời khóa biểu, không bị mất lựa chọn khi chuyển kỳ.

## Điều kiện trước

- UC-06/UC-07 xong.
- Có dữ liệu nhiều học kỳ.

## Luồng chính

1. Giữ nguyên môn đã chọn khi chuyển tab học kỳ.
2. Hiển thị dải Môn đã chọn kèm học kỳ và nút bỏ từng môn.
3. Tab học kỳ hiển thị số môn đã chọn; thể thao loại trừ trên toàn bộ học kỳ.
4. Planner tóm tắt số học kỳ đang chọn.
5. Tab nhóm giữ lựa chọn khi đổi học kỳ của từng tài khoản.
6. Giữ trạng thái tab đã mở (kết quả, ô bận, giảng viên) khi chuyển tab.
7. Khôi phục môn đã chọn, giảng viên, phương án đang xem sau khi mở lại app.

## Luồng thay thế / ngoại lệ

- Môn trùng mã giữa các kỳ: gộp một dòng, ghi nhiều học kỳ.
- Môn đã đạt/không đủ điều kiện vẫn bị khoá.
- Môn kỳ khác không có lớp trong đợt: báo chưa có lớp/không xếp được.
- Dữ liệu cục bộ bị xoá/hỏng: quay về lựa chọn mặc định an toàn.

## Tiêu chí nghiệm thu

- [ ] Chuyển học kỳ không làm mất môn đã chọn.
- [ ] Chọn được môn từ nhiều học kỳ trong cùng một lần xếp.
- [ ] Nhìn rõ môn nào thuộc học kỳ nào.
- [ ] Thể thao vẫn chỉ chọn một trên phạm vi tất cả học kỳ.
- [ ] Chuyển tab không mất kết quả/ô bận/giảng viên đang xem.
- [ ] Mở lại app khôi phục đúng môn đã chọn, giảng viên và phương án đang xem.
- [ ] Có test UI và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Giữ lựa chọn.
- [ ] Chọn thêm kỳ khác.
- [ ] Dải môn đã chọn.
- [ ] Planner tóm tắt.
- [ ] Thể thao xuyên kỳ.
- [ ] Giữ kết quả khi chuyển tab.
- [ ] Khôi phục sau khi mở lại app.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
