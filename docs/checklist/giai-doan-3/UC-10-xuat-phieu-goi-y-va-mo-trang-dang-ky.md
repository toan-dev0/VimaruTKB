# Checklist UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký

| | |
| --- | --- |
| Spec | [UC-10](../../spec/giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md) |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-09.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-3/UC-10-xuat-phieu-goi-y-va-mo-trang-dang-ky.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Hàm dựng nội dung phiếu từ nghiệm.
- IPC mở URL bằng `shell.openExternal`.
- Xuất CSV/text qua hộp thoại lưu.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Nội dung phiếu.
- [x] Mở URL đúng regId.
- [x] Mở đăng ký theo tài khoản nhóm.
- [x] Tự động đăng ký đúng lớp sau xác nhận.
- [x] Lớp có TH chỉ bấm lớp TH.
- [x] Xuất file.

- [x] Chỉ bấm Đăng ký sau khi người dùng xác nhận; không bấm Đổi lịch/Hủy; không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Phiếu dựng từ nghiệm gồm mã môn/tên/mã lớp/lịch/phòng/GV, xuất CSV có BOM và text tab-separated; mở URL bằng shell.openExternal từ regId trong cache; nút mở trang ẩn khi chưa có regId. Đã kiểm chứng URL thật với regId hex. Squash merge cục bộ.
