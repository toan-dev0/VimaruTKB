# UC-16: Thanh ủng hộ và nhắc ủng hộ không gây khó chịu

| | |
| --- | --- |
| Phân hệ | G. Ủng hộ phát triển |
| Vị trí mã nguồn | `src/renderer/src/components/Donate.tsx, src/main/store/donate.ts, App.tsx, Planner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 4 – Học chung nhiều tài khoản (Group planner) |
| Màn hình / IPC | Nút Ủng hộ cố định ở header; modal QR; toast sau 3 lần tạo TKB, cooldown 10 phút |
| Dữ liệu | donate.json cục bộ: generationCount, lastNoticeAt, dismissedForever |

## Phụ thuộc

- [UC-07 Tạo thời khóa biểu tự động](../giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md)
- [UC-15 Tự động tải toàn bộ dữ liệu sau đăng nhập](UC-15-tu-dong-tai-du-lieu-sau-dang-nhap.md)

Được dùng bởi: —

## Mô tả

Hiển thị lối vào ủng hộ luôn hiện nhưng nhẹ nhàng; chỉ nhắc sau các lần tạo thời khóa biểu thành công với tần suất giới hạn, có thể tắt vĩnh viễn.

## Điều kiện trước

- UC-07/UC-15 xong.
- Có ảnh QR ủng hộ cục bộ.

## Luồng chính

1. Header luôn có nút Ủng hộ; bấm mở modal QR.
2. QR đóng gói trong app, không gọi mạng, không tracking.
3. Đếm số lần tạo TKB thành công (không đếm Tạo phương án khác/lỗi).
4. Đủ 3 lần và qua cooldown 10 phút thì hiện toast nhỏ.
5. Không nhắc lại lưu vĩnh viễn; thanh ủng hộ vẫn hiện.

## Luồng thay thế / ngoại lệ

- Tạo thất bại/vô nghiệm: không tăng bộ đếm.
- Trong cooldown: không hiện toast, giữ bộ đếm cho lần sau.
- Người dùng tắt nhắc: không bao giờ tự hiện lại.

## Tiêu chí nghiệm thu

- [ ] Nút ủng hộ luôn hiện ở header, kể cả màn hình đăng nhập.
- [ ] Modal QR mở/đóng được bằng bàn phím; ảnh QR hiển thị rõ.
- [ ] Chỉ nhắc sau 3 lần tạo TKB thành công.
- [ ] Cooldown 10 phút và reset bộ đếm sau mỗi lần nhắc.
- [ ] Có nút Không nhắc lại; không ảnh hưởng tính năng xếp lịch.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Đếm đủ 3 lần.
- [ ] Cooldown 10 phút.
- [ ] Không đếm lần khác/lỗi.
- [ ] Tắt nhắc vĩnh viễn.
- [ ] E2E mở QR.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
