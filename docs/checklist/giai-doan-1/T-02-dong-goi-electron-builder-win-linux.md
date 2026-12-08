# Checklist T-02: Cấu hình đóng gói electron-builder (Windows, Linux)

| | |
| --- | --- |
| Spec | [T-02](../../spec/giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md) |
| Phân hệ | A. Nền tảng (Foundation) |
| Dev | |
| Nhánh | `feature/T-02-dong-goi-electron-builder-win-linux` |
| PR | |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [ ] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [ ] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-01.
- [ ] Tạo nhánh từ `dev` mới nhất: `feature/T-02-dong-goi-electron-builder-win-linux`.

## B2. Đọc spec

- [ ] Đọc hết [spec](../../spec/giai-doan-1/T-02-dong-goi-electron-builder-win-linux.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [ ] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [ ] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Viết `electron-builder.yml` (appId, productName, files, targets, icon).
- Thêm script `dist:win`, `dist:linux`.
- Kiểm tra kích thước và danh sách tệp trong gói.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [ ] Build ra tệp cài/portable và chạy được.
- [ ] Kiểm tra nội dung gói không chứa devDeps.

- [ ] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [ ] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [ ] Đạt mọi tiêu chí nghiệm thu của spec.
- [ ] `npm run typecheck` và `npm run lint` sạch.
- [ ] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [ ] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [ ] Đã rebase theo `dev` mới nhất.

## B6. Mở pull request

- [ ] Tiêu đề PR: `T-02: Cấu hình đóng gói electron-builder (Windows, Linux)`.
- [ ] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [ ] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [ ] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- 
