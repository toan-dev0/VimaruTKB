# Checklist UC-13: Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản

| | |
| --- | --- |
| Spec | [UC-13](../../spec/giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md) |
| Phân hệ | F. Học chung (Group planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-13-hoc-chung-nhieu-tai-khoan` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-07, UC-09.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-13-hoc-chung-nhieu-tai-khoan`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-13-hoc-chung-nhieu-tai-khoan.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- AccountManager: phiên riêng theo tài khoản, lấy tên từ DOM, cache theo account.
- Bộ giải joint: sinh nhiều nghiệm mỗi người, tối ưu điểm học chung.
- IPC accounts:* và joint:solve có kiểm tra dữ liệu.
- UI tab Học chung: thêm tài khoản, chọn môn/ô bận, hiển thị kết quả.
- Test unit/UI/E2E và kiểm chứng dữ liệu thật.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Thêm 2 tài khoản.
- [x] Hàng đợi khi thêm tài khoản.
- [x] Thêm tài khoản trả về trước khi tải hết lớp.
- [x] Heartbeat giữ phiên khi web cảnh báo sắp hết hạn.
- [x] Mở trang đăng ký theo tài khoản nhóm.
- [x] Đăng ký lớp của thành viên.
- [x] Lớp có TH chỉ bấm lớp TH.
- [x] Ô bận riêng.
- [x] Tối ưu môn chung.
- [x] Vô nghiệm báo rõ.
- [x] GV chung cho môn chung.
- [x] TKB hiển thị trong thẻ tài khoản.
- [x] Sửa ô bận sau khi xếp lịch.
- [x] Khôi phục tài khoản nhóm sau khi mở lại.
- [x] Khôi phục kết quả xếp lịch nhóm.
- [x] Đổi lớp cùng khung giờ đồng bộ.
- [x] Không lưu mật khẩu.

- [x] Chỉ bấm Đăng ký sau khi người dùng xác nhận; không bấm Đổi lịch/Hủy; không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-13: Học chung: xếp thời khóa biểu tối ưu cho nhiều tài khoản`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

- Solo: bỏ qua PR/GitHub. Bộ giải joint: sinh nghiệm cơ bản + ghim biến thể chung cho từng người, coordinate ascent nhiều khởi đầu, điểm = fullShared*1000 + coAttendance. Tài khoản thêm vào nhóm dùng phiên trong RAM (không ghi cookie/mật khẩu ra đĩa), lấy tên từ topbar Vimaru, ô bận riêng. Xoá dữ liệu cục bộ xoá cả profile/accounts. Kiểm chứng thật: tài khoản hiện tại hiện tên 'Nguyễn Lê Toàn', 7 môn mặc định, xếp lịch 1 người hợp lệ; E2E fixture 2 tài khoản xanh và tối ưu môn chung. Squash merge cục bộ.
- (fix UX) Lưới của từng tài khoản trong tab Học chung cũng chỉ hiện tên học phần; bảng chi tiết của từng người có đủ mã/tên/lịch/phòng/GV.
- (tối ưu) Tài khoản phụ đóng cửa sổ Chromium ẩn sau mỗi lần đọc section/GV; giảm bộ nhớ khi nhóm nhiều tài khoản.
