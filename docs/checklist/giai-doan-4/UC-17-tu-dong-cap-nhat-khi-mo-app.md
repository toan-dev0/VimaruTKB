# Checklist UC-17: Tự động cập nhật khi mở app qua GitHub Releases

| | |
| --- | --- |
| Spec | [UC-17](../../spec/giai-doan-4/UC-17-tu-dong-cap-nhat-khi-mo-app.md) |
| Phân hệ | A. Nền tảng (Foundation) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-17-tu-dong-cap-nhat-khi-mo-app` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-08, UC-16.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-17-tu-dong-cap-nhat-khi-mo-app`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-17-tu-dong-cap-nhat-khi-mo-app.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- electron-updater + publish GitHub; app-update.yml.
- updater.ts phát sự kiện trạng thái qua IPC.
- UpdateBanner + card Cập nhật trong Settings.
- Workflow release theo tag, build matrix Linux/Windows.
- Script release:patch/minor/major (commit + tag + push).

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Kiểm tra khi mở.
- [x] Banner tải xong.
- [x] Settings kiểm tra tay.
- [x] Tag/version khớp.
- [x] Build workflow.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-17: Tự động cập nhật khi mở app qua GitHub Releases`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. electron-updater 6.8.11, publish GitHub toan-main0/VimaruTKB; kiểm tra sau 8 giây mỗi lần mở bản đóng gói; tự tải, banner khởi động lại, Settings kiểm tra thủ công. Workflow tag v* build Linux/Windows, upload artifact và tạo release kèm latest*.yml; tên artifact không dấu cách. Version 0.2.0. Đã xác minh local: latest-linux.yml, app-update.yml và electron-updater trong asar. 196 test + 2 E2E xanh. Squash/commit+push + tag v0.2.0.
- (kiểm chứng phát hành) Đã push main + tag `v0.2.0`; GitHub Actions hoàn tất thành công và tạo release kèm `latest.yml`, `latest-linux.yml`, AppImage, setup/portable Windows. Chạy app đóng gói 0.2.0 gọi `getUpdateStatus` trả `latest`, xác nhận đọc đúng GitHub Release.
- (fix) Kiểm tra cập nhật ngay khi mở app; bỏ độ trễ 8 giây. Phát hành v0.5.3.
