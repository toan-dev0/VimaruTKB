# UC-15: Tự động tải toàn bộ dữ liệu sau đăng nhập

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/accounts/manager.ts, src/renderer/src/App.tsx, Planner.tsx, GroupPlanner.tsx` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | IPC data:bootstrap; prefetch toàn bộ lớp tất cả học kỳ; tự đăng xuất khi xong |
| Dữ liệu | Cache chương trình + sections của tất cả học kỳ |

## Phụ thuộc

- [UC-13 Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản](UC-13-hoc-chung-nhieu-tai-khoan.md)
- [UC-14 Chọn giáo viên mong muốn / không mong muốn khi xếp lịch](UC-14-chon-giao-vien-mong-muon.md)

Được dùng bởi: —

## Mô tả

Sau khi đăng nhập (hoặc khôi phục phiên), app tự tải chương trình và toàn bộ lớp/lịch/giảng viên của tất cả học kỳ; người dùng không phải bấm Tải dữ liệu hay Tải danh sách giảng viên. Khi tải xong, app tự đăng xuất khỏi Vimaru nhưng giữ cache để xếp lịch offline.

## Điều kiện trước

- UC-13 và UC-14 xong.
- Có phiên đăng nhập hợp lệ.

## Luồng chính

1. Đăng nhập/khôi phục phiên xong, app gọi bootstrap tự động.
2. Tải chương trình đào tạo và lưu cache.
3. Tải toàn bộ danh sách lớp (kèm lịch, GV, sĩ số) của tất cả học kỳ.
4. Tự đăng xuất khỏi Vimaru, xoá phiên cục bộ và giữ cache.
5. Hiển thị thông báo đã tải xong và đã đăng xuất.

## Luồng thay thế / ngoại lệ

- Mạng lỗi: dùng cache cũ + banner cảnh báo, có nút thử lại.
- Phiên hết hạn: yêu cầu đăng nhập lại.
- Một số môn lỗi: giữ phiên để thử lại, chưa tự đăng xuất.
- Một số môn không có lớp: ghi cảnh báo, vẫn đăng xuất nếu không còn lỗi.

## Tiêu chí nghiệm thu

- [ ] Không cần bấm tải dữ liệu/danh sách GV sau đăng nhập.
- [ ] Dữ liệu lớp/lịch/GV của tất cả học kỳ được nạp đầy đủ.
- [ ] Tự đăng xuất sau khi tải xong toàn bộ dữ liệu.
- [ ] Sau khi đăng xuất vẫn xếp lịch được bằng cache đã tải.
- [ ] Có màn hình chờ và thông báo lỗi/cảnh báo rõ ràng.
- [ ] Áp dụng cho tài khoản chính và tài khoản thêm trong Học chung.
- [ ] Có test/E2E và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Bootstrap tự động.
- [ ] Tải đủ sections của tất cả học kỳ.
- [ ] Tự đăng xuất sau khi tải xong.
- [ ] Xếp lịch được sau khi đăng xuất.
- [ ] GV đầy đủ.
- [ ] Lỗi mạng dùng cache.
- [ ] Nhóm tự nạp.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
