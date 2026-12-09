<!-- Sinh tự động bằng docs/_nguon/build_docs.mjs. Không sửa tay. -->

# Spec theo task – VIMARU TKB

Vimaru TKB – app desktop lập thời khóa biểu đăng ký học phần (read-only). Mỗi task một file, sinh từ `docs/_nguon/data.mjs`. Đây là chỗ dev đọc ở bước B2 của [WORKFLOW.md](../WORKFLOW.md).

Bảng xếp theo thứ tự phụ thuộc: làm từ trên xuống; task chỉ bắt đầu khi các task nó phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành".

Phân hệ: A. Nền tảng · B. Đọc dữ liệu Vimaru · C. Lập thời khóa biểu · D. Xuất & phát hành · E. Cài đặt.

| # | Mã | Tên | Đợt | Phân hệ | Loại | Phụ thuộc |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [T-01](giai-doan-1/T-01-khung-du-an-electron-typescript-react.md) | Khung dự án Electron + TypeScript + React | 1 | A | MỚI | — |
| 2 | [T-02](giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md) | Cấu hình đóng gói electron-builder (Windows, Linux) | 1 | A | MỚI | [T-01](giai-doan-1/T-01-khung-du-an-electron-typescript-react.md) |
| 3 | [T-03](giai-doan-1/T-03-lop-automation-read-only-va-phien.md) | Lớp automation read-only & quản lý phiên | 1 | B | MỚI | [T-01](giai-doan-1/T-01-khung-du-an-electron-typescript-react.md) |
| 4 | [UC-01](giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md) | Đăng nhập Vimaru (read-only) & lưu phiên | 1 | B | MỚI | [T-01](giai-doan-1/T-01-khung-du-an-electron-typescript-react.md), [T-03](giai-doan-1/T-03-lop-automation-read-only-va-phien.md) |
| 5 | [UC-02](giai-doan-1/UC-02-phat-hien-dot-va-tai-chuong-trinh-hoc-ky.md) | Phát hiện đợt đăng ký & tải chương trình đào tạo theo học kỳ | 1 | B | MỚI | [UC-01](giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md) |
| 6 | [UC-03](giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md) | Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle) | 1 | B | MỚI | [UC-02](giai-doan-1/UC-02-phat-hien-dot-va-tai-chuong-trinh-hoc-ky.md) |
| 7 | [T-04](giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md) | Mô hình dữ liệu chuẩn hoá & cache cục bộ | 1 | B | MỚI | [UC-02](giai-doan-1/UC-02-phat-hien-dot-va-tai-chuong-trinh-hoc-ky.md), [UC-03](giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md) |
| 8 | [T-05](giai-doan-1/T-05-tien-ich-thoi-gian-tiet-sang-chieu.md) | Tiện ích thời gian: tiết → sáng/chiều & parse lịch | 1 | B | MỚI | [UC-03](giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md) |
| 9 | [UC-04](giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md) | Màn hình dữ liệu kỳ học (danh sách môn + trạng thái) | 1 | B | MỚI | [T-04](giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md) |
| 10 | [T-06](giai-doan-2/T-06-bo-giai-csp-thuan-typescript.md) | Bộ giải CSP thuần TypeScript | 2 | C | MỚI | [T-04](giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md), [T-05](giai-doan-1/T-05-tien-ich-thoi-gian-tiet-sang-chieu.md) |
| 11 | [UC-05](giai-doan-2/UC-05-luoi-thoi-khoa-bieu-va-o-nghi.md) | Lưới thời khóa biểu & tích ô nghỉ/bận | 2 | C | MỚI | [UC-04](giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md) |
| 12 | [UC-06](giai-doan-2/UC-06-chon-mon-can-dang-ky.md) | Chọn môn cần đăng ký | 2 | C | MỚI | [UC-04](giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md) |
| 13 | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) | Tạo thời khóa biểu tự động | 2 | C | MỚI | [T-06](giai-doan-2/T-06-bo-giai-csp-thuan-typescript.md), [UC-05](giai-doan-2/UC-05-luoi-thoi-khoa-bieu-va-o-nghi.md), [UC-06](giai-doan-2/UC-06-chon-mon-can-dang-ky.md) |
| 14 | [UC-08](giai-doan-2/UC-08-sinh-phuong-an-thoi-khoa-bieu-khac.md) | Sinh phương án thời khóa biểu khác | 2 | C | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) |
| 15 | [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md) | Hiển thị kết quả thời khóa biểu (tuần, phòng, GV) | 2 | C | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) |
| 16 | [UC-10](giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md) | Xuất phiếu gợi ý đăng ký & mở trang đăng ký | 3 | D | MỚI | [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md) |
| 17 | [UC-11](giai-doan-3/UC-11-xuat-ics-va-anh-thoi-khoa-bieu.md) | Xuất .ics / ảnh thời khóa biểu (tùy chọn) | 3 | D | MỚI | [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md) |
| 18 | [UC-12](giai-doan-3/UC-12-cai-dat-nho-dang-nhap-va-xoa-du-lieu.md) | Cài đặt: nhớ đăng nhập & xoá dữ liệu cục bộ | 3 | E | MỚI | [UC-01](giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md) |
| 19 | [T-07](giai-doan-3/T-07-lam-moi-du-lieu-va-xu-ly-loi.md) | Làm mới dữ liệu & xử lý lỗi mạng/phiên hết hạn | 3 | B | MỚI | [T-04](giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md) |
| 20 | [T-08](giai-doan-3/T-08-dong-goi-phat-hanh-win-linux.md) | Đóng gói & phát hành Windows/Linux + tài liệu chạy | 3 | D | MỚI | [T-02](giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md), [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md), [UC-10](giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md) |
| 21 | [T-09](giai-doan-3/T-09-kiem-thu-e2e-read-only.md) | Kiểm thử E2E read-only | 3 | D | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) |
| 22 | [UC-13](giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md) | Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản | 4 | F | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md) |
| 23 | [UC-14](giai-doan-4/UC-14-chon-giao-vien-mong-muon.md) | Chọn giáo viên mong muốn / không mong muốn khi xếp lịch | 4 | C | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), [UC-13](giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md) |
| 24 | [UC-15](giai-doan-4/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap.md) | Tự động tải toàn bộ dữ liệu sau đăng nhập | 4 | B | MỚI | [UC-13](giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md), [UC-14](giai-doan-4/UC-14-chon-giao-vien-mong-muon.md) |
| 25 | [UC-16](giai-doan-4/UC-16-thanh-ung-ho-va-nhac-donate.md) | Thanh ủng hộ và nhắc ủng hộ không gây khó chịu | 4 | G | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), [UC-15](giai-doan-4/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap.md) |
| 26 | [UC-17](giai-doan-4/UC-17-tu-dong-cap-nhat-khi-mo-app.md) | Tự động cập nhật khi mở app qua GitHub Releases | 4 | A | MỚI | [T-08](giai-doan-3/T-08-dong-goi-phat-hanh-win-linux.md), [UC-16](giai-doan-4/UC-16-thanh-ung-ho-va-nhac-donate.md) |
| 27 | [UC-18](giai-doan-4/UC-18-cai-thien-ux-nguoi-khong-chuyen.md) | Cải thiện UX/UI cho người không chuyên công nghệ | 4 | H | MỚI | [UC-01](giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md), [UC-04](giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md), [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), [UC-13](giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md), [UC-16](giai-doan-4/UC-16-thanh-ung-ho-va-nhac-donate.md) |
| 28 | [UC-19](giai-doan-2/UC-19-thu-vien-khung-gio-va-phuong-an-khac.md) | Thư viện khung giờ & tạo phương án khác không lặp bố cục | 2 | C | MỚI | [UC-08](giai-doan-2/UC-08-sinh-phuong-an-thoi-khoa-bieu-khac.md), [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md) |
| 29 | [UC-20](giai-doan-1/UC-20-chon-mon-xuyen-nhieu-hoc-ky.md) | Chọn môn xuyên nhiều học kỳ | 1 | C | MỚI | [UC-06](giai-doan-2/UC-06-chon-mon-can-dang-ky.md), [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) |
| 30 | [UC-21](giai-doan-2/UC-21-rang-buoc-cung-toa-trong-moi-buoi.md) | Đổi tòa cần tiết nghỉ trong mỗi buổi sáng/chiều | 2 | C | MỚI | [UC-07](giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), [UC-19](giai-doan-2/UC-19-thu-vien-khung-gio-va-phuong-an-khac.md) |
| 31 | [UC-22](giai-doan-2/UC-22-sinh-tat-ca-khung-gio-va-doi-lop.md) | Sinh tất cả khung giờ & đổi lớp cùng giờ | 2 | C | MỚI | [UC-19](giai-doan-2/UC-19-thu-vien-khung-gio-va-phuong-an-khac.md) |
| 32 | [UC-23](giai-doan-2/UC-23-hien-thi-day-du-ly-thuyet-thuc-hanh.md) | Hiển thị đầy đủ Lý thuyết/Thực hành và nhãn TH trên lưới | 2 | C | MỚI | [UC-03](giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md), [UC-09](giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md), [UC-22](giai-doan-2/UC-22-sinh-tat-ca-khung-gio-va-doi-lop.md) |
