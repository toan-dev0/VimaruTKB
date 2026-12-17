# UC-10: Xuất phiếu gợi ý đăng ký & mở trang đăng ký

| | |
| --- | --- |
| Phân hệ | D. Xuất & phát hành (Output & Release) |
| Vị trí mã nguồn | `src/renderer/components/ResultView, src/main/export` |
| Tác nhân | Sinh viên |
| Loại | MỚI |
| Đợt | 3 – Hoàn thiện & phát hành |
| Màn hình / IPC | Phiếu: mã môn, mã lớp, lịch, phòng, GV; nút mở trang courses; xuất CSV/text |
| Dữ liệu | Nghiệm + regId |

## Phụ thuộc

- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](../giai-doan-2/UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)

Được dùng bởi: T-08

## Mô tả

Tạo 'phiếu gợi ý đăng ký' để người dùng tự đăng ký thủ công trên web: danh sách mã lớp (Nxx/Nxx.THn), lịch, phòng, GV. Nút mở thẳng trang đăng ký trong cửa sổ trình duyệt hiển thị của app; hỗ trợ mở cho từng tài khoản Học chung; xuất file cục bộ.

## Điều kiện trước

- Có nghiệm (UC-09).

## Luồng chính

1. Sinh bảng phiếu từ nghiệm.
2. Nút 'Mở trang đăng ký' mở `registration/{regId}/courses` trong cửa sổ trình duyệt hiển thị của app.
3. Trong Học chung, nút mở trang đăng ký theo đúng tài khoản thành viên.
4. Xuất CSV/text ra thư mục người dùng chọn.

## Luồng thay thế / ngoại lệ

- Chưa có regId: ẩn nút mở trang, gợi ý đăng nhập lại.

## Tiêu chí nghiệm thu

- [ ] Phiếu đủ thông tin để tự đăng ký.
- [ ] Nút mở đúng trang courses với regId hiện tại trong cửa sổ app.
- [ ] Mở được trang đăng ký cho từng tài khoản Học chung.
- [ ] Xuất file lưu cục bộ được.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Nội dung phiếu.
- [ ] Mở URL đúng regId.
- [ ] Mở đăng ký theo tài khoản nhóm.
- [ ] Xuất file.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
