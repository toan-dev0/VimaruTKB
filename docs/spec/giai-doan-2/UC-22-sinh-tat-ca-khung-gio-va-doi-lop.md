# UC-22: Sinh tất cả khung giờ & đổi lớp cùng giờ

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/services/solver, src/renderer/src/components/PlanGallery.tsx, AlternativesPanel, Planner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Một lần tạo ra mọi khung giờ; bỏ nút tạo thêm; chọn lớp thay thế cùng thời gian |
| Dữ liệu | distinctLayouts tối đa 5000; sectionAlternatives theo layout; phân trang 24 thẻ |

## Phụ thuộc

- [UC-19 Thư viện khung giờ & tạo phương án khác không lặp bố cục](UC-19-thu-vien-khung-gio-va-phuong-an-khac.md)

Được dùng bởi: —

## Mô tả

Bấm Tạo một lần sinh toàn bộ khung giờ khác nhau; người dùng chọn trực tiếp và có thể đổi sang lớp khác cùng khung giờ.

## Điều kiện trước

- UC-19 xong.
- Có dữ liệu section/giảng viên.

## Luồng chính

1. Tạo một lần, solver trả tất cả khung giờ (tối đa an toàn 5000).
2. Gallery phân trang 24 thẻ, không cần nút Tạo phương án khác.
3. Chọn thẻ đổi ngay TKB và bảng chi tiết.
4. Với layout đang chọn, tải danh sách lớp khác cùng thời gian.
5. Chọn lớp thay thế để đổi GV/phòng mà giữ nguyên khung giờ.

## Luồng thay thế / ngoại lệ

- Nhiều khung giờ: phân trang trong gallery.
- Không có lớp thay thế: ẩn mục đổi lớp.
- Lớp thay thế vi phạm tòa/ô bận: không hiển thị.

## Tiêu chí nghiệm thu

- [ ] Không còn nút Tạo phương án khác.
- [ ] Tất cả khung giờ sinh trong một lần; gallery phân trang.
- [ ] Đổi lớp cùng giờ cập nhật TKB và bảng chi tiết.
- [ ] Lớp thay thế tôn trọng tòa, ô bận, giảng viên tránh (kể cả lớp đã đầy).
- [ ] Có test solver/UI/E2E và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Tất cả layout.
- [ ] Phân trang gallery.
- [ ] Đổi lớp cùng giờ.
- [ ] Lọc alternative.
- [ ] Lớp đầy vẫn là alternative.
- [ ] Real 268 khung giờ.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
