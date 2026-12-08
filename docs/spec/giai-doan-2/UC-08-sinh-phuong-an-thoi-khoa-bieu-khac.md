# UC-08: Sinh phương án thời khóa biểu khác

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/renderer/screens/Planner` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Nút 'Tạo cái khác' -> nghiệm kế tiếp |
| Dữ liệu | Các nghiệm đã xem |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](UC-07-tao-thoi-khoa-bieu-tu-dong.md)

Được dùng bởi: —

## Mô tả

Nút 'Tạo cái khác' lấy phương án tiếp theo chưa từng hiển thị (nogood/randomize); khi hết nghiệm thì báo rõ.

## Điều kiện trước

- Đã có phương án hiện tại (UC-07).

## Luồng chính

1. Gọi solver với ràng buộc loại trừ nghiệm đã xem (nogood).
2. Hiển thị nghiệm mới.
3. Khi không còn nghiệm: thông báo đã hết phương án.

## Luồng thay thế / ngoại lệ

- Solver chậm khi liệt kê nhiều: giới hạn thời gian mỗi lần bấm.

## Tiêu chí nghiệm thu

- [ ] Mỗi lần bấm ra phương án khác (không trùng).
- [ ] Không lặp lại nghiệm đã xem.
- [ ] Hết nghiệm báo rõ.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Khác nghiệm trước.
- [ ] Hết nghiệm báo đúng.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
