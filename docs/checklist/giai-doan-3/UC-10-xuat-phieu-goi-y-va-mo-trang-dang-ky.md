# Checklist UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký

| | |
| --- | --- |
| Spec | [UC-10](../../spec/giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md) |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Dev | |
| Nhánh | `feature/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky` |
| PR | |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [ ] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [ ] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-09.
- [ ] Tạo nhánh từ `dev` mới nhất: `feature/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky`.

## B2. Đọc spec

- [ ] Đọc hết [spec](../../spec/giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [ ] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [ ] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Hàm dựng nội dung phiếu từ nghiệm.
- IPC mở URL bằng `shell.openExternal`.
- Xuất CSV/text qua hộp thoại lưu.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [ ] Nội dung phiếu.
- [ ] Mở URL đúng regId.
- [ ] Xuất file.

- [ ] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [ ] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [ ] Đạt mọi tiêu chí nghiệm thu của spec.
- [ ] `npm run typecheck` và `npm run lint` sạch.
- [ ] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [ ] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [ ] Đã rebase theo `dev` mới nhất.

## B6. Mở pull request

- [ ] Tiêu đề PR: `UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký`.
- [ ] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [ ] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [ ] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- 
