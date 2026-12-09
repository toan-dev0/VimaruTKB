# Checklist T-03: Lớp automation read-only & quản lý phiên

| | |
| --- | --- |
| Spec | [T-03](../../spec/giai-doan-1/T-03-lop-automation-read-only-va-phien.md) |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Dev | Solo (một mình) |
| Nhánh | `feature/T-03-lop-automation-read-only-va-phien` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-01.
- [x] Tạo nhánh từ `main` mới nhất: `feature/T-03-lop-automation-read-only-va-phien`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/T-03-lop-automation-read-only-va-phien.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Tạo lớp `BrowserSession` (mở/đọc/đóng) dùng chung.
- Cấu hình chờ selector thay cho networkidle.
- Lưu/khôi phục `storage_state` trong userData.
- Ghi chú rõ trong code: read-only.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Đọc dữ liệu khi có phiên hợp lệ.
- [x] Khôi phục phiên không cần đăng nhập lại.
- [x] Xử lý lỗi circuit/mạng có kiểm soát.
- [x] Rà soát mã: không có hành động ghi.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `T-03: Lớp automation read-only & quản lý phiên`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Retry circuit giới hạn 2 lần, chặn host ngoài dktt.vimaru.edu.vn, có test quét mã nguồn automation không chứa thao tác ghi. Squash merge cục bộ vào main.
