# Checklist UC-20: Chọn môn xuyên nhiều học kỳ

| | |
| --- | --- |
| Spec | [UC-20](../../spec/giai-doan-1/UC-20-chon-mon-xuyen-nhieu-hoc-ky.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-20-chon-mon-xuyen-nhieu-hoc-ky` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-06, UC-07.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-20-chon-mon-xuyen-nhieu-hoc-ky`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/UC-20-chon-mon-xuyen-nhieu-hoc-ky.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- SelectCourses dùng toàn bộ semesters cho toggle thể thao.
- Selected chips + tab học kỳ có đếm.
- Planner map mã môn → học kỳ.
- GroupPlanner giữ selections khi đổi kỳ.
- Cập nhật test UI/E2E, README.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Giữ lựa chọn.
- [x] Chọn thêm kỳ khác.
- [x] Dải môn đã chọn.
- [x] Planner tóm tắt.
- [x] Thể thao xuyên kỳ.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-20: Chọn môn xuyên nhiều học kỳ`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. SelectCourses giữ selection khi đổi kỳ, dải Môn đã chọn theo học kỳ, tab đếm môn đã chọn, thể thao loại trừ toàn bộ kỳ; Planner tóm tắt học kỳ; GroupPlanner giữ selection khi đổi kỳ. Kiểm chứng thật: 7 môn HK4 + Xử lý ảnh HK6, chuyển kỳ vẫn giữ, Planner báo 2 học kỳ. 204 test + 2 E2E xanh. Phát hành v0.4.0.
