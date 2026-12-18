# VIMARU TKB

App desktop **chạy cục bộ trên Windows và Linux**, **chủ yếu đọc** dữ liệu từ `dktt.vimaru.edu.vn` để **dựng và gợi ý thời khóa biểu** đăng ký học phần. App chỉ bấm **Đăng ký** khi bạn bấm nút “Đăng ký” và xác nhận danh sách lớp; không tự đăng ký, không tự bấm Đổi lịch/Hủy. **Không backend, không cloud, dữ liệu không gửi đi đâu.**

## Tính năng

1. Đăng nhập Vimaru, lưu phiên bằng cookie; mật khẩu chỉ trong RAM. Đăng ký chỉ khi người dùng xác nhận.
2. Tải chương trình đào tạo theo học kỳ; chỉ lấy các kỳ **cùng chẵn/lẻ và ≤ kỳ hiện tại** (vd HK4 → HK2, HK4).
3. Tải chi tiết lớp học phần (Nxx, Nxx.THn, lịch, phòng, giảng viên, sĩ số); nhận diện bundle Lý thuyết + TH và lớp 2 buổi/tuần.
4. Lưới thời khóa biểu Thứ 2–7 × tiết 1–10, đánh dấu thời gian bận/nghỉ (lưu cục bộ).
5. Tab **Chọn môn đăng ký** (mặc định môn bắt buộc; thể thao chọn đúng 1).
6. Tự tạo thời khóa biểu hợp lệ bằng bộ giải CSP thuần TypeScript; một lần sinh toàn bộ khung giờ để chọn.
7. Hiển thị kết quả dạng tuần + danh sách lớp (phòng, giảng viên); xuất phiếu CSV/text, `.ics`, ảnh PNG.
8. Mở thẳng trang `registration/{regId}/courses` trong **cửa sổ trình duyệt hiển thị của app** hoặc bấm **Đăng ký** rồi xác nhận danh sách lớp để app bấm đăng ký; lớp có TH chỉ cần bấm TH (LT tự đăng ký kèm); Học chung đăng ký theo từng tài khoản.
9. Cài đặt nhớ đăng nhập (OS keyring) và xoá dữ liệu cục bộ. Đăng nhập có phòng chờ sẽ hiển thị trạng thái và vị trí hàng đợi.
10. **Xếp lịch nhóm**: thêm tài khoản, chọn môn/thời gian bận riêng, xếp lịch chung và tối đa số môn mọi người học cùng lớp.
11. **Chọn giảng viên mong muốn / không mong muốn** theo từng môn: giảng viên bị loại trừ không được xếp nếu còn lớp khác; giảng viên mong muốn được ưu tiên. Áp dụng cho cả lịch cá nhân và học chung.
12. **Tự động nạp toàn bộ dữ liệu** chương trình, lớp, lịch, giảng viên ngay sau đăng nhập/khôi phục phiên — không cần bấm “Tải dữ liệu” hay “Tải danh sách giảng viên”.
13. **Ủng hộ phát triển**: nút Ủng hộ cố định ở header, modal QR cục bộ; nhắc sau 3 lần tạo TKB thành công, cooldown 10 phút, có “Không nhắc lại”.
14. **Tự động cập nhật**: mỗi lần mở bản đóng gói, app kiểm tra GitHub Releases, tự tải bản mới và mời khởi động lại; có kiểm tra thủ công trong Cài đặt.
15. **Giao diện thân thiện**: đăng nhập ghi rõ tài khoản dktt.vimaru.edu.vn và cam kết bảo mật; có hướng dẫn nhanh, nhãn tab/nút xuất file dễ hiểu cho người không chuyên.
16. **Thư viện khung giờ**: hiển thị nhiều bố cục thời gian khác nhau để chọn ngay; không cần bấm tạo thêm.
17. **Chọn môn xuyên học kỳ**: giữ môn đã chọn khi chuyển học kỳ, xem lại theo từng kỳ và xếp chung một thời khóa biểu.
18. **Quy tắc tòa**: mã tòa cụ thể (A1, A6, B1, B2, C1, C2…). Hai lớp liền kề phải cùng tòa; đổi tòa cần ít nhất một tiết nghỉ. Thể chất tối đa một buổi, không liền kề B, ưu tiên tiết nghỉ khi gần A/C.
19. **Đăng xuất**: Cài đặt có nút **Đăng xuất**, xoá phiên/mật khẩu đã nhớ của tài khoản cũ và quay về màn hình đăng nhập; dữ liệu đã tải vẫn được giữ.
20. **Sinh tất cả khung giờ**: bấm Tạo một lần sinh toàn bộ bố cục, phân trang thư viện; chọn lớp khác cùng giờ để đổi giảng viên/phòng.
21. **Chi tiết Lý thuyết/Thực hành**: bảng tách dòng LT/TH với thời gian, phòng, giảng viên riêng; lưới ghi (TH1) ở ô thực hành.

> App chỉ bấm `Đăng ký` khi bạn dùng nút **Đăng ký** và xác nhận danh sách lớp; không bấm `Đổi lịch` / `Hủy đăng ký`.
> Tài khoản thêm vào nhóm được **lưu metadata + dữ liệu chương trình/lớp + cookie phiên trên máy** (không lưu mật khẩu) để mở lại app vẫn còn và tiếp tục đăng ký được. Thêm tài khoản trả về ngay khi có chương trình; lớp/GV tải nền. App heartbeat 30 giây và tự bấm **Tiếp tục phiên** khi web cảnh báo sắp hết hạn. Muốn cập nhật dữ liệu mới, xoá tài khoản rồi thêm lại.

## Yêu cầu

- **Người dùng bản đóng gói:** Windows 10+ hoặc Linux (AppImage/deb). Không cần cài Node.js/Electron.
- **Phát triển:** Node.js **20+** (đã kiểm tra với Node 24) và npm.
- Kết nối tới `dktt.vimaru.edu.vn` khi đăng nhập/tải dữ liệu.

## Phát triển

```bash
npm install
npm run dev            # chạy app (electron-vite, hot reload)
npm run typecheck      # tsc --noEmit cho main/preload/renderer
npm run lint           # eslint
npm test               # unit + component (vitest)
npm run test:e2e       # E2E read-only với fixture (playwright)
npm run build          # build production vào out/
```

## Đóng gói & phát hành

```bash
npm run dist:linux     # AppImage + deb  -> dist/
npm run dist:win       # NSIS + portable (chạy trên Windows)
```

- **Build mỗi nền tảng trên đúng OS.** Build Windows trên Linux cần Wine; khuyến nghị chạy `dist:win` trên Windows.
- Gói chỉ chứa `out/**`, `package.json` và dependencies production (không kèm devDependencies, docs, tests).
- Cấu hình tại [`electron-builder.yml`](electron-builder.yml); icon tại `build/icon.png`.
- Kết quả: `dist/VIMARU-TKB-<version>-x86_64.AppImage`, `dist/VIMARU-TKB-<version>-amd64.deb`, và trên Windows `VIMARU-TKB-<version>-setup.exe` / `-portable.exe`.

### Phát hành bản mới & tự cập nhật

1. Bảo đảm code đã kiểm thử: `npm run typecheck && npm run lint && npm test`.
2. Tăng phiên bản và tạo commit + tag:
   ```bash
   npm run release:patch   # hoặc release:minor / release:major
   ```
   Lệnh này chạy `npm version`, commit, tạo tag `vX.Y.Z` rồi push `main` + tag.
3. GitHub Actions [`.github/workflows/release.yml`](.github/workflows/release.yml) tự build Linux/Windows và tạo GitHub Release kèm `latest*.yml`.
4. Người dùng bản AppImage/NSIS mở app sẽ được kiểm tra cập nhật ngay khi khởi động và tự tải bản mới; bấm **Khởi động lại** để áp dụng.
- Bản `deb` tự tải gói mới và cài qua hộp thoại quyền hệ thống (`pkexec`/`sudo`) rồi mở lại. Nếu huỷ hộp thoại, app giữ nguyên bản đang chạy và báo lỗi để thử lại.
- Bản portable không tự cập nhật; cần tải bản mới thủ công.
- Windows chưa ký số có thể bị SmartScreen cảnh báo.

### Smoke test trên máy sạch

1. Cài/chạy gói vừa build (không cài Node/Electron).
2. Mở app → đăng nhập bằng tài khoản dktt.vimaru.edu.vn; app tự tải dữ liệu các học kỳ **cùng chẵn/lẻ và ≤ kỳ hiện tại**, giữ phiên để xếp lịch/đăng ký (không cần nhấn tải). Bấm Đăng xuất trong Cài đặt khi không dùng nữa.
3. Tab **Chọn môn đăng ký** → tích môn; tab **Xếp thời khóa biểu** → đánh dấu thời gian bận → **Tạo thời khóa biểu**.
4. Xuất phiếu Excel (CSV), lịch (.ics), ảnh; nhấn **Mở trang đăng ký Vimaru**.

## Hiệu năng & bộ nhớ

- Section của nhiều môn được ghi cache **một lần theo lô**, tránh đọc/ghi lại toàn bộ JSON mỗi môn.
- Việc tải section được **xếp hàng theo tài khoản**, không chạy song song giữa tự-tải nền và bấm tạo lịch.
- Tài khoản thêm trong nhóm **đóng cửa sổ Chromium ẩn** sau mỗi lần đọc; không lưu mật khẩu, lưu cookie phiên + dữ liệu đã tải trên đĩa để dùng lại.
- Thư viện khung giờ giới hạn tối đa **48 phương án** để tránh phình DOM/bộ nhớ.
- Cập nhật được kiểm tra ngay khi mở app, không chặn đăng nhập hay tải dữ liệu.

## Dữ liệu & bảo mật

- Dữ liệu lưu trong `app.getPath('userData')/data` dạng JSON có `schemaVersion` + thời điểm tải; đọc được offline và đánh dấu `stale` sau 6 giờ.
- Mật khẩu **không** ghi ra đĩa/log. Chỉ khi bật **Ghi nhớ đăng nhập** và kho bảo mật của hệ điều hành khả dụng, mật khẩu mới được mã hoá qua Electron `safeStorage` (Windows Credential Manager / Linux Secret Service). Kho bảo mật không khả dụng: chỉ lưu phiên đăng nhập.
- Traffic chỉ tới `dktt.vimaru.edu.vn` (đọc dữ liệu) và GitHub Releases (kiểm tra cập nhật); không telemetry.
- **Xoá dữ liệu trên máy này** trong tab Cài đặt xoá dữ liệu tạm, phiên đăng nhập, thời gian bận, cài đặt và mật khẩu đã lưu.
- Màn hình đăng nhập ghi rõ phải dùng tài khoản của `dktt.vimaru.edu.vn`; ứng dụng chỉ đọc dữ liệu, chỉ bấm Đăng ký khi bạn xác nhận, mặc định không lưu mật khẩu và không gửi mật khẩu đến máy chủ khác.

## Kiến trúc

```
src/main        tiến trình chính: automation read-only, auth, store, export, IPC
src/preload     cầu IPC tối thiểu (contextIsolation=true, nodeIntegration=false)
src/renderer    React UI (screens/components)
src/shared      kiểu dữ liệu, tiện ích thời gian, nhóm môn
src/services    bộ giải CSP thuần TypeScript
tests/unit      parser, cache, solver, service
tests/ui        component/luồng màn hình (vitest + testing-library)
tests/e2e       E2E với fixture, chặn mạng thật
docs/           đặc tả, quy tắc đã chốt, workflow, checklist
```

## Tài liệu

- [`docs/QUY_TAC_DA_CHOT.md`](docs/QUY_TAC_DA_CHOT.md) — quyết định đã chốt (ưu tiên cao nhất).
- [`docs/WORKFLOW.md`](docs/WORKFLOW.md) — quy trình làm việc.
- [`docs/spec/README.md`](docs/spec/README.md) — bảng 21 task.
