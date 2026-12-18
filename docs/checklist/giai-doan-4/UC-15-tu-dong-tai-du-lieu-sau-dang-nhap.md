# Checklist UC-15: Tự động tải toàn bộ dữ liệu sau đăng nhập

| | |
| --- | --- |
| Spec | [UC-15](../../spec/giai-doan-4/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap.md) |
| Phân hệ | B. Đọc dữ liệu Vimaru (Ingestion, read-only) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-13, UC-14.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-4/UC-15-tu-dong-tai-du-lieu-sau-dang-nhap.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- AccountManager.bootstrapCurrent tải kỳ hiện tại; prefetchRemainingAndLogout tải nền.
- AccountManager.logoutCurrent + BrowserSession.logout (best-effort).
- IPC data:bootstrap nhận tùy chọn remaining, trả cờ loggedOut và xoá cookie.
- App gọi bootstrap remaining sau khi vào app, hiển thị spinner/thanh tiến trình.
- Sections dùng cache trước để không xếp hàng sau tải nền.
- Cache schema mới để bỏ sections cũ thiếu dữ liệu.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Bootstrap tự động kỳ hiện tại.
- [x] Vào app trước khi tải nền xong.
- [x] Có animation ở màn hình chờ.
- [x] Tải nền đủ sections của các học kỳ còn lại.
- [x] Giữ phiên sau khi tải nền để tự đăng ký.
- [x] Chỉ tải kỳ cùng chẵn/lẻ và ≤ hiện tại.
- [x] Tạm dừng tải nền khi đăng ký.
- [x] Xếp lịch được trong khi tải nền.
- [x] Lỗi mạng dùng cache.
- [x] Nhóm tự nạp.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-15: Tự động tải toàn bộ dữ liệu sau đăng nhập`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub. App tự bootstrap sau đăng nhập/khôi phục phiên: refresh chương trình + prefetch toàn bộ lớp của học kỳ hiện tại, khóa tải sections theo tài khoản, màn hình chờ và cảnh báo môn không tải được. Bỏ nút Tải dữ liệu/Tải danh sách GV; Planner và từng tài khoản Học chung tự tải GV. Cache schema v4 để bỏ sections cũ thiếu dữ liệu. Kiểm chứng thật: bootstrap ~5.6s, 11/15 môn HK4 có lớp (4 môn không có lớp/đã đạt), 17212 có 3 GV, 27102 có 5 GV, tránh/ưu tiên GV đúng. 176 test + 2 E2E xanh. Squash merge cục bộ.
- (bổ sung sau kiểm thử) Sự kiện toàn cục `auth:expired` tự đưa về màn hình đăng nhập kèm thông báo khi phiên hết hạn; thanh tab chỉ hiện khi dữ liệu sẵn sàng. Tự nạp toàn bộ lớp của học kỳ hiện tại; học kỳ khác tự tải khi chọn môn. Môn không có lớp hiển thị thông báo rõ thay vì im lặng. Giảm thời gian chờ đóng modal.
- (bổ sung) Phân biệt môn **chưa mở lớp** (modal mở thành công nhưng 0 dòng) với **tải lỗi**; thông báo nêu tên môn. Đã đối chiếu thật: 27101 Kỹ thuật bơi lội, 27202 Kỹ thuật cầu lông, 27204 Kỹ thuật bóng đá có modal 0 dòng; 27102 có 10 dòng.
- (fix) Prefetch tự tắt bộ lọc trùng lịch của từng modal nên lấy đủ lớp/giảng viên; thông báo “chưa mở lớp” chỉ còn khi modal thật sự 0 dòng sau khi tắt lọc.
