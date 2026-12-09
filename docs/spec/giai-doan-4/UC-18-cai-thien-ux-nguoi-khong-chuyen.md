# UC-18: Cải thiện UX/UI cho người không chuyên công nghệ

| | |
| --- | --- |
| Phân hệ | H. Trải nghiệm người dùng |
| Vị trí mã nguồn | `Login.tsx, App.tsx, Semester.tsx, SelectCourses.tsx, Planner.tsx, GroupPlanner.tsx, Settings.tsx, ResultView.tsx` |
| Tác nhân | Người dùng phổ thông |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | Nhãn tab rõ nghĩa, màn hình đăng nhập giải thích tài khoản dktt, hướng dẫn nhanh, nhãn xuất file dễ hiểu |
| Dữ liệu | Không thêm dữ liệu; chỉ cải thiện text/hướng dẫn |

## Phụ thuộc

- [UC-01 Đăng nhập Vimaru (read-only) & lưu phiên](../giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md)
- [UC-04 Màn hình dữ liệu kỳ học (danh sách môn + trạng thái)](../giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md)
- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-13 Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản](UC-13-hoc-chung-nhieu-tai-khoan.md)
- [UC-16 Thanh ủng hộ và nhắc ủng hộ không gây khó chịu](UC-16-thanh-ung-ho-va-nhac-donate.md)

Được dùng bởi: —

## Mô tả

Rà soát toàn bộ giao diện để người không chuyên hiểu rõ đang đăng nhập vào đâu, cần làm gì tiếp theo, các nút xuất file dùng để làm gì và dữ liệu được bảo vệ thế nào.

## Điều kiện trước

- Các màn hình chức năng đã có.
- Glossary thuật ngữ đã thống nhất.

## Luồng chính

1. Đăng nhập: nêu rõ tài khoản dktt.vimaru.edu.vn, cam kết bảo mật, hiện/ẩn mật khẩu.
2. Đổi nhãn tab sang Môn học của tôi, Chọn môn đăng ký, Xếp thời khóa biểu, Xếp lịch nhóm.
3. Giải thích trạng thái môn, môn bị khoá, thời gian bận và chọn giảng viên không bắt buộc.
4. Nhãn xuất file nêu mục đích: Excel (CSV), văn bản, lịch (.ics), ảnh.
5. Thêm Hướng dẫn nhanh trong Cài đặt và ghi chú tài khoản nhóm chỉ dùng trong phiên.

## Luồng thay thế / ngoại lệ

- Người dùng không hiểu thuật ngữ kỹ thuật: thay bằng câu mô tả ngắn.
- Màn hình hẹp: nhãn tab/nút co giãn, không tràn.

## Tiêu chí nghiệm thu

- [ ] Người mới hiểu cần đăng nhập bằng tài khoản nào và dữ liệu được xử lý ra sao.
- [ ] Luồng 3 bước được giải thích rõ trong app.
- [ ] Các nút xuất file có nhãn nêu mục đích sử dụng.
- [ ] Có Hướng dẫn nhanh trong Cài đặt.
- [ ] Không thay đổi logic xếp lịch; test/UI/E2E vẫn xanh.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Login có domain/cam kết.
- [ ] Tab nhãn mới.
- [ ] Hướng dẫn nhanh.
- [ ] Nhãn xuất file.
- [ ] E2E luồng chính.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
