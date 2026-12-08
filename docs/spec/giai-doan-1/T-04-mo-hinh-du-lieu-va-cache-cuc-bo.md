# T-04: Mô hình dữ liệu chuẩn hoá & cache cục bộ

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/store/` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Kiểu Course/Section/Block; lưu SQLite/JSON trong userData |
| Dữ liệu | cache theo kỳ/đợt + thời điểm + version |

## Phụ thuộc

- [UC-02 Phát hiện đợt đăng ký & tải chương trình đào tạo theo học kỳ](UC-02-phat-hien-dot-va-tai-chuong-trinh-hoc-ky.md)
- [UC-03 Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)](UC-03-tai-chi-tiet-lop-hoc-phan.md)

Được dùng bởi: UC-04, T-06, T-07

## Mô tả

Định nghĩa kiểu dữ liệu chuẩn hoá và lưu cache cục bộ (SQLite hoặc JSON trong userData); hỗ trợ đọc offline và đánh dấu dữ liệu cũ cần làm mới.

## Điều kiện trước

- UC-02, UC-03 xong.

## Luồng chính

1. Định nghĩa kiểu Course, Section, Block và metadata kỳ/đợt.
2. Lưu cache kèm thời điểm và version schema.
3. Đọc lại cache khi offline.
4. Đánh dấu stale để UI gợi ý làm mới.

## Luồng thay thế / ngoại lệ

- Version schema cũ: bỏ qua cache, yêu cầu tải lại.

## Tiêu chí nghiệm thu

- [ ] Lưu rồi đọc lại đúng dữ liệu.
- [ ] Chạy được offline từ cache.
- [ ] Có version schema và xử lý cache cũ an toàn.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Round-trip dữ liệu.
- [ ] Đọc offline.
- [ ] Cache version cũ không làm hỏng UI.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
