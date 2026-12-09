# Quy tắc đã chốt – VIMARU TKB

File này chứa các quyết định đã chốt của dự án. **Không ai được tự sửa.** Muốn thay đổi phải làm theo mục 1 và được trưởng nhóm duyệt.

Khi tài liệu khác (`WORKFLOW.md`, `docs/spec/**`) mâu thuẫn với file này thì **file này đúng**, và tài liệu kia phải sửa cho khớp.

Cập nhật: 09/12/2026.

## 1. Cách thay đổi một quy tắc

1. Mở nhánh `chot/QD-xx-mo-ta` tách từ `main` (dùng `chot/QD-moi-mo-ta` nếu là quy tắc mới).
2. Mở PR tiêu đề `QĐ-xx: <nội dung>`; mô tả ghi lý do, ảnh hưởng tới task/code đã có.
3. **Chỉ merge khi trưởng nhóm approve.**
4. Trong cùng PR: thêm một dòng vào mục 4 (Lịch sử thay đổi) và sửa các tài liệu liên quan cho khớp.
5. Không sửa quy tắc trong PR làm task.

Thay đổi spec cũng là thay đổi đã chốt: sửa `docs/_nguon/data.mjs`, chạy `node build_docs.mjs`, commit cả file sinh ra.

## 2. Phạm vi bị khoá

| File | Lý do |
| --- | --- |
| `docs/QUY_TAC_DA_CHOT.md` | File này |
| `docs/_nguon/data.mjs` | Nguồn của mọi spec: phạm vi, luồng, tiêu chí nghiệm thu, phụ thuộc, đợt |
| `docs/spec/**` | Sinh từ `data.mjs`, không sửa tay |
| `docs/checklist/**` | File làm việc, dev được tick nhưng không sửa cấu trúc |
| `CODEOWNERS`, cấu hình CI | Giữ cho các quy tắc này có hiệu lực |

## 3. Các quy tắc

### QĐ-01. Hướng đi
Xây một **app desktop chạy cục bộ trên Windows và Linux**. App **chỉ đọc** dữ liệu từ `dktt.vimaru.edu.vn` để dựng và gợi ý thời khóa biểu. **Không backend, không cloud, không gửi dữ liệu ra ngoài.** Người dùng **tự đăng ký học phần thủ công** trên web; app **không** thực hiện đăng ký.

### QĐ-02. Công nghệ
| Việc | Dùng |
| --- | --- |
| Nền tảng desktop | Electron + `electron-vite` |
| Ngôn ngữ | TypeScript (strict) |
| UI | React |
| Automation đọc dữ liệu | Chromium ẩn của Electron (`BrowserWindow` ẩn + CDP/`executeJavaScript`); không dùng Python/OR-Tools |
| Bộ giải lập lịch | TypeScript thuần (backtracking/CSP) |
| Lưu trữ cục bộ | JSON trong `app.getPath('userData')` (SQLite chỉ khi thật cần và được chốt bổ sung) |
| Đóng gói | `electron-builder` (NSIS/portable; AppImage/deb) |
| Test | Vitest (unit) + Playwright test (E2E với fixture) |

Thêm một package native/dịch vụ ngoài danh sách này phải đi theo mục 1.

### QĐ-03. Phạm vi
5 phân hệ A–E, **21 task**, chia **3 đợt** như trong `docs/_nguon/data.mjs` và `docs/spec/README.md`.
- Đợt 1: nền tảng + đọc dữ liệu (read-only).
- Đợt 2: bộ giải + giao diện lập thời khóa biểu.
- Đợt 3: xuất kết quả, cài đặt, đóng gói phát hành, kiểm thử E2E.

### QĐ-04. Kiến trúc
- Tách **main** (truy cập hệ điều hành, automation, lưu trữ), **preload** (cầu IPC tối thiểu), **renderer** (React UI).
- `contextIsolation = true`, `nodeIntegration = false`; renderer **không** truy cập Node trực tiếp, chỉ qua IPC đã khai báo kiểu.
- Logic đọc dữ liệu, parse, solver nằm ở tầng service (chạy main process hoặc module thuần dùng chung), không nhét vào component UI.
- Không dùng remote module; không `eval` dữ liệu từ web.

### QĐ-05. Dữ liệu cục bộ
- Kiểu chuẩn hoá: `Course`, `Section`, `Block` (thứ, danh sách tiết), `RegistrationTerm`.
- Lưu JSON theo kỳ/đợt trong `userData`, kèm `schemaVersion` và thời điểm tải.
- Đọc được **offline** từ cache; đánh dấu `stale` để gợi ý làm mới.
- Không lưu mật khẩu; chỉ lưu `storage_state` (cookie) và (tùy chọn) mật khẩu trong OS keyring khi người dùng bật "nhớ đăng nhập".

### QĐ-06. Đọc dữ liệu Vimaru (read-only)
- Trang là **Blazor Server**: chờ theo selector, **không** dùng `networkidle` (giữ WebSocket → treo).
- `regId` trong URL lấy **động** từ link "Đăng ký học phần", không hardcode.
- Mở modal danh sách lớp chỉ để **xem**; **tuyệt đối không** bấm nút `Đăng ký` / `Đổi lịch` / `Hủy đăng ký` trong dòng lớp.
- Section có thể gồm **bundle Lý thuyết + TH**; các `TH1/TH2` là **nhóm thay thế** (chọn 1), không cộng dồn.
- Môn thể thao có **2 buổi/tuần**: parse đủ cả hai dòng lịch.
- Quy ước tiết: **sáng = tiết 1–5, chiều = 6–10**.
- Chỉ thao tác trong cửa sổ đăng ký đang mở; tôn trọng giới hạn tần suất.

### QĐ-07. Bảo mật & dữ liệu cá nhân
- Mật khẩu **chỉ tồn tại trong RAM** đủ để đăng nhập; không ghi ra đĩa, không log.
- Nếu người dùng bật nhớ đăng nhập: lưu qua **OS keyring** (Windows Credential Manager / Linux Secret Service), không plaintext.
- Traffic mạng chỉ tới `dktt.vimaru.edu.vn`; **không** telemetry/analytics, không dịch vụ bên thứ ba.
- Không commit dữ liệu thật (HTML/cookie/tài khoản) vào repo; fixture test phải là dữ liệu giả đã làm sạch.

### QĐ-08. Bộ giải thời khóa biểu
- Ràng buộc cứng: mỗi môn chọn đúng 1 section; không trùng ô (thứ, tiết); không dùng ô người dùng đánh dấu bận; loại section đầy/bị loại; tôn trọng môn Đã đạt/Không đủ ĐK; nhóm thể thao chọn đúng 1.
- Mục tiêu (mềm): ít ngày đến trường, ít tiết trống, tránh tiết 9–10.
- Nút "Tạo cái khác" trả nghiệm chưa xuất hiện (nogood/randomize); hết nghiệm báo rõ.
- Hiệu năng mục tiêu: **< 1 giây** với dữ liệu một học kỳ thực tế.

### QĐ-09. Xuất kết quả & đăng ký thủ công
- App xuất **phiếu gợi ý đăng ký**: mã môn, mã lớp (`Nxx`/`Nxx.THn`), thứ–tiết, phòng, giảng viên.
- Nút mở thẳng `registration/{regId}/courses` bằng trình duyệt mặc định để người dùng **tự đăng ký**.
- Tùy chọn xuất `.ics` / ảnh / PDF thời khóa biểu.
- App **không** tự động đăng ký, không gửi form đăng ký.

### QĐ-10. Quy ước code
- TypeScript strict; ESLint + Prettier; CI chặn nếu sai.
- Tên kiểu/hàm dùng tiếng Anh ngắn gọn (`Course`, `Section`, `parseSchedule`, `solve`); chuỗi hiển thị bằng tiếng Việt.
- Component React PascalCase; hàm/biến camelCase.
- Không hardcode dữ liệu học kỳ/`regId`/mã môn trong UI.

### QĐ-11. Nhánh git
- `main` là nhánh chính và mặc định; mọi code merge vào `main` qua PR, **squash merge**.
- `main` được bảo vệ: không push thẳng, không force push, không xoá.
- Tên nhánh: `feature/<mã>-mo-ta`, `fix/<mã>-mo-ta`, `chot/QD-xx-mo-ta`.
- Tiêu đề PR/commit bắt đầu bằng mã task (`UC-07: ...`) hoặc mã quy tắc (`QĐ-xx: ...`).

### QĐ-12. Trạng thái task và phụ thuộc
- Tình trạng: Chưa giao → Đã giao → Đang làm → Chờ review → Đang kiểm thử → (Lỗi – trả lại main) → Đã kiểm thử → Hoàn thành; có thêm "Tạm dừng".
- Một task chỉ bắt đầu khi mọi task nó phụ thuộc đã "Đã kiểm thử" hoặc "Hoàn thành".

### QĐ-13. Spec là căn cứ
- Dev làm và tester kiểm theo spec của task trong `docs/spec/` (nguồn: `docs/_nguon/data.mjs`).
- Không tự thêm/bớt nghiệp vụ ngoài spec. Chỗ chưa rõ thì hỏi; nếu câu trả lời làm đổi spec thì sửa theo mục 1.

### QĐ-14. Định nghĩa hoàn thành
Một task chỉ "Hoàn thành" khi đủ cả:
1. Đạt toàn bộ tiêu chí nghiệm thu trong spec.
2. Có test: unit cho parser/solver/service; test cho luồng UI chính; E2E với fixture (khi tới đợt 3).
3. Không vi phạm **read-only** (không thao tác ghi lên tài khoản) và không lộ mật khẩu/dữ liệu.
4. Review được duyệt; `typecheck`, `lint`, `test` xanh.
5. Chạy được trên **Windows và Linux** ở bản đóng gói (áp dụng từ đợt 3).

## 4. Lịch sử thay đổi

| Ngày | Mã | Thay đổi | Người duyệt |
| --- | --- | --- | --- |
| 09/12/2026 | QĐ-01 → QĐ-14 | Tạo bản đầu cho dự án VIMARU TKB | Trưởng nhóm |
| 09/12/2026 | QĐ-11 | Đổi nhánh chính từ `dev` sang `main` cho khớp repo và script phát hành | Trưởng nhóm |
