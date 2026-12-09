# Checklist UC-19: Thư viện khung giờ & tạo phương án khác không lặp bố cục

| | |
| --- | --- |
| Spec | [UC-19](../../spec/giai-doan-2/UC-19-thu-vien-khung-gio-va-phuong-an-khac.md) |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Dev | Solo (một mình) |
| Nhánh | `feature/UC-19-thu-vien-khung-gio-va-phuong-an-khac` |
| PR | Không dùng – solo, squash merge cục bộ vào main |

Cách dùng (WORKFLOW.md mục 3): đổi `[ ]` thành `[x]` khi xong và commit file này cùng code. Mục không áp dụng thì vẫn tick và ghi "(không áp dụng)". Chỉ mở PR khi B1 → B5 đã tick hết. Phần review nằm trong mô tả PR; kết quả kiểm thử ghi trong bảng phân công.

## B1. Nhận task

- [x] Task đã giao cho mình; đổi tình trạng sang "Đang làm", điền Dev và Nhánh ở bảng đầu file này.
- [x] Các task phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành": UC-08, UC-09.
- [x] Tạo nhánh từ `main` mới nhất: `feature/UC-19-thu-vien-khung-gio-va-phuong-an-khac`.

## B2. Đọc spec

- [x] Đọc hết [spec](../../spec/giai-doan-2/UC-19-thu-vien-khung-gio-va-phuong-an-khac.md), gồm luồng chính, ngoại lệ và tiêu chí nghiệm thu.
- [x] Đọc [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md) và mục liên quan trong [WORKFLOW.md](../../WORKFLOW.md).
- [x] Chỗ chưa rõ đã hỏi và có trả lời (ghi ở mục Ghi chú). Nếu câu trả lời làm đổi spec: dừng, sửa `docs/_nguon/data.mjs` trên nhánh `chot/`.

## B3. Code

- layoutKeyOf/solutionLayoutKey; distinctLayouts + excludeLayoutKeys.
- PlanGallery mini timetable + chọn phương án.
- Planner ghép nghiệm khi tải thêm.
- IPC/giải mã payload; fixture E2E.
- Cập nhật tài liệu/README.

## B4. Test

Mỗi dòng ít nhất một test, lấy từ mục "Test tối thiểu" của spec:

- [x] Gộp layout.
- [x] Loại layout đã xem.
- [x] Gallery chọn.
- [x] Tạo thêm không lặp.
- [x] Real 12/24 thẻ.

- [x] Không thực hiện thao tác ghi lên tài khoản (không click Đăng ký/Đổi lịch/Hủy); không gọi mạng thật ngoài `dktt.vimaru.edu.vn`.

## B5. Tự kiểm trước khi mở PR

- [x] Đã đi hết luồng chính và từng ngoại lệ, đúng vai trò.
- [x] Đạt mọi tiêu chí nghiệm thu của spec.
- [x] `npm run typecheck` và `npm run lint` sạch.
- [x] Test xanh (`npm test`; riêng T-09: `npm run test:e2e`).
- [x] Không lộ mật khẩu/secret; không commit dữ liệu thật.
- [x] Đã rebase theo `main` mới nhất.

## B6. Mở pull request

- [x] Tiêu đề PR: `UC-19: Thư viện khung giờ & tạo phương án khác không lặp bố cục`.
- [x] Mô tả PR theo mẫu: link tới file checklist này, thay đổi chính, cách kiểm thử, tiêu chí nghiệm thu.
- [x] File checklist này nằm trong PR, các mục B1 → B5 đã tick.
- [x] Cập nhật tình trạng sang "Chờ review" và dán link PR.

## Ghi chú

Câu hỏi đã hỏi và trả lời, quyết định của trưởng nhóm, phần cố ý để lại cho task khác:

-
- Solo: bỏ qua PR/GitHub review. Solver thêm layoutKey, distinctLayouts, excludeLayoutKeys; Planner hiện PlanGallery 12 thẻ, chọn ngay; Tạo phương án khác chỉ thêm khung giờ mới. Đã kiểm chứng thật: 12 thẻ ban đầu, chọn thẻ 2 đổi lịch, bấm thêm thành 24 thẻ, không lặp bố cục. 203 test + 2 E2E xanh. Phát hành v0.3.0.
- (kiểm chứng phát hành) Đã push main + tag `v0.3.0`; GitHub Actions thành công; release có AppImage/deb/setup/portable + latest*.yml. Bản đóng gói 0.2.2 phát hiện và tải xong 0.3.0 sau ~32 giây.
- (tối ưu) Giới hạn tối đa 48 khung giờ trong thư viện để tránh phình DOM/bộ nhớ khi bấm tạo thêm nhiều lần.
