# Checklist UC-12: Cài đặt: nhớ đăng nhập & xoá dữ liệu cục bộ

| | |
| --- | --- |
| Spec | [UC-12](../../spec/giai-doan-3/UC-12-cai-dat-nho-dang-nhap-va-xoa-du-lieu.md) |
| Phân hệ | E. Cài đặt (Settings) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-12-cai-dat-nho-dang-nhap-va-xoa-du-lieu` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-01.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-12-cai-dat-nho-dang-nhap-va-xoa-du-lieu`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-3/UC-12-cai-dat-nho-dang-nhap-va-xoa-du-lieu.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Dùng `keytar`/keyring cho mật khẩu (nếu bật nhớ).
- Nút xoá dữ liệu xoá userData liên quan.
- Kiểm tra không còn plaintext trong đĩa.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Bật/tắt nhớ đăng nhập.
- [x] Nút Đăng xuất.
- [x] Xoá dữ liệu.
- [x] Không plaintext.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-12: Cài đặt: nhớ đăng nhập & xoá dữ liệu cục bộ`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Dùng Electron safeStorage (OS keyring) thay keytar để tránh native dep; mật khẩu chỉ lưu khi bật nhớ và keyring khả dụng, không plaintext; keyring không khả dụng chỉ lưu phiên. Xoá dữ liệu xoá cache/phiên/ô bận/settings/credentials + clear cookie partition. Squash merge cục bộ.
