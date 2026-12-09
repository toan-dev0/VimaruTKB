# Checklist UC-16: Thanh ủng hộ và nhắc ủng hộ không gây khó chịu

| | |
| --- | --- |
| Spec | [UC-16](../../spec/giai-doan-4/UC-16-thanh-ung-ho-va-nhac-donate.md) |
| Phân hệ | G. Ủng hộ phát triển |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-16-thanh-ung-ho-va-nhac-donate` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-07, UC-15.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-16-thanh-ung-ho-va-nhac-donate`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-16-thanh-ung-ho-va-nhac-donate.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- DonateStore lưu trạng thái cục bộ, có test fake thời gian.
- IPC donate:get/record/dismiss.
- DonateButton/DonateDialog/DonateToast; QR asset cục bộ.
- Planner chỉ gọi record sau khi có nghiệm đầu tiên.
- Cập nhật clear-data và tài liệu.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Đếm đủ 3 lần.
- [x] Cooldown 10 phút.
- [x] Không đếm lần khác/lỗi.
- [x] Tắt nhắc vĩnh viễn.
- [x] E2E mở QR.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-16: Thanh ủng hộ và nhắc ủng hộ không gây khó chịu`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub. Nút Ủng hộ luôn hiện ở header; modal QR dùng asset cục bộ src/renderer/src/assets/donate-qr.jpg, không gọi mạng. DonateStore lưu donate.json: generationCount, lastNoticeAt, dismissedForever; chỉ đếm lần bấm Tạo thời khóa biểu thành công (không đếm Tạo phương án khác/lỗi). Đủ 3 lần + cooldown 10 phút mới hiện toast; Không nhắc lại lưu vĩnh viễn. Có test store với thời gian giả, test UI/header/modal, E2E mở QR. Squash merge cục bộ.
