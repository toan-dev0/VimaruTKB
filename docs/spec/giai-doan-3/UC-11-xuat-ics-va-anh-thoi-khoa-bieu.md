# UC-11: Xuất .ics / ảnh thời khóa biểu (tùy chọn)

| | |
| --- | --- |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Vị trí mã nguồn | `src/main/export` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Sinh .ics import lịch; xuất ảnh/PDF TKB |
| Dữ liệu | Nghiệm |

## Phụ thuộc

- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](../giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)

Được dùng bởi: —

## Mô tả

Xuất thời khóa biểu để dùng ngoài app: file .ics import vào Google/Outlook Calendar; hoặc ảnh/PDF chụp lưới TKB.

## Điều kiện trước

- Có nghiệm (UC-09).

## Luồng chính

1. Sinh file .ics từ các block (thứ, tiết → giờ ước lượng).
2. Xuất ảnh/PDF lưới TKB.
3. Ảnh lưới không hiển thị chữ hoặc đánh dấu ô thời gian bận.
4. Ảnh có tiêu đề, ngày tạo, khung và bảng thông tin rõ ràng; chữ không bị cắt.

## Luồng thay thế / ngoại lệ

- Chưa cấu hình giờ tiết chính xác: dùng bảng giờ mặc định, cho chỉnh.

## Tiêu chí nghiệm thu

- [ ] .ics mở được trong ứng dụng lịch phổ biến.
- [ ] Ảnh/PDF đúng thời khóa biểu.
- [ ] Ảnh/PDF không có chữ hoặc đánh dấu ô bận của người dùng.
- [ ] Ảnh có đủ tiêu đề, ngày tạo và khung; không cắt chữ ở mép ảnh.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] .ics hợp lệ (parse lại khớp).
- [ ] Xuất ảnh thành công.
- [ ] Ảnh không chứa đánh dấu bận.
- [ ] Bố cục ảnh có tiêu đề/ngày tạo.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
