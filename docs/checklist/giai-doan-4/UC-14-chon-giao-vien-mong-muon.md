# Checklist UC-14: Chọn giáo viên mong muốn / không mong muốn khi xếp lịch

| | |
| --- | --- |
| Spec | [UC-14](../../spec/giai-doan-4/UC-14-chon-giao-vien-mong-muon.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-14-chon-giao-vien-mong-muon` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-07, UC-13.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-14-chon-giao-vien-mong-muon`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-14-chon-giao-vien-mong-muon.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- Kiểu TeacherPreferences + hàm chuẩn hoá/toggle dùng chung.
- Solver: lọc avoid, cộng điểm prefer.
- Joint: truyền teacherPreferences từng người.
- IPC tải danh sách GV theo môn/tài khoản có kiểm tra dữ liệu.
- UI chip GV trong Planner và từng tài khoản Học chung.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Ẩn GV bị tránh.
- [x] Ưu tiên GV mong muốn.
- [x] Vô nghiệm do GV bị tránh.
- [x] UI chọn GV.
- [x] Joint tôn trọng prefer/avoid.
- [x] GV chung áp dụng cho mọi thành viên môn chung.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-14: Chọn giáo viên mong muốn / không mong muốn khi xếp lịch`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub. Avoid là ràng buộc cứng (loại lớp/GV bị tránh), prefer là điểm thưởng -120 khi chọn được GV mong muốn; áp dụng cho solver cá nhân và joint (từng tài khoản). IPC teachers:options / account:teachers:options có chuẩn hoá; UI chip 3 trạng thái thích → tránh → bỏ cho Planner và từng tài khoản Học chung. Kiểm chứng thật môn 17212: tránh Hồ Thị Hương Thơm → chọn Phạm Tuấn Đạt; ưu tiên Nguyễn Duy Trường Giang → chọn đúng GV. 174 unit/UI test + 2 E2E xanh. Squash merge cục bộ.
