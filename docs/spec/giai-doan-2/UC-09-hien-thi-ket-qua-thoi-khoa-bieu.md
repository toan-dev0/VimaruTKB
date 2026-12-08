# UC-09: Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/components/ResultView` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | TKB dạng tuần + danh sách lớp đã chọn |
| Dữ liệu | Nghiệm từ solver |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](UC-07-tao-thoi-khoa-bieu-tu-dong.md)

Được dùng bởi: UC-10, UC-11, T-08

## Mô tả

Hiển thị phương án dưới dạng thời khóa biểu tuần và danh sách lớp kèm phòng/GV; đối chiếu với ô bận để đảm bảo không vi phạm.

## Điều kiện trước

- Có nghiệm (UC-07).

## Luồng chính

1. Vẽ TKB tuần từ nghiệm.
2. Liệt kê từng lớp: môn, mã lớp, thứ–tiết, phòng, GV.
3. Đánh dấu nếu có bất kỳ vi phạm (không nên xảy ra).

## Luồng thay thế / ngoại lệ

- Nghiệm không có lớp nào: hiển thị trạng thái rỗng.

## Tiêu chí nghiệm thu

- [ ] TKB tuần hiển thị đúng.
- [ ] Danh sách lớp khớp nghiệm.
- [ ] Không có vi phạm ô bận/trùng lịch.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Render kết quả từ nghiệm mẫu.
- [ ] Khớp danh sách lớp.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
