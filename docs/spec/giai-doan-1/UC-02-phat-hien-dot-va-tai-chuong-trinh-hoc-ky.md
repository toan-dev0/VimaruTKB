# UC-02: Phát hiện đợt đăng ký & tải chương trình đào tạo theo học kỳ

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/vimaru/curriculum` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Đọc regId động; parse nhóm HỌC KỲ n, dòng môn + trạng thái |
| Dữ liệu | Course (mã, tên, tín chỉ, trạng thái) |

## Phụ thuộc

- [UC-01 Đăng nhập Vimaru (read-only) & lưu phiên](UC-01-dang-nhap-vimaru-va-luu-phien.md)

Được dùng bởi: UC-03, T-04, UC-04

## Mô tả

Đọc `regId` từ link 'Đăng ký học phần' (không hardcode), mở trang courses, parse chương trình theo từng nhóm HỌC KỲ n và trạng thái (Đã đạt / Không đủ ĐK / trống).

## Điều kiện trước

- Đã đăng nhập (UC-01).

## Luồng chính

1. Tìm link 'Đăng ký học phần' và trích `regId` trong href.
2. Mở `registration/{regId}/courses`.
3. Parse các nhóm HỌC KỲ n và từng dòng môn: mã, tên, tín chỉ, trạng thái.
4. Trả dữ liệu có cấu trúc cho tầng lưu trữ.

## Luồng thay thế / ngoại lệ

- Chưa tới đợt đăng ký: báo 'chưa mở đợt'.
- Không tìm thấy link đăng ký: báo lỗi cấu trúc trang.

## Tiêu chí nghiệm thu

- [ ] Lấy đúng `regId` hiện tại (đổi theo kỳ/đợt).
- [ ] Parse đúng danh sách môn và trạng thái theo học kỳ.
- [ ] Không hardcode `regId` ở bất kỳ đâu.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Parse từ mẫu HTML thật đã lưu.
- [ ] Trạng thái Đã đạt/Không đủ ĐK.
- [ ] regId lấy động.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
