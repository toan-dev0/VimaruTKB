# UC-15: Tự động tải toàn bộ dữ liệu sau đăng nhập

| | |
| --- | --- |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Vị trí mã nguồn | `src/main/accounts/manager.ts, src/renderer/src/App.tsx, Planner.tsx, GroupPlanner.tsx` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | IPC data:bootstrap; tải kỳ hiện tại trước, tải nền kỳ còn lại; giữ phiên để đăng ký |
| Dữ liệu | Cache chương trình + sections của tất cả học kỳ |

## Phụ thuộc

- [UC-13 Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản](UC-13-hoc-chung-nhieu-tai-khoan.md)
- [UC-14 Chọn giáo viên mong muốn / không mong muốn khi xếp lịch](UC-14-chon-giao-vien-mong-muon.md)

Được dùng bởi: —

## Mô tả

Sau khi đăng nhập (hoặc khôi phục phiên), app tải chương trình và lớp/lịch/giảng viên của học kỳ hiện tại trước để vào app ngay; các học kỳ còn lại tải tiếp ở nền. App giữ phiên đăng nhập để xếp lịch và đăng ký; chỉ đăng xuất khi người dùng bấm Đăng xuất.

## Điều kiện trước

- UC-13 và UC-14 xong.
- Có phiên đăng nhập hợp lệ.

## Luồng chính

1. Đăng nhập/khôi phục phiên xong, app gọi bootstrap tự động.
2. Nếu chưa tới đợt đăng ký: vẫn mở app bình thường, hiển thị thông báo và nút Cập nhật lịch.
3. Tải chương trình đào tạo và lưu cache.
4. Tải lớp (kèm lịch, GV, sĩ số) của học kỳ hiện tại rồi mở màn hình chính ngay.
5. Hiển thị trạng thái đang tải nền các học kỳ còn lại.
6. Tác vụ nền chỉ tải các học kỳ cùng chẵn/lẻ và ≤ kỳ hiện tại; giữ phiên và cache.
7. Khi người dùng mở/đăng ký, tạm dừng tải nền để ưu tiên đăng ký.
8. Thông báo rõ khi tải nền xong, tạm dừng hoặc gặp lỗi.

## Luồng thay thế / ngoại lệ

- Mạng lỗi: dùng cache cũ + banner cảnh báo, có nút thử lại.
- Phiên hết hạn khi tải nền: vẫn dùng dữ liệu kỳ hiện tại, báo cần đăng nhập lại để tải nốt.
- Một số môn lỗi khi tải nền: giữ phiên để thử lại.
- Một số môn không có lớp: ghi cảnh báo, vẫn giữ phiên.

## Tiêu chí nghiệm thu

- [ ] Chưa tới đợt đăng ký vẫn vào app được; có nút Cập nhật lịch để tải lại khi đến đợt.
- [ ] Vào app ngay sau khi học kỳ hiện tại tải xong, không chờ các kỳ khác.
- [ ] Màn hình chờ có animation/trạng thái để biết app đang hoạt động.
- [ ] Các học kỳ còn lại được tải tiếp ở nền.
- [ ] Tải nền không chặn xếp lịch với dữ liệu kỳ hiện tại đã có.
- [ ] Khi đăng ký, tải nền được tạm dừng để ưu tiên đăng ký.
- [ ] Giữ phiên sau khi tải nền để xếp lịch và đăng ký.
- [ ] Vẫn xếp lịch/đăng ký được bằng cache + phiên đã giữ.
- [ ] Có thông báo lỗi/cảnh báo rõ ràng.
- [ ] Áp dụng cho tài khoản chính và tài khoản thêm trong Học chung.
- [ ] Có test/E2E và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Bootstrap tự động kỳ hiện tại.
- [ ] Chưa tới đợt vẫn vào app; bấm Cập nhật lịch khi đến đợt.
- [ ] Vào app trước khi tải nền xong.
- [ ] Có animation ở màn hình chờ.
- [ ] Chỉ tải các kỳ cùng chẵn/lẻ và ≤ kỳ hiện tại.
- [ ] Tải nền đủ sections của các học kỳ được phép.
- [ ] Giữ phiên sau khi tải nền.
- [ ] Xếp lịch/đăng ký được sau khi tải nền.
- [ ] Xếp lịch được trong khi tải nền.
- [ ] Tạm dừng tải nền khi đăng ký.
- [ ] Lỗi mạng dùng cache.
- [ ] Nhóm tự nạp.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
