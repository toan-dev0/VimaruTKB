# T-08: Đóng gói & phát hành Windows/Linux + tài liệu chạy

| | |
| --- | --- |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Vị trí mã nguồn | `build/, README` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Bản portable/NSIS (Win), AppImage/deb (Linux); tài liệu chạy |
| Dữ liệu | — |

## Phụ thuộc

- [T-02 Cấu hình đóng gói electron-builder (Windows, Linux)](../giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md)
- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](../giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)
- [UC-10 Xuất phiếu gợi ý đăng ký & mở trang đăng ký](UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md)

Được dùng bởi: —

## Mô tả

Tạo bản phát hành Win/Linux, kiểm tra trên máy sạch (không cần Node/Python), viết tài liệu cài và chạy.

## Điều kiện trước

- T-02, UC-09, UC-10 xong.

## Luồng chính

1. Build gói Linux và Windows.
2. Chạy thử trên máy sạch (không cài runtime).
3. Viết README cài/chạy và lưu ý.

## Luồng thay thế / ngoại lệ

- Máy build thiếu công cụ: ghi rõ yêu cầu build theo OS.

## Tiêu chí nghiệm thu

- [ ] Bản Linux chạy trên máy sạch.
- [ ] Bản Windows chạy trên máy sạch.
- [ ] Tài liệu chạy đầy đủ.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Smoke test gói cài trên từng OS.
- [ ] Xác nhận không cần runtime ngoài.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
