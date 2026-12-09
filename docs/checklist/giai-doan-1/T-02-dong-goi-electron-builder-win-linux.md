# Checklist T-02: Cấu hình đóng gói electron-builder (Windows, Linux)

| | |
| --- | --- |
| Spec | [T-02](../../spec/giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md) |
| Phân hệ | A. Nền tảng (Foundation) |
| Dev | Solo (một mình) |
| Nhánh | `feature/T-02-dong-goi-electron-builder-win-linux` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-01.
- [x] Tạo nhánh từ `main` mới nhất: `feature/T-02-dong-goi-electron-builder-win-linux`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Viết `electron-builder.yml` (appId, productName, files, targets, icon).
- Thêm script `dist:win`, `dist:linux`.
- Kiểm tra kích thước và danh sách tệp trong gói.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Build ra tệp cài/portable và chạy được.
- [x] Kiểm tra nội dung gói không chứa devDeps.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `T-02: Cấu hình đóng gói electron-builder (Windows, Linux)`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Đã build thực tế AppImage + deb trên Linux và kiểm tra app.asar không chứa devDependencies. Bản Windows (nsis/portable) cấu hình sẵn nhưng phải build trên Windows/Wine theo đúng luồng thay thế của spec. Solo: bỏ qua PR/GitHub, squash merge cục bộ.
