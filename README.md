# Làng Mùa Hội

Game 3D thế giới mở về một ngôi làng Việt Nam, sự kiện thay đổi theo lịch lễ hội thật.
Hiện tại: **bản 0.6.0, làng vẽ lại bằng Blender**: toàn bộ nhà cửa, cây cối, đồ vật, con vật và nhân vật được dựng lại, có cỏ lay theo gió, mặt nước, núi đá vôi và mây trôi. Trong làng có thể thả cá chép tiễn ông Táo ở ao, đánh trống cho lân múa ở sân đình, làm nhiệm vụ cho dân làng để có xu, chọn cách trả lời và chịu hậu quả, rồi tiêu xu ở phố làng. Nhiệm vụ Tết (xin nguyên liệu, gói bánh chưng, canh lửa, đón giao thừa) vẫn còn nguyên.

## Chạy game

1. Cài [Node.js](https://nodejs.org) bản LTS (cần 20.19 trở lên, hoặc 22.12 trở lên). Kiểm tra bằng `node -v`.
2. Mở `1-cai-dat.bat` một lần để tải các gói cần thiết.
3. Mở `2-chay-game.bat` mỗi khi muốn chơi. Trình duyệt sẽ tự mở.

Dùng VS Code thì mở folder này rồi gõ `npm ci`, sau đó `npm run dev`. Sửa mã là game tự cập nhật.

## Điều khiển

| Phím | Tác dụng |
|---|---|
| WASD hoặc phím mũi tên | Đi |
| Shift | Chạy |
| Space | Nhảy |
| E | Nói chuyện, tương tác |
| Kéo chuột, lăn chuột | Xoay, phóng to thu nhỏ |
| F | Lên, xuống xe đạp hoặc xe máy (mua ở tiệm chú Ba) |
| B | Sổ tay làng: việc đang làm, 14 dấu, người quen |
| N | Phóng to, thu nhỏ bản đồ |
| Esc | Đóng bảng đang mở |
| F3 | Bảng kiểm tra và khung va chạm |
| M | Tắt, bật tiếng |
| J, K, L | Tùng, cắc, xèng khi đánh trống múa lân |
| 1 đến 7 | Chọn câu trả lời, chọn lớp bánh |
| R | Về điểm xuất phát |

## Trong folder có gì

| Đường dẫn | Nội dung |
|---|---|
| `ke-hoach/` | Kế hoạch: ý tưởng, lộ trình, map thử, lịch lễ hội, kỹ thuật |
| `src/data/map-thu-nghiem.ts` | **Bố cục map**: sửa vị trí nhà, cây, ao, đồi ở đây |
| `src/data/lang.ts` | **Phố làng**: món bán, giá, việc làm, dân cư, giờ giấc, câu nói, mạng đường đi |
| `src/data/viec.ts` | **Nhiệm vụ và trò chuyện**: lời thoại, lựa chọn, tiền công, tình cảm. Thêm việc mới ở đây |
| `src/data/hoi.ts` | **Hội làng**: bài trống múa lân, trò bắt cá chép, tiền thưởng. Thêm bài trống mới ở đây |
| `src/data/festivals.ts` | Danh sách lễ hội |
| `src/data/tet.ts` | **Nội dung mùa Tết**: lời thoại, câu đố, giá áo, thời gian nấu bánh |
| `src/shared/` | Luật chơi, di chuyển, va chạm; không dùng Three.js. Tốc độ, lực nhảy nằm trong `TUNING` của `movement.ts` |
| `src/entities/` | Nhân vật có xương (dáng đi, ngồi, đạp xe, vẫy tay), con vật, xe cộ |
| `src/assets/lang-mua-hoi.bin` | **Mô hình Blender** đã nén. Đừng sửa tay: dựng lại từ repo BlenderAI, xem mục dưới |
| `src/data/trang-phuc-mau.ts` | Bộ nhân vật mẫu mặc trang phục Việt Nam; xem tại `/xem-mau.html` khi đang chạy `npm run dev` |
| `src/village/` | Đời sống phố làng: nối dân cư, con vật, xe cộ, mua bán, câu cá |
| `src/festival/` | Cảnh hội làng: ao cá chép và rồng, con lân, bảng đánh trống |
| `src/world/` | Địa hình, nhà, phố làng, đồ trang trí Tết, bầu trời, pháo hoa. `ThienNhien.ts` là cây cỏ, núi, bướm; `MatDat.ts` là mặt đất, gạch lát, mặt nước |
| `src/core/` | Phím chuột, máy quay, âm thanh, đọc mô hình (`models.ts`), bộ gộp mô hình (`Builder.ts`) |
| `src/systems/` | Lưu game, lịch âm dương |
| `ban-thu-web/index.html` | Bản chơi thử đầu tiên với đủ 12 mùa hội, dùng để tham khảo (cần mạng) |

## Sửa mô hình

Mô hình dựng bằng script Blender ở repo [BlenderAI](https://github.com/BeQuang/BlenderAI), folder `script-blender/lang-mua-hoi/`. Đặt hai repo cạnh nhau, sửa script rồi:

1. Kéo script vừa sửa (ví dụ `nha_cua.py`) thả vào `chay-script.bat` của BlenderAI.
2. Trong folder BlenderAI chạy `python script-blender/lang-mua-hoi/dong_goi.py ../game-mua-le-hoi/src/assets/lang-mua-hoi.bin` (cần Python và `pip install numpy`).

Máy yếu thì game tự giảm cỏ, độ nét rồi tắt bóng đổ. Bấm F3 để xem FPS.
