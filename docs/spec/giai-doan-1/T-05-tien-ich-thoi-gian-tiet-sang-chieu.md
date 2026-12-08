# T-05: Tiện ích thời gian: tiết → sáng/chiều & parse lịch

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/shared/time.ts` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | parse 'Thứ k - Tiết a,b,c' -> Block; hàm giao nhau |
| Dữ liệu | — |

## Phụ thuộc

- [UC-03 Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)](UC-03-tai-chi-tiet-lop-hoc-phan.md)

Được dùng bởi: T-06, UC-05

## Mô tả

Quy ước sáng = tiết 1–5, chiều = tiết 6–10. Hàm parse chuỗi lịch thành Block (thứ, danh sách tiết), phân loại sáng/chiều, kiểm tra giao nhau.

## Điều kiện trước

- Có dữ liệu lịch dạng chuỗi (UC-03).

## Luồng chính

1. parseLich('Thứ 5 - Tiết 6, 7, 8 - Phòng 310-A4') → {thu:5, tiet:[6,7,8], phong}.
2. isSang/isChieu theo ngưỡng 5/6.
3. overlaps(a,b) cho hai tập (thứ, tiết).

## Luồng thay thế / ngoại lệ

- Chuỗi lịch lạ: trả null + cảnh báo, không ném lỗi toàn cục.

## Tiêu chí nghiệm thu

- [ ] Parse đúng ngày/tiết/phòng.
- [ ] Phân loại đúng sáng/chiều (biên 5/6).
- [ ] overlaps chính xác.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Bảng case parse.
- [ ] Biên tiết 5/6.
- [ ] Giao nhau và không giao.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
