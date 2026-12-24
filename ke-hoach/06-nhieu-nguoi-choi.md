# 6. Nhiều người chơi

**Đã quyết (24/12/2026):** game sẽ có nhiều người chơi. Bản Tết vẫn chơi một mình, nhưng mã được viết sẵn theo hướng có mạng.

## Hình dung (đề xuất)

- Mỗi **làng** là một phòng riêng, khoảng 8 đến 16 người. Mời bạn bằng mã phòng.
- Cùng nhau làm nhiệm vụ lễ hội, xem pháo hoa, thăm nhà nhau.
- Không làm một thế giới chung cho hàng nghìn người: chi phí và độ khó cao hơn hẳn.

## Cách hoạt động

- **Máy chủ quyết định** mọi thứ có giá trị: xu, đồ, nhiệm vụ, phần thưởng. Máy người chơi chỉ gửi yêu cầu, ví dụ "tôi muốn nhặt đồng xu số 3".
- **Di chuyển** chạy ngay trên máy người chơi cho mượt, máy chủ kiểm tra lại tốc độ và vị trí.
- **Ngày lễ hội** lấy theo giờ máy chủ, để không ai chỉnh đồng hồ máy mà mở hội sớm.
- **Công cụ dự kiến:** Colyseus (máy chủ Node.js, cũng viết bằng TypeScript) và PostgreSQL để lưu dữ liệu.

## Quy tắc viết mã từ bây giờ

1. Tách luật chơi khỏi phần vẽ. Luật chơi đặt trong `src/shared/`, không dùng Three.js, để máy chủ dùng lại được.
2. Mọi người, đồ vật, nhiệm vụ đều có mã định danh riêng.
3. Thay đổi dữ liệu qua một chỗ duy nhất bằng lệnh (nhặt, tặng, mua), không sửa rải rác.
4. Không viết mã giả định chỉ có một người chơi.

## Việc cần sửa trong map thử nghiệm

- [ ] Độ cao mặt đất, va chạm và luật di chuyển đang gắn với phần vẽ: chuyển sang `src/shared/`
- [ ] Nhiệm vụ nhặt xu đang nằm trong `main.ts`: tách thành trạng thái và lệnh
- [ ] Nhân vật khác: hiển thị và làm mượt chuyển động theo dữ liệu nhận từ mạng

## Việc chỉ phát sinh khi có mạng

- Thuê máy chủ chạy liên tục, theo dõi và sao lưu dữ liệu
- Tài khoản, bảo vệ thông tin người chơi
- Chat: lọc từ, chặn, báo cáo. Nên bắt đầu bằng biểu cảm và câu có sẵn, chưa mở chat tự do
- Chống gian lận, xử lý rớt mạng và vào lại
