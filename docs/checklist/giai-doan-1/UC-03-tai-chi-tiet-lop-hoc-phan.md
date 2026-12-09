# Checklist UC-03: Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)

| | |
| --- | --- |
| Spec | [UC-03](../../spec/giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md) |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-03-tai-chi-tiet-lop-hoc-phan` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-02.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-03-tai-chi-tiet-lop-hoc-phan`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/UC-03-tai-chi-tiet-lop-hoc-phan.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Hàm `openCourseModal(page, code)` chỉ mở modal.
- Hàm `parseSections(modal)` nhận diện Nxx/Nxx.THn và 1–2 dòng lịch.
- Gộp bundle theo Nxx; lưu cohort.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Parse từ mẫu modal thật đã lưu.
- [x] Bundle + TH1/TH2.
- [x] Không có thao tác ghi.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-03: Tải chi tiết lớp học phần (lịch, GV, sĩ số, bundle)`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Đã đăng nhập thật vào dktt.vimaru.edu.vn và kiểm chứng: regId dạng hex, chương trình 67 môn/8 học kỳ, modal lớp N04+TH1 parse đúng lịch/GV/sĩ số. Parser nhận diện cột theo tiêu đề thật ('#', 'Học phần', 'TCHT', 'Trạng thái', 'Thời gian & Địa điểm', 'Giảng viên', 'Đã ĐK') và tên lớp dạng 'Môn (N04)'. Fixture trong repo là dữ liệu mẫu đã làm sạch, không chứa dữ liệu thật. Squash merge cục bộ.
- (fix UX) Modal thật có dòng tiếp nối chỉ chứa lịch của buổi 2 (môn thể thao); parser nối các dòng này vào lớp trước và đọc modal tới khi ổn định để không mất buổi. Regex lịch không nuốt buổi kế tiếp; cache schema nâng lên v3 để bỏ section cũ thiếu buổi. Đã kiểm chứng thật môn điền kinh 27102: Thứ 3 tiết 9,10 (DK4) và Thứ 5 tiết 9,10 (DK4).
- (fix) Modal Vimaru mặc định bật **“Lọc lớp không trùng thời gian”**, làm ẩn nhiều lớp/GV. App tự bấm tắt bộ lọc trước khi parse. Đã kiểm chứng thật: 17414 Quản lý dự án CNTT từ 1 → 3 lớp, 2 GV; 27101 bơi lội từ 0 → 18 lớp, 3 GV; 27102 điền kinh 68 lớp, 10 GV. Cache schema nâng lên v5 để bỏ dữ liệu cũ thiếu lớp.
