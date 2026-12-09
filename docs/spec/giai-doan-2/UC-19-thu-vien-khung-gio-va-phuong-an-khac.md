# UC-19: Thư viện khung giờ & tạo phương án khác không lặp bố cục

| | |
| --- | --- |
| Phân hệ | C. Lập thời khóa biểu (Planner) |
| Vị trí mã nguồn | `src/services/solver, src/renderer/src/components/PlanGallery.tsx, Planner.tsx` |
| Tác nhân | Người dùng |
| Loại | MỚI |
| Đợt | 2 – Lập thời khóa biểu (solver & UI) |
| Màn hình / IPC | Nhiều khung giờ hiển thị cùng lúc; nút Tạo phương án khác chỉ thêm khung giờ mới |
| Dữ liệu | layoutKey (các ô thứ/tiết) tách khỏi mã lớp/GV/phòng |

## Phụ thuộc

- [UC-08 Sinh phương án thời khóa biểu khác](UC-08-sinh-phuong-an-thoi-khoa-bieu-khac.md)
- [UC-09 Hiển thị kết quả thời khóa biểu (tuần, phòng, GV)](UC-09-hien-thi-ket-qua-thoi-khoa-bieu.md)

Được dùng bởi: —

## Mô tả

Tránh việc bấm Tạo phương án khác nhiều lần mà thời khóa biểu trông như cũ; gộp nghiệm theo bố cục thời gian và cho người dùng chọn trực tiếp giữa nhiều khung giờ.

## Điều kiện trước

- UC-08/UC-09 xong.
- Solver trả nhiều nghiệm.

## Luồng chính

1. Tính layoutKey từ các ô thứ/tiết, bỏ qua mã lớp/GV/phòng.
2. Solver distinctLayouts chỉ giữ nghiệm tốt nhất cho mỗi khung giờ.
3. Planner hiện dải thẻ xem trước các khung giờ; bấm thẻ đổi ngay TKB.
4. Tạo phương án khác chỉ thêm khung giờ chưa hiển thị.
5. Hết khung giờ báo rõ, giữ phương án hiện tại.

## Luồng thay thế / ngoại lệ

- Cùng khung giờ nhưng khác lớp: chỉ giữ một đại diện tốt nhất.
- Hết khung giờ: không lặp lại bố cục cũ, báo đã hết.
- Nhiều phương án: cuộn ngang trong dải thẻ.

## Tiêu chí nghiệm thu

- [ ] Mỗi lần bấm tạo khác phải thấy khung giờ khác.
- [ ] Hiển thị được nhiều khung giờ cùng lúc, chọn bằng một lần bấm.
- [ ] Thẻ xem trước phản ánh đúng bố cục thời gian.
- [ ] Không ảnh hưởng xuất phiếu/ảnh và đếm ủng hộ.
- [ ] Có test solver/UI và kiểm chứng dữ liệu thật.

## Test tối thiểu

Mỗi dòng dưới đây cần ít nhất một test:

- [ ] Gộp layout.
- [ ] Loại layout đã xem.
- [ ] Gallery chọn.
- [ ] Tạo thêm không lặp.
- [ ] Real 12/24 thẻ.

## Định nghĩa hoàn thành

Theo QĐ-14 trong [QUY_TAC_DA_CHOT.md](../../QUY_TAC_DA_CHOT.md).
