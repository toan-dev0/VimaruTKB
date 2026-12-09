# Checklist UC-18: Cải thiện UX/UI cho người không chuyên công nghệ

| | |
| --- | --- |
| Spec | [UC-18](../../spec/giai-doan-4/UC-18-cai-thien-ux-nguoi-khong-chuyen.md) |
| Phân hệ | H. Trải nghiệm người dùng |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-18-cai-thien-ux-nguoi-khong-chuyen` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-01, UC-04, UC-07, UC-13, UC-16.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-18-cai-thien-ux-nguoi-khong-chuyen`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-18-cai-thien-ux-nguoi-khong-chuyen.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Cập nhật Login với mô tả tài khoản, bảo mật, hiện/ẩn mật khẩu.
- Đổi nhãn tab và tiêu đề màn hình theo ngôn ngữ người dùng.
- Thêm guide-box ở Planner, help-card ở Settings.
- Đổi nhãn nút xuất file và header bảng/phiếu.
- Cập nhật test UI/E2E và README.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Login có domain/cam kết.
- [x] Tab nhãn mới.
- [x] Hướng dẫn nhanh.
- [x] Nhãn xuất file.
- [x] E2E luồng chính.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-18: Cải thiện UX/UI cho người không chuyên công nghệ`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. Đã rà soát toàn bộ text: Login nêu rõ tài khoản dktt.vimaru.edu.vn, cam kết bảo mật, hiện/ẩn mật khẩu; tab Môn học của tôi / Chọn môn đăng ký / Xếp thời khóa biểu / Xếp lịch nhóm; hướng dẫn nhanh trong Cài đặt; nhãn xuất Excel (CSV)/văn bản/lịch (.ics); bảng dùng Mã môn học/Tên môn học/Thời gian. 200 test + 2 E2E xanh. Phát hành v0.2.1 qua quy trình tag/CI.
- (kiểm chứng phát hành) Đã push main + tag `v0.2.1`; GitHub Actions thành công; release có AppImage/deb/setup/portable và latest*.yml. Chạy app đóng gói 0.2.0 kiểm tra thật: phát hiện `0.2.1`, tải từ 0% → 100% và trạng thái cuối `downloaded` sau ~32 giây.
- (bản vá 0.2.2) Đồng bộ thuật ngữ “Ghi nhớ đăng nhập” giữa màn hình đăng nhập và Cài đặt.
- (bổ sung) Cài đặt có mục Tài khoản và nút “Đăng nhập bằng tài khoản khác”; xoá phiên/mật khẩu đã nhớ của tài khoản cũ, quay về màn hình đăng nhập; dữ liệu tạm được giữ.
