# VIMARU TKB – Tài liệu dự án

App desktop **chạy cục bộ trên Windows và Linux**, **chỉ đọc** dữ liệu từ `dktt.vimaru.edu.vn` để **dựng và gợi ý thời khóa biểu** đăng ký học phần. Người dùng tự đăng ký thủ công trên web. Không backend, không cloud, dữ liệu không gửi đi đâu.

> Trạng thái: **đã triển khai** (đợt 1–4), có unit/UI/E2E test và bản đóng gói Linux.

## Quy ước thuật ngữ giao diện
- Dùng thống nhất **giảng viên** (không dùng “giáo viên”, “GV” trong text hiển thị).
- Dùng **học kỳ** (không dùng “kỳ học”), **thời khóa biểu**, **môn học**, **Không đủ điều kiện**.
- Không đưa thuật ngữ nội bộ vào giao diện: “tiến trình chính”, keyring, plaintext, cookie, cache.
- Quy ước được kiểm tra tự động bởi `tests/unit/textGlossary.test.ts`.

## 1. Mục tiêu

1. Đăng nhập Vimaru (read-only) và tải chương trình đào tạo + danh sách lớp học phần theo học kỳ.
2. Cho người dùng **tích các ô (thứ/tiết) muốn nghỉ** trên lưới thời khóa biểu.
3. Cho người dùng **chọn các môn** cần đăng ký (môn bắt buộc + môn thể thao như điền kinh).
4. **Tự tạo thời khóa biểu** hợp lệ (tôn trọng ô nghỉ, không trùng lịch), sinh toàn bộ khung giờ để chọn.
5. **Xuất phiếu gợi ý** (mã lớp, lịch, phòng, giảng viên) và mở trang đăng ký để người dùng tự ĐK.
6. **Xếp lịch nhóm**: thêm tài khoản, chọn môn/thời gian bận riêng, xếp lịch chung và tối đa số môn mọi người học cùng lớp.
7. **Chọn giảng viên mong muốn / không mong muốn** theo từng môn; giảng viên bị loại trừ không được xếp nếu còn lớp khác, giảng viên mong muốn được ưu tiên.
8. **Tự động nạp toàn bộ dữ liệu** chương trình/lớp/lịch/giảng viên ngay sau đăng nhập; người dùng không phải thao tác tải.
9. **Ủng hộ phát triển**: nút Ủng hộ cố định ở header, modal QR cục bộ; chỉ nhắc sau 3 lần tạo TKB thành công, cooldown 10 phút, có thể tắt nhắc.
10. **Tự động cập nhật** bản mới từ GitHub Releases mỗi lần mở app; có banner khởi động lại và kiểm tra thủ công trong Cài đặt.
11. **Giao diện thân thiện**: đăng nhập nêu rõ tài khoản dktt.vimaru.edu.vn, cam kết bảo mật, hướng dẫn nhanh và nhãn nút dễ hiểu cho người không chuyên.
12. **Thư viện khung giờ**: nhiều phương án khác bố cục được xem trước và chọn ngay; không cần bấm tạo thêm.
13. **Chọn môn xuyên học kỳ**: giữ lựa chọn khi chuyển kỳ, hiển thị môn đã chọn theo học kỳ và xếp chung một thời khóa biểu.
14. **Quy tắc tòa**: mã tòa cụ thể A1/A6/B1/B2/C1/C2; hai lớp liền kề phải cùng tòa, đổi tòa cần ít nhất một tiết nghỉ; thể chất tối đa một buổi, không liền kề B, ưu tiên tiết nghỉ gần A/C.
15. **Đổi tài khoản**: Cài đặt có nút đăng nhập bằng tài khoản khác, xoá phiên cũ và quay về đăng nhập.
16. **Sinh tất cả khung giờ**: một lần tạo ra toàn bộ bố cục, phân trang thư viện; chọn lớp khác cùng giờ để đổi giảng viên/phòng.
17. **Chi tiết Lý thuyết/Thực hành**: bảng tách dòng LT/TH với giờ/phòng/GV riêng; lưới ghi (TH1) ở ô thực hành.

**Không làm:** tự động đăng ký/hủy, gửi dữ liệu ra ngoài, backend/cloud.

## Hướng dẫn sử dụng nhanh

1. Đăng nhập bằng tài khoản bạn dùng tại **dktt.vimaru.edu.vn** (thường là mã sinh viên).
2. Mở tab **Môn học của tôi** để kiểm tra môn và trạng thái.
3. Sang tab **Chọn môn đăng ký**, tích các môn muốn xếp lịch.
4. Sang tab **Xếp thời khóa biểu**, đánh dấu thời gian bận, chọn giảng viên nếu cần và nhấn **Tạo thời khóa biểu**.
5. Nhấn **Mở trang đăng ký Vimaru** để tự đăng ký trên web. Ứng dụng chỉ gợi ý lịch, không tự đăng ký.
6. Muốn xếp lịch cho nhiều người, dùng tab **Xếp lịch nhóm**.

## Hiệu năng & bộ nhớ
- Cache section ghi theo lô; tải section xếp hàng theo tài khoản.
- Cửa sổ ẩn tài khoản phụ đóng sau mỗi lần đọc.
- Gallery giới hạn 48 khung giờ; auto-update kiểm tra ngay khi mở app.

## 2. Công nghệ (đã chốt – xem QĐ-02)

Electron + `electron-vite` + TypeScript (strict) + React · Chromium ẩn của Electron để đọc dữ liệu · bộ giải CSP thuần TypeScript · lưu JSON trong `userData` · đóng gói `electron-builder` (NSIS/portable, AppImage/deb).

## 3. Bản đồ tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [`QUY_TAC_DA_CHOT.md`](QUY_TAC_DA_CHOT.md) | Các quyết định đã chốt (QĐ-01 → QĐ-14). **Ưu tiên cao nhất** |
| [`WORKFLOW.md`](WORKFLOW.md) | Quy trình hằng ngày B1 → B6, nhánh git, lệnh build/test |
| [`spec/README.md`](spec/README.md) | Bảng 32 task theo thứ tự phụ thuộc + 4 đợt |
| [`spec/giai-doan-1..4/`](spec/) | Đặc tả từng task (mô tả, luồng, tiêu chí nghiệm thu, test tối thiểu) |
| [`checklist/README.md`](checklist/README.md) | Checklist làm việc theo task |
| [`checklist/giai-doan-1..4/`](checklist/) | Checklist B1 → B6 cho từng task |
| [`_nguon/data.mjs`](_nguon/data.mjs) | **Nguồn duy nhất** của spec/checklist |
| [`_nguon/build_docs.mjs`](_nguon/build_docs.mjs) | Sinh lại `spec/` và `checklist/` |

## 4. Bốn giai đoạn

| Đợt | Tên | Kết quả bàn giao | Task |
| --- | --- | --- | --- |
| 1 | Nền tảng & đọc dữ liệu (read-only) | App khung Electron; đăng nhập; tải & cache chương trình + lớp học phần; chọn môn xuyên học kỳ | T-01, T-02, T-03, UC-01 → UC-04, T-04, T-05, UC-20 |
| 2 | Xếp thời khóa biểu | Solver CSP; lưới tích ô nghỉ; chọn môn; thư viện khung giờ; ràng buộc tòa; tạo & đổi phương án | T-06, UC-05 → UC-09, UC-19, UC-21 |
| 3 | Hoàn thiện & phát hành | Xuất phiếu/.ics; cài đặt; làm mới/lỗi; đóng gói Win/Linux; E2E | UC-10, UC-11, UC-12, T-07, T-08, T-09 |
| 4 | Học chung, giảng viên, ủng hộ, cập nhật & UX | Quản lý nhiều phiên; chọn môn/thời gian bận từng người; xếp lịch chung tối đa môn học chung; chọn giảng viên mong muốn/không mong muốn; tự nạp dữ liệu; thanh ủng hộ; tự cập nhật qua GitHub Releases; cải thiện UX cho người không chuyên | UC-13, UC-14, UC-15, UC-16, UC-17, UC-18 |

Phân hệ: **A. Nền tảng · B. Đọc dữ liệu Vimaru · C. Lập thời khóa biểu · D. Xuất & phát hành · E. Cài đặt.**

## 5. Nguyên tắc bất biến (read-only)

- App **chỉ đọc**; không bấm `Đăng ký` / `Đổi lịch` / `Hủy đăng ký` trong dòng lớp học phần.
- `regId` lấy **động**; quy ước tiết: **sáng 1–5, chiều 6–10**; `TH1/TH2` là nhóm thay thế; môn thể thao có 2 buổi/tuần.
- Mật khẩu chỉ trong RAM; không log; không gửi dữ liệu ra ngoài `dktt.vimaru.edu.vn`.

## 6. Cách dùng bộ tài liệu

1. Đọc [`QUY_TAC_DA_CHOT.md`](QUY_TAC_DA_CHOT.md).
2. Mở [`spec/README.md`](spec/README.md) chọn task theo thứ tự phụ thuộc.
3. Đọc spec của task, mở checklist tương ứng, làm theo [`WORKFLOW.md`](WORKFLOW.md).

Sinh lại spec/checklist sau khi sửa `data.mjs`:

```bash
cd docs/_nguon
node build_docs.mjs
```

> Lưu ý: generator **ghi đè** file trong `spec/` và `checklist/`. Nếu checklist đã được tick thì đừng chạy lại (hoặc chạy trên bản sao).
