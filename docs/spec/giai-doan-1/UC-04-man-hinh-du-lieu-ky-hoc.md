# UC-04: Màn hình dữ liệu kỳ học (danh sách môn + trạng thái)

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/renderer/screens/Semester` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Chọn học kỳ; bảng môn (mã, tên, tín chỉ, loại, trạng thái); lọc bắt buộc/tự chọn; nút Làm mới |
| Dữ liệu | Cache từ T-04 |

## Phụ thuộc

- [T-04 Mô hình dữ liệu chuẩn hoá & cache cục bộ](T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md)

Được dùng bởi: UC-05, UC-06

## Mô tả

Hiển thị môn của học kỳ đang chọn cùng loại (bắt buộc/tự chọn) và trạng thái (Đã đạt / Không đủ ĐK / trống); cho phép lọc theo loại và làm mới dữ liệu từ web (read-only).

## Điều kiện trước

- Đã có dữ liệu cache (T-04) hoặc đã đăng nhập để tải.

## Luồng chính

1. Chỉ hiển thị các học kỳ cùng chẵn/lẻ với kỳ hiện tại và không vượt quá kỳ hiện tại (vd HK4 → HK2, HK4).
2. Chọn học kỳ (mặc định kỳ hiện tại).
3. Hiển thị bảng môn: mã, tên, tín chỉ, loại, trạng thái.
4. Hiển thị tổng số môn bắt buộc/tự chọn và bộ lọc theo loại.
5. Nút Làm mới tải lại dữ liệu và cập nhật cache.

## Luồng thay thế / ngoại lệ

- Chưa có dữ liệu: hiển thị nút Tải dữ liệu.
- Lỗi mạng: giữ dữ liệu cũ + banner lỗi.

## Tiêu chí nghiệm thu

- [ ] Hiển thị đúng môn/loại/trạng thái theo kỳ.
- [ ] Chỉ có các kỳ cùng chẵn/lẻ và ≤ kỳ hiện tại.
- [ ] Phân biệt rõ môn bắt buộc và tự chọn.
- [ ] Đánh dấu rõ Đã đạt/Không đủ ĐK.
- [ ] Lọc được theo loại môn.
- [ ] Làm mới cập nhật danh sách.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Render danh sách theo kỳ.
- [ ] Lọc học kỳ cùng chẵn/lẻ và ≤ hiện tại.
- [ ] Phân loại và lọc bắt buộc/tự chọn.
- [ ] Trạng thái môn.
- [ ] Làm mới cập nhật.
- [ ] Lỗi mạng giữ dữ liệu cũ.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
