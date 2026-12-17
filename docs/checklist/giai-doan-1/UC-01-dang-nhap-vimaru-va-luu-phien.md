# Checklist UC-01: Đăng nhập Vimaru (read-only) & lưu phiên

| | |
| --- | --- |
| Spec | [UC-01](../../spec/giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md) |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-01-dang-nhap-vimaru-va-luu-phien` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-01, T-03.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-01-dang-nhap-vimaru-va-luu-phien`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/UC-01-dang-nhap-vimaru-va-luu-phien.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- IPC `auth:login` nhận mã SV + mật khẩu, chỉ dùng trong RAM.
- Dùng BrowserSession của T-03 để submit và kiểm tra.
- Lưu storage_state; tuyệt đối không lưu mật khẩu.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Đăng nhập đúng và sai.
- [x] Không lưu mật khẩu.
- [x] Khôi phục phiên tạm để tải dữ liệu.
- [x] Giữ phiên để xếp lịch/tự đăng ký.
- [x] Báo vị trí hàng đợi.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-01: Đăng nhập Vimaru (read-only) & lưu phiên`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Mật khẩu chỉ nằm trong RAM lúc đăng nhập, không log/không ghi đĩa; chỉ lưu storage_state (cookie). Có test xác nhận file phiên không chứa mật khẩu. Squash merge cục bộ vào main.
