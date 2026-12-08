# T-01: Khung dự án Electron + TypeScript + React

| | |
| --- | --- |
| Phân hệ | A. Nền tảng (Foundation) |
| Vị trí mã nguồn | `src/main (main), src/preload, src/renderer (React)` |
| Tác nhân | Dev |
| Loại | MỚI |
| Đợt | 1 – Nền tảng & đọc dữ liệu (read-only) |
| Màn hình / IPC | Cấu hình electron-vite, tsconfig, ESLint/Prettier, IPC typed |
| Dữ liệu | — |

## Phụ thuộc

- —

Được dùng bởi: Toàn bộ task khác

## Mô tả

Dựng khung app desktop chạy Windows/Linux: tách main/preload/renderer, IPC có kiểu, hot reload khi dev, build production.

## Điều kiện trước

- Node.js 20+ (máy đã có Node 24) và npm.

## Luồng chính

1. Khởi tạo dự án bằng electron-vite + React + TypeScript.
2. Bật tsconfig strict, ESLint + Prettier, script dev/build/typecheck.
3. Khai báo cầu IPC typed qua preload, bật contextIsolation, tắt nodeIntegration ở renderer.
4. Chạy dev mở cửa sổ app và build production thành công.

## Luồng thay thế / ngoại lệ

- Phiên bản Node khác: ghi rõ yêu cầu tối thiểu trong README.

## Tiêu chí nghiệm thu

- [ ] `npm run dev` mở cửa sổ app; renderer hiển thị màn hình mặc định.
- [ ] `npm run build` (production) chạy không lỗi.
- [ ] contextIsolation=true, nodeIntegration=false, IPC chỉ qua preload.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Dev chạy và build production thành công.
- [ ] Kiểm tra cấu hình bảo mật renderer (contextIsolation, không nodeIntegration).

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
