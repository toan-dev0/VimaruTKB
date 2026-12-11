# Checklist T-06: Bộ giải CSP thuần TypeScript

| | |
| --- | --- |
| Spec | [T-06](../../spec/giai-doan-2/T-06-bo-giai-csp-thuan-typescript.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/T-06-bo-giai-csp-thuan-typescript` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-04, T-05.
- [x] Tạo nhánh từ `main` mới nhất: `feature/T-06-bo-giai-csp-thuan-typescript`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-2/T-06-bo-giai-csp-thuan-typescript.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Viết `solve(input): Solution | NoSolution`.
- Tách ràng buộc cứng khỏi hàm mục tiêu.
- Cài nogood/randomize cho nghiệm kế tiếp.
- Unit test + benchmark nhỏ.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Ràng buộc trùng lịch.
- [x] Ô người dùng chặn.
- [x] Trường hợp vô nghiệm.
- [x] Sinh nghiệm khác (nogood).
- [x] Lớp đã đầy vẫn được tính.
- [x] Hiệu năng.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `T-06: Bộ giải CSP thuần TypeScript`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. MRV backtracking; mỗi lớp có biến thể Lý thuyết + đúng 1 cohort TH; mục tiêu ít ngày/ít tiết trống/tránh tiết 9–10; hỗ trợ exclude (nogood); giới hạn thời gian; test hiệu năng 10 môn × 6 lớp < 1s. Squash merge cục bộ.
