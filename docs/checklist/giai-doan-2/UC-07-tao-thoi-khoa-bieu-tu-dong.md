# Checklist UC-07: Tạo thời khóa biểu tự động

| | |
| --- | --- |
| Spec | [UC-07](../../spec/giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-07-tao-thoi-khoa-bieu-tu-dong` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": T-06, UC-05, UC-06.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-07-tao-thoi-khoa-bieu-tu-dong`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-2/UC-07-tao-thoi-khoa-bieu-tu-dong.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- IPC `solve:run` nhận input đã kiểm tra.
- Hiển thị kết quả qua UC-09.
- Lưu nghiệm hiện tại cho UC-08.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Luồng chuẩn ra nghiệm.
- [x] Vô nghiệm có thông báo.
- [x] Hiển thị chi tiết lớp.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-07: Tạo thời khóa biểu tự động`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. SectionsService mở modal chỉ xem từng môn, cache theo regId, môn lỗi modal bị bỏ qua; IPC kiểm tra input; solver chạy main; kết quả hiển thị phòng/GV qua ResultView. Đã đăng nhập thật và xác nhận modal lớp đọc đúng N04+TH1. Squash merge cục bộ.
- (fix sau T-09) Sửa race đọc modal: đóng modal cũ, xác minh modal chứa đúng mã môn trước khi parse; lỗi/không khớp không cache; nâng cache schema lên v2 để bỏ section bị nhiễm chéo. Đã kiểm chứng lại bằng tài khoản thật: cache section mỗi môn khác nhau và **7 môn mặc định tạo được TKB hợp lệ** (N03.TH1, N03, N02, N04.TH1, N01, N08, N07.TH1).
- (tối ưu) Mọi lượt tải section hiện tại đi qua khóa tài khoản dùng chung; không còn race giữa tự tải nền và bấm tạo lịch.
- (UC-21) Áp dụng ràng buộc cùng tòa mỗi buổi; môn thể chất có ngoại lệ A/C; truyền sportCourses vào solver.
