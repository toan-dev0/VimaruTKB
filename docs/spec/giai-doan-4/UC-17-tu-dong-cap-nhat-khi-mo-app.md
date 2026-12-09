# UC-17: Tự động cập nhật khi mở app qua GitHub Releases

| | |
| --- | --- |
| Phân hệ | A. Nền tảng (Foundation) |
| Vị trí mã nguồn | `src/main/updater.ts, .github/workflows/release.yml, electron-builder.yml, package.json` |
| Tác nhân | Người dùng / người phát hành |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | autoUpdater kiểm tra mỗi lần mở; banner cập nhật; workflow build/publish theo tag |
| Dữ liệu | app-update.yml, latest*.yml, GitHub Releases, donate/version metadata |

## Phụ thuộc

- [T-08 Đóng gói & phát hành Windows/Linux + tài liệu chạy](../giai-doan-3/T-08-dong-goi-phat-hanh-win-linux.md)
- [UC-16 Thanh ủng hộ và nhắc ủng hộ không gây khó chịu](UC-16-thanh-ung-ho-va-nhac-donate.md)

Được dùng bởi: —

## Mô tả

Mỗi lần mở bản đóng gói, app kiểm tra GitHub Releases, tự tải bản mới và mời khởi động lại; quy trình phát hành dùng commit + tag + push để GitHub Actions tạo release.

## Điều kiện trước

- Đã cấu hình publish GitHub.
- Có workflow release và tài khoản phát hành.

## Luồng chính

1. Mở app bản đóng gói: tự kiểm tra cập nhật ngay khi khởi động.
2. Có bản mới: tự tải, hiện banner mời khởi động lại; có thể Để sau.
3. Settings có phiên bản hiện tại, kiểm tra thủ công và tiến trình tải.
4. Trên Linux AppImage, bấm Khởi động lại: cài bản mới sau khi app thoát hẳn rồi mới mở lại.
5. Trên Linux .deb, tự đọc latest-linux.yml, tải gói .deb mới, cài bằng pkexec rồi mở lại.
6. Mỗi bản phát hành: commit, tăng version, tag vX.Y.Z, push main + tag.
7. GitHub Actions build Linux/Windows và tạo GitHub Release kèm latest*.yml.

## Luồng thay thế / ngoại lệ

- Dev/bản portable: không tự cập nhật; hiển thị thông báo phù hợp.
- Huỷ hộp thoại quyền hệ thống khi cài .deb: giữ app đang chạy và báo lỗi để thử lại.
- Mất mạng: bỏ qua im lặng, không chặn sử dụng app.
- Tag không khớp version: workflow dừng để tránh phát hành sai.
- Windows chưa ký số: có thể bị SmartScreen cảnh báo.

## Tiêu chí nghiệm thu

- [ ] Bản AppImage/NSIS kiểm tra cập nhật mỗi lần mở.
- [ ] Có banner khởi động lại khi tải xong; không tự đóng app.
- [ ] AppImage bấm Khởi động lại sẽ cài và mở lại bản mới, kể cả khi app đã dùng lâu.
- [ ] Bản .deb tải và cài được bản mới qua pkexec, rồi mở lại.
- [ ] Settings kiểm tra thủ công và hiển thị trạng thái, kèm lỗi cài đặt nếu có.
- [ ] Workflow tag tạo release kèm file cập nhật.
- [ ] Không ảnh hưởng chế độ dev, không gọi mạng khi dev.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Kiểm tra khi mở.
- [ ] Banner tải xong.
- [ ] Settings kiểm tra tay.
- [ ] Tag/version khớp.
- [ ] Build workflow.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
