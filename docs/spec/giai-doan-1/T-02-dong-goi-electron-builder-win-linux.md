# T-02: Cấu hình đóng gói electron-builder (Windows, Linux)

| | |
| --- | --- |
| Phân hệ | A. Nền tảng (Foundation) |
| Vị trí mã nguồn | `build/, electron-builder.yml` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | electron-builder.yml, icon, target NSIS/portable và AppImage/deb |
| Dữ liệu | — |

## Phụ thuộc

- [T-01 Khung dự án Electron + TypeScript + React](T-01-khung-du-an-electron-typescript-react.md)

Được dùng bởi: T-08

## Mô tả

Cấu hình electron-builder xuất bản cài/portable cho Windows và AppImage/.deb cho Linux; icon, appId, productName; loại devDependencies khỏi gói.

## Điều kiện trước

- T-01 xong.
- Máy Windows để build bản Windows; máy Linux để build bản Linux.

## Luồng chính

1. Khai báo appId, productName, icon trong electron-builder.yml.
2. Cấu hình target: Windows (nsis + portable), Linux (AppImage + deb).
3. Đảm bảo chỉ đóng gói `out/` và production dependencies.
4. Build thử từng nền tảng trên đúng OS.

## Luồng thay thế / ngoại lệ

- Cross-build Windows từ Linux: cần Wine; mặc định build trên từng OS để sạch.

## Tiêu chí nghiệm thu

- [ ] Tạo được gói Linux và chạy được trên máy Linux sạch.
- [ ] Tạo được gói Windows và chạy được trên máy Windows sạch.
- [ ] Gói không chứa devDependencies/không chứa tệp nguồn thừa.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Build ra tệp cài/portable và chạy được.
- [ ] Kiểm tra nội dung gói không chứa devDeps.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
