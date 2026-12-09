# Quy trình làm việc – VIMARU TKB

Áp dụng cho mọi task `UC-xx` / `T-xx`. Các quyết định đã chốt nằm trong [`QUY_TAC_DA_CHOT.md`](QUY_TAC_DA_CHOT.md); file này chỉ mô tả cách làm hằng ngày và không được trái với file đó.

Cập nhật: 09/12/2026.

## 1. Tổng quan

```
Bảng phân công: Đã giao
  │  B1. Nhận task, kiểm tra phụ thuộc
  │  B2. Đọc spec, hỏi lại chỗ chưa rõ
  ▼
Đang làm ─────────── nhánh feature/<mã>-... tách từ main
  │  B3. Code   B4. Viết test   B5. Tự kiểm
  ▼
Chờ review ───────── PR vào main, CI chạy
  │  B6. Review → squash merge vào main
  ▼
Đã kiểm thử ──────── tester kiểm trên bản main/build
  │  Có lỗi → "Lỗi – trả lại main" → nhánh fix/ → PR → lại B6
  ▼
Hoàn thành ───────── smoke test trên Windows và Linux (từ đợt 3)
```

"Tạm dừng" dùng khi task bị chặn bởi câu hỏi chưa có trả lời hoặc phụ thuộc bị lỗi.

## 2. Nhánh git

| Nhánh | Vai trò | Tách từ → merge vào | Cách merge |
| --- | --- | --- | --- |
| `main` | Nhánh chính, mặc định; mọi code merge vào đây | — | — |
| `feature/<mã>-mo-ta` | Làm một task | `main` → `main` | PR, squash merge |
| `fix/<mã>-mo-ta` | Sửa lỗi tester báo | `main` → `main` | PR, squash merge |
| `chot/QD-xx-mo-ta` | Đổi quy tắc đã chốt hoặc đổi spec (`data.mjs`) | `main` → `main` | PR, trưởng nhóm approve |

- `main` được bảo vệ: không push thẳng, không force push, không xoá.
- Mỗi nhánh chỉ làm một task. Tên nhánh chữ thường, không dấu, nối bằng gạch ngang.
- Commit/PR bắt đầu bằng mã task: `UC-07: thêm nút tạo thời khóa biểu`.
- Squash merge; xoá nhánh sau khi merge.

## 3. Checklist của task

Mỗi task có một file checklist: `docs/checklist/giai-doan-N/<mã>-....md`, cùng tên với file spec. File gồm các bước B1 → B6 và phần riêng của task (vị trí code, test tối thiểu, tiêu chí nghiệm thu).

| Ai | Tick ở đâu | Khi nào |
| --- | --- | --- |
| Dev | File checklist của task, commit cùng code trên nhánh của task | Trong lúc làm B1 → B6. **Chỉ mở PR khi B1 → B5 đã tick hết** |
| Người review | Mục "Review" trong mô tả PR | Bước B6 |
| Tester | Cột tình trạng trong bảng phân công | Bước kiểm thử |

Quy tắc:
- Tick `[x]` khi đã làm thật. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)".
- Câu hỏi đã hỏi, quyết định của trưởng nhóm, phần để lại cho task khác: ghi ở mục "Ghi chú" cuối file.
- Người review đối chiếu checklist với code; mục đã tick mà code chưa làm thì yêu cầu sửa.
- File checklist **sinh từ `data.mjs`**; nếu đã tick thì đừng chạy lại generator đè lên (hoặc chạy trên bản sao).

## 4. Các bước

### B1 – Nhận task
1. Xem task được giao và tình trạng "Đã giao"; đổi sang "Đang làm", điền Dev/Nhánh.
2. Kiểm tra cột "Phụ thuộc": mọi task phụ thuộc phải "Đã kiểm thử" hoặc "Hoàn thành". Chưa đủ thì báo người giao.
3. Tạo nhánh từ `main` mới nhất.

### B2 – Đọc spec
Đọc theo thứ tự:
1. File spec của task trong `docs/spec/giai-doan-N/` (danh sách và thứ tự ở `docs/spec/README.md`): mô tả, điều kiện trước, luồng chính, ngoại lệ, tiêu chí nghiệm thu, test tối thiểu.
2. [`QUY_TAC_DA_CHOT.md`](QUY_TAC_DA_CHOT.md), đặc biệt QĐ-01 (read-only), QĐ-06 (đọc dữ liệu), QĐ-08 (solver).
3. Chỗ chưa rõ: **hỏi trước khi code**, không tự đoán nghiệp vụ. Nếu câu trả lời làm đổi spec: sửa `docs/_nguon/data.mjs` trên nhánh `chot/`, chạy lại generator, mở PR riêng.

### B3 – Code
```bash
git switch main
git pull
git switch -c feature/UC-07-tao-thoi-khoa-bieu-tu-dong
```
Thứ tự gợi ý: type/kiểu dữ liệu → parser/service → IPC → component UI → kiểm tra read-only.

Quy tắc chính (chi tiết ở QĐ-04, QĐ-06, QĐ-10):
- Logic đọc/parse/solve nằm ở service; component UI chỉ hiển thị và gọi IPC.
- Mọi truy cập web đi qua lớp automation read-only; **không** thêm lệnh click nút ghi.
- Không lưu mật khẩu ra đĩa/log.
- Không commit `.env`, dữ liệu thật, hay fixture chứa thông tin thật.

### B4 – Viết test
| Loại | Thư mục | Tối thiểu |
| --- | --- | --- |
| Unit | `tests/unit/` | Parser lịch, tiện ích thời gian, solver (ràng buộc + nghiệm khác), service đọc dữ liệu |
| Component/UI | `tests/ui/` | Luồng chính của màn hình (chọn môn, tạo TKB) bằng fixture |
| E2E | `tests/e2e/` | Toàn luồng với fixture HTML/modal lưu sẵn, **không gọi mạng thật**, khẳng định không thao tác ghi |

- Mỗi tiêu chí nghiệm thu có ít nhất một test, tên dễ đối chiếu.
- Không gọi `dktt.vimaru.edu.vn` thật trong test; dùng fixture đã làm sạch.

### B5 – Tự kiểm trước khi mở PR
- [ ] Đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [ ] Đạt mọi tiêu chí nghiệm thu của spec.
- [ ] `npm run typecheck` và `npm run lint` sạch.
- [ ] `npm test` xanh (riêng T-09: `npm run test:e2e`).
- [ ] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [ ] Đã rebase theo `main` mới nhất.

### B6 – Pull request và review
- **Tiêu đề:** `UC-07: Tạo thời khóa biểu tự động`.
- **Mô tả:** link tới file checklist; thay đổi chính; cách kiểm thử; tiêu chí nghiệm thu; ảnh chụp màn hình (nếu có UI).
- **File checklist** nằm trong PR, B1 → B5 đã tick.

Người review kiểm: code khớp spec, không làm ngoài phạm vi; route/IPC có kiểm tra đầu vào; **không có thao tác ghi**; không lộ secret; test đủ. Đủ approve + CI xanh thì squash merge, xoá nhánh, chuyển "Đang kiểm thử".

## 5. Lệnh build/test

```bash
npm run dev            # chạy dev
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm test               # unit + component (vitest)
npm run test:e2e       # e2e (playwright test) - dùng fixture
npm run build          # build production
```

## 6. Đóng gói & phát hành (từ đợt 3)

```bash
npm run dist:linux     # AppImage / deb
npm run dist:win       # NSIS / portable (build trên Windows)
```

- Build mỗi nền tảng trên đúng OS; máy đích **không cần cài Node/Electron**.
- Smoke test trên máy sạch: mở app, đăng nhập, tải dữ liệu, tạo TKB, xuất phiếu.
- Tài liệu chạy: `README.md` ở gốc repo.

## 7. Chưa chốt

1. Nền tảng git/CI (GitHub Actions hay khác) và nơi lưu bảng phân công.
2. Có đóng gói bản ký số (code signing) cho Windows/Linux hay không.
3. Có dùng SQLite thay JSON cho cache khi dữ liệu lớn hay giữ JSON.
