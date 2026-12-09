# Checklist UC-21: Ràng buộc cùng tòa trong mỗi buổi sáng/chiều

| | |
| --- | --- |
| Spec | [UC-21](../../spec/giai-doan-2/UC-21-rang-buoc-cung-toa-trong-moi-buoi.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-21-rang-buoc-cung-toa-trong-moi-buoi` |
| PR | Không dùng – solo, squash merge cục bộ vào dev |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-07, UC-19.
- [x] Tạo nhánh từ `dev` mới nhất: `feature/UC-21-rang-buoc-cung-toa-trong-moi-buoi`.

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

- [x] Nhận diện tòa.
- [x] Khác tòa cùng buổi bị loại.
- [x] Cùng tòa/khác buổi hợp lệ.
- [x] Ngoại lệ thể chất.
- [x] Real 7 môn.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `dev` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-21: Ràng buộc cùng tòa trong mỗi buổi sáng/chiều`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. buildingOfRoom nhận A/B/C từ phòng; mỗi buổi sáng/chiều chỉ một tòa cho môn không thể chất; thể chất tối đa 1 buổi, được cùng A/C không cùng B; sportCourses truyền vào solve/joint; UI ghi rõ. Kiểm chứng thật 7 môn vẫn có lịch hợp lệ; 25 test solver + full test; E2E xanh. Phát hành v0.5.0.
