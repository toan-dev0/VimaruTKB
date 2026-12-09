# UC-23: Hiển thị đầy đủ Lý thuyết/Thực hành và nhãn TH trên lưới

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/src/components/ResultView.tsx, TimetableGrid.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Bảng chi tiết tách dòng LT/TH; ô thực hành ghi (TH1) |
| Dữ liệu | Section.components (LT + cohort TH) và blocks riêng |

## Phụ thuộc

- [UC-03 Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)](../giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md)
- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)
- [UC-22 Sinh tất cả khung giờ & đổi lớp cùng giờ](UC-22-sinh-tat-ca-khung-gio-va-doi-lop.md)

Được dùng bởi: —

## Mô tả

Mọi học phần hiển thị đầy đủ thời gian Lý thuyết và Thực hành (có thể khác nhau); trên lưới, ô thực hành ghi rõ nhóm TH.

## Điều kiện trước

- Có Section.components.
- Có lưới và bảng chi tiết.

## Luồng chính

1. Bảng chi tiết mỗi thành phần LT/TH một dòng.
2. Cột Thời gian hiển thị khoảng ngày (Từ ngày ... đến ngày ...) của từng thành phần.
3. Cột Phòng và Giảng viên lấy theo từng thành phần; không có cột Loại lớp và không lặp thứ/tiết trong bảng.
4. Lưới giữ tên môn cho LT, thêm (TH1) cho ô thực hành.
5. Áp dụng cả kết quả cá nhân và dữ liệu thật.

## Luồng thay thế / ngoại lệ

- Học phần không có TH: một dòng Học phần.
- Thành phần thiếu blocks: dùng blocks của assignment.
- Nhiều cohort: chỉ hiển thị cohort được chọn.

## Tiêu chí nghiệm thu

- [ ] Bảng có đủ dòng LT và TH với khoảng ngày riêng.
- [ ] Bảng có cột Thời gian (khoảng ngày) và Phòng; không có cột Loại lớp, không hiển thị thứ/tiết.
- [ ] Lưới phân biệt ô TH bằng (TH1).
- [ ] Không thay đổi logic xếp lịch.
- [ ] Có test UI và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Tách dòng LT/TH.
- [ ] Khoảng ngày/phòng/GV từng thành phần.
- [ ] Nhãn (TH1).
- [ ] Real 10 dòng.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
