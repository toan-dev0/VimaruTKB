# Checklist UC-21: Đổi tòa cần tiết nghỉ trong mỗi buổi sáng/chiều

| | |
| --- | --- |
| Spec | [UC-21](../../spec/giai-doan-2/UC-21-rang-buoc-cung-toa-trong-moi-buoi.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-21-rang-buoc-cung-toa-trong-moi-buoi` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-07, UC-19.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-21-rang-buoc-cung-toa-trong-moi-buoi`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-2/UC-21-rang-buoc-cung-toa-trong-moi-buoi.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- buildingOfRoom + halfDayOf; kiểm tra cuối nghiệm.
- sportCourses từ groupOf, truyền vào solve/joint.
- UI note quy tắc tòa.
- Suggestion chọn lớp cùng tòa.
- Cập nhật test/README.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Mã tòa cụ thể.
- [x] Liền kề khác tòa bị loại.
- [x] Đổi tòa có tiết nghỉ hợp lệ.
- [x] Thể chất với B cần tiết nghỉ.
- [x] Thể chất A/C ưu tiên tiết nghỉ.
- [x] Real 7 môn.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-21: Đổi tòa cần tiết nghỉ trong mỗi buổi sáng/chiều`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. Mã tòa cụ thể; đổi tòa cần ≥1 tiết nghỉ; thể chất tối đa 1 buổi, không liền kề B (có tiết nghỉ thì được), ưu tiên tiết nghỉ khi gần A/C. Real 7 môn hợp lệ; 29 test solver. Phát hành v0.5.2.
