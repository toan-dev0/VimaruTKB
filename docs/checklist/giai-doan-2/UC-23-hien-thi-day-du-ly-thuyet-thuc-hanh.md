# Checklist UC-23: Hiển thị đầy đủ Lý thuyết/Thực hành và nhãn TH trên lưới

| | |
| --- | --- |
| Spec | [UC-23](../../spec/giai-doan-2/UC-23-hien-thi-day-du-ly-thuyet-thuc-hanh.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-23-hien-thi-day-du-ly-thuyet-thuc-hanh` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-03, UC-09, UC-22.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-23-hien-thi-day-du-ly-thuyet-thuc-hanh`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-2/UC-23-hien-thi-day-du-ly-thuyet-thuc-hanh.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- detailRows từ Section.components.
- TimetableGrid map block theo component.
- Cột Loại lớp.
- Test UI/real.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Tách dòng LT/TH.
- [x] Giờ/phòng/GV từng thành phần.
- [x] Nhãn (TH1).
- [x] Real 10 dòng.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-23: Hiển thị đầy đủ Lý thuyết/Thực hành và nhãn TH trên lưới`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. Bảng chi tiết tách từng component LT/TH với giờ/phòng/GV riêng, thêm cột Loại lớp; lưới ghi (TH1) ở ô thực hành. Kiểm chứng thật 7 môn: 10 dòng chi tiết, có Lý thuyết/Thực hành, nhãn (TH1) đúng. 219 test + 2 E2E. Phát hành v0.6.1.
