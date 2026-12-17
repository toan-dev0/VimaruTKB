# UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký

| | |
| --- | --- |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Vị trí mã nguồn | `src/renderer/components/ResultView, src/main/export` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Phiếu: mã môn, mã lớp, lịch, phòng, GV; mở trang courses; tự động đăng ký sau xác nhận; xuất CSV/text |
| Dữ liệu | Nghiệm + regId |

## Phụ thuộc

- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](../giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)

Được dùng bởi: T-08

## Mô tả

Tạo 'phiếu gợi ý đăng ký': danh sách mã lớp (Nxx/Nxx.THn), lịch, phòng, GV. Người dùng có thể mở trang đăng ký trong cửa sổ app hoặc bấm 'Tự động đăng ký' (sau khi xác nhận danh sách) để app bấm Đăng ký đúng lớp; hỗ trợ từng tài khoản Học chung; xuất file cục bộ.

## Điều kiện trước

- Có nghiệm (UC-09).

## Luồng chính

1. Sinh bảng phiếu từ nghiệm.
2. Nút 'Mở trang đăng ký' mở `registration/{regId}/courses` trong cửa sổ trình duyệt hiển thị của app.
3. Nút 'Tự động đăng ký': xác nhận danh sách lớp, mở đúng môn/lớp và bấm Đăng ký trên web.
4. Lớp có TH: chỉ bấm Đăng ký ở lớp TH; LT tự đăng ký kèm, không bấm LT riêng.
5. Trong Học chung, nút mở/tự động đăng ký theo đúng tài khoản thành viên.
6. Báo kết quả từng lớp (đã bấm/không tìm thấy/không cho đăng ký).
7. Xuất CSV/text ra thư mục người dùng chọn.

## Luồng thay thế / ngoại lệ

- Chưa có regId: ẩn nút mở trang, gợi ý đăng nhập lại.

## Tiêu chí nghiệm thu

- [ ] Phiếu đủ thông tin để tự đăng ký.
- [ ] Nút mở đúng trang courses với regId hiện tại trong cửa sổ app.
- [ ] Mở được trang đăng ký cho từng tài khoản Học chung.
- [ ] Tự động đăng ký chỉ chạy sau khi người dùng xác nhận.
- [ ] Lớp có TH chỉ bấm một lần ở lớp TH và LT được đăng ký kèm.
- [ ] Báo rõ kết quả từng lớp; không bấm Đổi lịch/Hủy.
- [ ] Xuất file lưu cục bộ được.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Nội dung phiếu.
- [ ] Mở URL đúng regId.
- [ ] Mở đăng ký theo tài khoản nhóm.
- [ ] Tự động đăng ký đúng lớp sau xác nhận.
- [ ] Lớp có TH chỉ bấm lớp TH.
- [ ] Xuất file.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
