# UC-02: Phát hiện đợt đăng ký & tải chương trình đào tạo theo học kỳ

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/vimaru/curriculum` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Đọc regId động; parse nhóm HỌC KỲ n, dòng môn + loại + trạng thái |
| Dữ liệu | Course (mã, tên, tín chỉ, loại, trạng thái) |

## Phụ thuộc

- [UC-01 Đăng nhập Vimaru (read-only) & quản lý phiên tạm](UC-01-dang-nhap-vimaru-va-luu-phien.md)

Được dùng bởi: UC-03, T-04, UC-04

## Mô tả

Đọc `regId` từ link 'Đăng ký học phần' (không hardcode), mở trang courses, parse chương trình theo từng nhóm HỌC KỲ n, loại môn (bắt buộc/tự chọn) và trạng thái (Đã đạt / Không đủ ĐK / trống). Vimaru tô màu tên học phần: `text-warning` là tự chọn, `text-primary` là nhóm thể thao, còn lại là bắt buộc.

## Điều kiện trước

- Đã đăng nhập (UC-01).

## Luồng chính

1. Tìm link 'Đăng ký học phần' và trích `regId` trong href.
2. Mở `registration/{regId}/courses`.
3. Parse các nhóm HỌC KỲ n và từng dòng môn: mã, tên, tín chỉ, loại, trạng thái.
4. Nhận diện loại qua class của tên học phần (`text-warning` = tự chọn) và nhóm thể thao theo mã 27xxx/tên.
5. Trả dữ liệu có cấu trúc cho tầng lưu trữ.

## Luồng thay thế / ngoại lệ

- Chưa tới đợt đăng ký: trả mã not-open; UI vẫn cho vào app và có nút Cập nhật lịch.
- Không tìm thấy link đăng ký do cấu trúc đổi: cũng báo not-open kèm nút cập nhật.

## Tiêu chí nghiệm thu

- [ ] Lấy đúng `regId` hiện tại (đổi theo kỳ/đợt).
- [ ] Parse đúng danh sách môn, loại và trạng thái theo học kỳ.
- [ ] Phân biệt được học phần bắt buộc và tự chọn.
- [ ] Chưa tới đợt thì báo not-open để UI vẫn vào app được.
- [ ] Không hardcode `regId` ở bất kỳ đâu.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Parse từ mẫu HTML thật đã lưu.
- [ ] Trạng thái Đã đạt/Không đủ ĐK.
- [ ] Phân loại bắt buộc/tự chọn theo class tên học phần.
- [ ] Chưa mở đợt trả mã not-open.
- [ ] regId lấy động.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
