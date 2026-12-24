# 5. Kỹ thuật và gói cài đặt

## Cài trên máy trước

| Phần mềm | Bắt buộc | Để làm gì |
|---|---|---|
| Node.js LTS (20.19+ hoặc 22.12+) | Có | Chạy và đóng gói game |
| VS Code | Nên có | Sửa mã |
| Git | Nên có | Lưu lịch sử thay đổi |
| Blender | Để sau | Làm mô hình riêng |

## Gói của dự án (`1-cai-dat.bat` tự cài)

| Gói | Phiên bản | Để làm gì |
|---|---|---|
| three | 0.188.0 | Đồ hoạ 3D |
| vite | 8.4.6 | Chạy thử và đóng gói |
| typescript | 7.1.2 | Bắt lỗi khi viết mã |
| @types/three | 0.188.0 | Gợi ý mã cho three |

Phiên bản được ghim cố định. Khi nâng `three`, nâng `@types/three` cùng số.

## Chỉ cài khi cần tới

| Gói | Khi nào |
|---|---|
| `howler` | Có nhạc và tiếng động thật (giai đoạn 2) |
| `@dimforge/rapier3d-compat` | Cần vật lý thật: đồ vật rơi, đẩy, thuyền nổi |
| `simplex-noise` | Bản đồ lớn cần địa hình sinh tự động |
| `idb-keyval` | Dữ liệu lưu game lớn |
| `colyseus` | Thử mạng ở cuối giai đoạn 2 (đã quyết làm nhiều người chơi) |

## Vì sao chọn Three.js

- Dùng lại được bản chơi thử đã có.
- Chơi ngay trên trình duyệt, gửi một đường link là bạn bè vào được.
- **Đánh đổi:** không có trình kéo thả như Unity hay Godot, map sửa bằng file dữ liệu. Nếu bạn muốn dựng cảnh bằng chuột thì nên đổi sang Godot sớm, trước khi xong giai đoạn 2.

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy thử, tự cập nhật khi sửa mã |
| `npm run check` | Kiểm tra lỗi kiểu dữ liệu |
| `npm run build` | Đóng gói vào `dist/` để đưa lên mạng |
| `npm run preview` | Xem bản đã đóng gói |
