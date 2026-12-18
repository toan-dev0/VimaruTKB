# UC-13: Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản

| | |
| --- | --- |
| Phân hệ | F. Học chung (Group planner) |
| Vị trí mã nguồn | `src/main/accounts, src/services/joint, src/renderer/src/screens/GroupPlanner.tsx` |
| Tác nhân | Nhóm sinh viên |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | Tab Học chung: tài khoản lưu trên máy, chọn môn/ô bận, GV chung, xếp lịch, mở đăng ký, lưu kết quả, xuất ảnh/phiếu |
| Dữ liệu | Metadata + cache + cookie phiên từng tài khoản trên đĩa, ô bận riêng, GV chung theo môn chung, groupPlan trong uiState |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](../giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)

Được dùng bởi: —

## Mô tả

Cho phép thêm nhiều tài khoản Vimaru, chọn môn và ô bận cho từng người, rồi xếp lịch chung sao cho mọi người có thời khóa biểu hợp lệ và tối đa số môn được học cùng lớp.

## Điều kiện trước

- UC-07, UC-09 xong.
- Mỗi tài khoản đăng nhập read-only và tải được chương trình.

## Luồng chính

1. Đăng nhập tài khoản hiện tại và thêm tài khoản khác bằng mã sinh viên/mật khẩu.
2. Khi thêm tài khoản, hiển thị trạng thái đang đăng nhập / đang đợi / vị trí hàng đợi.
3. Thêm tài khoản trả về ngay khi có tên/chương trình; lớp/GV tải nền, ưu tiên học kỳ hiện tại.
4. Heartbeat giữ phiên: tự bấm 'Tiếp tục phiên' khi web cảnh báo sắp hết hạn.
5. Hệ thống lấy tên, chương trình học kỳ và danh sách lớp của từng tài khoản (read-only).
6. Lưu metadata + cache chương trình/lớp + cookie phiên của từng tài khoản (không lưu mật khẩu) để mở lại app vẫn còn và tiếp tục đăng ký được.
7. Lưu kết quả xếp lịch nhóm (môn chung, lớp, giảng viên, TKB từng người) và khôi phục khi cấu hình không đổi.
8. Với mỗi người: chọn môn cần xếp và tích ô bận/không muốn học.
9. Môn từ 2 thành viên trở lên dùng chung một bảng chọn GV; thay đổi áp dụng cho tất cả.
10. Bấm Xếp lịch chung: bộ giải tạo một thời khóa biểu hợp lệ cho từng người.
11. Tối ưu để tối đa số môn mọi người học cùng lớp; hiển thị môn chung.
12. TKB từng thành viên hiển thị ngay trong thẻ tài khoản của người đó, không tạo bảng riêng bên dưới.
13. Sau khi xếp lịch, mỗi thẻ có tab Thời khóa biểu / Ô bận để vẫn sửa được ngày bận.
14. Từng thành viên có thể xuất ảnh TKB, phiếu Excel/văn bản và .ics như tab cá nhân.
15. Từng thành viên có nút mở trang đăng ký Vimaru và nút Đăng ký (xác nhận trước); lớp có TH chỉ bấm lớp TH.
16. Đổi lớp cùng khung giờ: các bạn đang học cùng lớp cũ cũng đổi sang lớp mới; danh sách môn chung tính lại ngay.

## Luồng thay thế / ngoại lệ

- Một tài khoản không có lịch hợp lệ: báo rõ người/môn và gợi ý nới ô bận hoặc bỏ môn.
- Tài khoản hết phiên: dùng dữ liệu đã lưu; muốn cập nhật thì xoá tài khoản rồi thêm lại.
- Thêm tài khoản trùng: dùng lại tài khoản đã có trong nhóm.
- Cấu hình nhóm thay đổi: kết quả cũ không khôi phục, cần xếp lịch lại.

## Tiêu chí nghiệm thu

- [ ] Thêm được nhiều tài khoản, lấy đúng tên và môn học.
- [ ] Tài khoản Học chung và dữ liệu chương trình/lớp của họ còn sau khi mở lại app.
- [ ] Hiển thị được hàng đợi khi thêm tài khoản.
- [ ] Thêm tài khoản trả về trước khi tải hết lớp; app vẫn thao tác được.
- [ ] Heartbeat giữ phiên qua cảnh báo sắp hết hạn.
- [ ] Kết quả xếp lịch nhóm được khôi phục khi cấu hình không đổi.
- [ ] Chọn môn/ô bận riêng cho từng người.
- [ ] Mọi người nhận TKB hợp lệ, không trùng lịch/ô bận.
- [ ] Số môn học chung được tối đa hoá và hiển thị rõ.
- [ ] Môn học chung dùng chung một bộ chọn GV cho cả nhóm.
- [ ] TKB từng thành viên hiển thị ngay trong thẻ tài khoản.
- [ ] Sau khi xếp lịch vẫn chuyển sang Ô bận để sửa được ngày bận.
- [ ] Xuất được ảnh/phiếu/.ics cho từng thành viên; ảnh không chứa ô bận.
- [ ] Mở được trang đăng ký của từng thành viên trong cửa sổ app.
- [ ] Đăng ký đúng lớp của từng thành viên sau khi xác nhận.
- [ ] Đổi lớp cùng khung giờ đồng bộ cho các bạn đang học cùng lớp; số môn chung cập nhật đúng.
- [ ] Không lưu mật khẩu; chỉ bấm Đăng ký khi xác nhận, không bấm Đổi lịch/Hủy.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Thêm 2 tài khoản.
- [ ] Hàng đợi khi thêm tài khoản.
- [ ] Thêm tài khoản trả về trước khi tải hết lớp.
- [ ] Heartbeat giữ phiên qua cảnh báo idle.
- [ ] Mở trang đăng ký theo tài khoản nhóm.
- [ ] Đăng ký lớp của thành viên.
- [ ] Ô bận riêng.
- [ ] Tối ưu môn chung.
- [ ] Vô nghiệm báo rõ.
- [ ] Xuất ảnh/phiếu từng người.
- [ ] GV chung cho môn chung.
- [ ] TKB hiển thị trong thẻ tài khoản.
- [ ] Sửa ô bận sau khi xếp lịch.
- [ ] Khôi phục tài khoản nhóm sau khi mở lại.
- [ ] Khôi phục kết quả xếp lịch nhóm.
- [ ] Đổi lớp cùng khung giờ đồng bộ.
- [ ] Không lưu mật khẩu.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
