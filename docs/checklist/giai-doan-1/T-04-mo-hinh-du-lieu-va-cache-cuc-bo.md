# Checklist T-04: Mô hình dữ liệu chuẩn hoá & cache cục bộ

| | |
| --- | --- |
| Spec | [T-04](../../spec/giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md) |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Dev | Solo (một mình) |
| Nhánh | `feature/T-04-mo-hinh-du-lieu-va-cache-cuc-bo` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-02, UC-03.
- [x] Tạo nhánh từ `main` mới nhất: `feature/T-04-mo-hinh-du-lieu-va-cache-cuc-bo`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-1/T-04-mo-hinh-du-lieu-va-cache-cuc-bo.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Định nghĩa type trong `src/shared/types.ts`.
- Lưu/đọc cache trong `app.getPath('userData')`.
- Kèm version + timestamp; xử lý lỗi đọc cache.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Round-trip dữ liệu.
- [x] Đọc offline.
- [x] Cache version cũ không làm hỏng UI.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `T-04: Mô hình dữ liệu chuẩn hoá & cache cục bộ`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Cache JSON trong userData/data, ghi atomic, schemaVersion + fetchedAt, stale sau 6 giờ, version cũ/hỏng bị bỏ qua an toàn, đọc offline. Squash merge cục bộ.
- (tối ưu) Thêm setSectionsMany để ghi section nhiều môn trong một lần; tránh O(n²) đọc/ghi JSON khi prefetch lớp.
