# UC-06: Chọn môn cần đăng ký

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/screens/SelectCourses` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Checklist chia nhóm bắt buộc/tự chọn; mặc định chỉ tick môn bắt buộc; thể thao chọn 1 |
| Dữ liệu | Course (loại, trạng thái) + nhóm thể thao |

## Phụ thuộc

- [UC-04 Màn hình dữ liệu kỳ học (danh sách môn + trạng thái)](../giai-doan-1/UC-04-man-hinh-du-lieu-ky-hoc.md)

Được dùng bởi: UC-07

## Mô tả

Cho phép chọn môn sẽ xếp lịch. Danh sách chia rõ nhóm môn bắt buộc và môn tự chọn; mặc định chỉ tick môn bắt buộc, môn tự chọn để trống; môn Đã đạt / Không đủ ĐK bị khoá; nhóm thể thao chọn đúng 1 (ví dụ Kỹ thuật điền kinh).

## Điều kiện trước

- Có dữ liệu kỳ học (UC-04).

## Luồng chính

1. Hiển thị checklist môn theo kỳ, chia nhóm Môn bắt buộc / Môn tự chọn.
2. Mặc định chỉ tick môn bắt buộc; khoá môn không hợp lệ.
3. Với nhóm thể thao, chỉ cho chọn 1 môn.

## Luồng thay thế / ngoại lệ

- Bỏ tick môn bắt buộc: cảnh báo nhưng cho phép; có nút chọn lại nhanh.
- Môn tự chọn không tick sẵn, người dùng tự chọn khi cần.

## Tiêu chí nghiệm thu

- [ ] Chọn/bỏ chọn môn được.
- [ ] Mặc định chỉ chọn môn bắt buộc; môn tự chọn không tick sẵn.
- [ ] Môn Đã đạt/Không đủ ĐK không tick được.
- [ ] Nhóm thể thao chỉ chọn 1.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Tick mặc định môn bắt buộc.
- [ ] Không tick mặc định môn tự chọn.
- [ ] Hiển thị nhóm bắt buộc/tự chọn.
- [ ] Khoá môn không hợp lệ.
- [ ] Nhóm thể thao chọn 1.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
