# UC-03: Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/vimaru/sections` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Mở modal từng môn (chỉ xem); parse mọi dòng lịch |
| Dữ liệu | Section (tên Nxx/Nxx.THn, blocks, GV, sĩ số, cohort) |

## Phụ thuộc

- [UC-02 Phát hiện đợt đăng ký & tải chương trình đào tạo theo học kỳ](UC-02-phat-hien-dot-va-tai-chuong-trinh-hoc-ky.md)

Được dùng bởi: T-04, T-05

## Mô tả

Với mỗi môn, mở modal danh sách lớp (chỉ để xem), parse mọi dòng 'Thứ k - Tiết … - Phòng …', giảng viên, sĩ số; nhận diện bundle Lý thuyết + TH và nhóm thay thế TH1/TH2.

## Điều kiện trước

- Đã có danh sách môn (UC-02).

## Luồng chính

1. Mở modal của môn bằng nút hành động của dòng môn (chỉ mở, không chọn lớp).
2. Parse từng dòng lớp: tên (Nxx / Nxx.THn), lịch, phòng, GV, sĩ số.
3. Gộp các thành phần cùng Nxx thành một bundle; đánh dấu cohort THn nếu có.
4. Đóng modal; không bấm bất kỳ nút Đăng ký/Đổi lịch bên trong.

## Luồng thay thế / ngoại lệ

- Môn không mở được modal: bỏ qua kèm cảnh báo, không làm hỏng cả lượt.
- Lớp có 2 buổi/tuần (vd thể thao): parse đủ cả hai dòng lịch.

## Tiêu chí nghiệm thu

- [ ] Parse đúng section, kể cả lớp có 2 buổi/tuần.
- [ ] Nhận diện đúng bundle Lý thuyết + TH và cohort TH1/TH2.
- [ ] Không bấm nút ghi nào trong modal.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Parse từ mẫu modal thật đã lưu.
- [ ] Bundle + TH1/TH2.
- [ ] Không có thao tác ghi.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
