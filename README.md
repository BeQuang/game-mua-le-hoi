# Làng Mùa Hội

Game 3D thế giới mở về một ngôi làng Việt Nam, sự kiện thay đổi theo lịch lễ hội thật.
Hiện tại: **bản 0.77.0, thế giới mở**. Đảo làng cũ giờ nằm giữa một thế giới rộng 2,4 km với 27 vùng, địa danh dựng theo dáng thật, có khu Thủ Thiêm và 30 lô đất trống chờ mô hình mới: lái xe liều khắp bản đồ để lấy điểm trôi bánh, lách sát xe và bay xa, trượt ván tuyết trên Đường Trượt Mây treo giữa trời từ Mẫu Sơn xuống Làng Noel (chơi chung được), nhảy dù từ 400 mét xuống ba bãi đáp (chơi chung được), Đảo Cát Bà có pickleball ba đối thủ, ném bóng rổ ba điểm, máng trượt ván chữ U, Cúc Phương có safari chạy trốn và khai quật hoá thạch, Nha Trang có bowling và game thùng, Bãi Hội Xuân có đánh đu, đấu vật, cà kheo, Hang Sơn Đoòng dưới lòng đất, Sài Gòn, Phố cổ Hội An, Sa Pa, Mộc Châu, Sân Bay, Thánh địa Mỹ Sơn, Miền Tây, Bãi Biển, Vịnh Hạ Long, Mẫu Sơn, Buôn Ma Thuột, Mũi Né, Cảng Biển, Phú Quốc, Đảo Lý Sơn, Tuyên Quang, Hòn Mun, Bãi phóng Hoà Lạc, Phim trường Cổ Loa, Kinh thành Huế, Mặt Trăng (lặn biển, Long Cung, xác tàu, 13 kho báu, bám cá voi). Đóng thế năm cảnh phim rồi coi chiếu lại, phối đồ ở tiệm áo, nhận nuôi năm thú cưng đi theo giúp việc (phím V để vuốt ve), và có mạng xã hội Buôn Làng tự đăng chuyện bạn làm, đông người theo dõi thì có tài trợ. Lái được hơn 20 loại xe, thuyền, máy bay (kể cả voi và khinh khí cầu); có giao thông, người đi đường, bản đồ lớn, chỉ đường và xe buýt đi nhanh. Mỗi loại xe có một nghề kiếm tiền, có đua trên đường, trên nước và trên trời, bay dốc, sút phạt đền, nhảy theo nhạc, cáp treo, kỹ năng tăng dần theo cách chơi, Kinh thành Huế cưỡi ngựa bắn cung và thi Trạng Nguyên, trốn tìm biến hình, Hầm Phi Vụ (ba vụ, sáu cách làm), mùa nước nổi với xuồng cứu hộ, cờ tướng với Cụ Quế (ba mức), karaoke, phụ bếp xe phở, tàu điện trên cao tám ga chạy quanh làng (đi hoặc tự lái), khu vui chơi Sóng Xanh, truy nã 5 mức sao (cắt đuôi, ra khỏi vòng tìm kiếm, đổi xe hoặc thay áo là hết tội), xe tông thì móp và hư phải đem sửa, rớt nước thì chìm, gara mua xe và độ xe, nhà riêng và tiệm sinh lời, cồng chiêng, cẩu hàng, câu cá với sổ cá 18 loài, ném còn, đập niêu, kéo co, súng nước, việc mới mỗi ngày, bảng phần trăm khám phá, mê cung né lân, hứng sao băng trên Mặt Trăng, rước đèn rồng rắn, 50 chim Lạc vàng giấu khắp nơi. Cốt truyện mười hai phần, 70 chương đi qua mọi vùng (phần ba đổi qua lại giữa ba nhân vật, có đột nhập và đấu trùm Lươn Máy); dọc đường có chuyện bất ngờ để ra tay giúp người và 12 câu chuyện của người lạ; có thời tiết, đài trên xe, máy ảnh và album. Toàn bộ nhiệm vụ trong làng và nhiệm vụ Tết vẫn còn nguyên.

## Chạy game

1. Cài [Node.js](https://nodejs.org) bản LTS (cần 20.19 trở lên, hoặc 22.12 trở lên). Kiểm tra bằng `node -v`.
2. Mở `1-cai-dat.bat` một lần để tải các gói cần thiết.
3. Mở `2-chay-game.bat` mỗi khi muốn chơi. Trình duyệt sẽ tự mở.

### Chơi chung với bạn bè

- **Cùng mạng nhà (cùng Wi-Fi):** một người mở `3-choi-chung.bat`, cửa sổ hiện địa chỉ dạng `http://192.168.x.x:8080`. Bạn bè mở địa chỉ đó trên máy của họ.
- **Qua trang Claude:** bạn bè phải đăng nhập Claude và được bạn mời vào trang.
- Vào game, bấm T, chọn "Chơi chung", ai đặt cùng tên phòng thì gặp nhau. Tối đa 16 người mỗi phòng khi chơi mạng nhà. Có nhắn tin (Enter), động tác (phím 1 tới 4), đi nhờ xe (E), rủ đua, đuổi bắt. Tiền, nhiệm vụ và nhà cửa là của riêng từng người; giờ và thời tiết mỗi máy tự chạy.

Dùng VS Code thì mở folder này rồi gõ `npm ci`, sau đó `npm run dev`. Sửa mã là game tự cập nhật.

## Điều khiển

| Phím | Tác dụng |
|---|---|
| K | Bảng phím tắt và cách chơi, có trong game |
| WASD hoặc phím mũi tên | Đi |
| Shift | Chạy |
| Space | Nhảy |
| E | Nói chuyện, tương tác |
| Kéo chuột, lăn chuột | Xoay, phóng to thu nhỏ |
| F | Lên, xuống xe, thuyền, máy bay gần nhất; không có xe nào gần thì lấy xe đã mua ở tiệm chú Ba |
| Khi lái | W ga, S lùi, A D lái, Space phanh tay, H còi. Máy bay: Space ngóc mũi, Shift chúi. Trực thăng: Space lên, Shift xuống |
| Shift khi lái xe riêng | Xịt ni-tơ (gắn ở gara) |
| F khi đang bay | Nhảy dù |
| J khi ngồi trên xe | Nhận việc theo loại xe; bấm lần nữa để bỏ việc hoặc bỏ cuộc đua |
| T | Điện thoại: cốt truyện, đua xe, trò chơi, album, đài, thời tiết, cài đặt đồ hoạ |
| C | Máy ảnh; Enter để chụp |
| Q khi lái xe | Đổi đài |
| G | Gọi xe riêng tới chỗ đang đứng |
| P | Đổi nhân vật |
| B | Sổ tay làng: việc đang làm, 14 dấu, người quen |
| N | Bản đồ thế giới: bấm để ghim điểm đến, lăn chuột để phóng |
| 1 tới 4 | Vẫy tay, nhảy vui, nhảy hội, múa quạt |
| Y | Đổi nhân vật khi cốt truyện báo |
| V | Vuốt ve thú cưng đang dẫn theo |
| X | Rút, cất súng nước: rê chuột ngắm, giữ chuột phun. Chơi chung thì bắn được bạn bè. Đang bơi: giữ X để lặn xuống, Space để ngoi lên |
| Enter | Nhắn tin khi đang chơi chung |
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
| `src/data/the-gioi.ts` | **Thế giới mở**: đất liền, núi, sông, đường sá, các vùng, nơi đáng ghé |
| `src/data/xe.ts` | **Xe cộ**: tốc độ, độ bốc, chỗ đậu, loại xe chạy ngoài đường |
| `src/data/cot-truyen.ts` | **Cốt truyện**: từng chương, từng bước, lời thoại |
| `src/data/thoi-tiet.ts` | Các kiểu thời tiết và tỉ lệ theo vùng |
| `src/data/viec-ngay.ts` | **Việc mỗi ngày**: loại việc, số lần, tiền thưởng |
| `src/data/chuyen-phu.ts` | **Người lạ và chuyện lạ**: chuyện phụ ở các vùng |
| `src/data/ca.ts` | Sổ cá: loài, nơi sống, giá |
| `src/data/rong.ts` | **Nghề theo xe, cuộc đua, chim Lạc, gara, nhân vật**: thêm bớt ở đây |
| `src/data/nguoi-di.ts` | Trang phục và câu nói của người đi đường theo vùng |
| `src/data/phim-tat.ts` | **Phím tắt**: nội dung bảng hướng dẫn (K) và dòng nhắc dưới màn hình |
| `src/shared/truy-na.ts` | **Luật truy nã**: tầm mắt công an, vòng tìm kiếm, bao lâu thì hết tội |
| `src/shared/hu-xe.ts` | **Xe hư, xe chìm**: độ bền, tiền sửa, nổi bao lâu rồi chìm |
| `src/shared/tiem-sua.ts` | Chỗ thợ sửa xe ven đường ở các vùng |
| `src/shared/xay-dung.ts` | Xếp nhà cửa, cây cối ngoài đảo làng |
| `src/the-gioi/` | Lái xe, chỉ đường, đi xe buýt, đời sống ngoài đảo |
| `src/data/lang.ts` | **Phố làng**: món bán, giá, việc làm, dân cư, giờ giấc, câu nói, mạng đường đi |
| `src/data/viec.ts` | **Nhiệm vụ và trò chuyện**: lời thoại, lựa chọn, tiền công, tình cảm. Thêm việc mới ở đây |
| `src/data/hoi.ts` | **Hội làng**: bài trống múa lân, trò bắt cá chép, tiền thưởng. Thêm bài trống mới ở đây |
| `src/data/festivals.ts` | Danh sách lễ hội |
| `src/data/tet.ts` | **Nội dung mùa Tết**: lời thoại, câu đố, giá áo, thời gian nấu bánh |
| `src/shared/` | Luật chơi, di chuyển, va chạm; không dùng Three.js. Tốc độ, lực nhảy, độ bắt đà nằm trong `TUNING` của `movement.ts` |
| `src/world/DauChan.ts` | Bụi bước chân, dấu chân trên cát và tuyết, nước bắn, tia lửa khi xe va quẹt |
| `src/shared/Collision.ts` | Va chạm: nhà là hộp, cây là hình tròn, xe là khối dài; người đi đường chỉ cản người chơi đi bộ |
| `src/entities/` | Nhân vật có xương (dáng đi, ngồi, đạp xe, vẫy tay), con vật, xe cộ |
| `src/assets/lang-mua-hoi.bin` | **Mô hình Blender** đã nén. Đừng sửa tay: dựng lại từ repo BlenderAI, xem mục dưới |
| `src/data/trang-phuc-mau.ts` | Bộ nhân vật mẫu mặc trang phục Việt Nam; xem tại `/xem-mau.html` khi đang chạy `npm run dev` |
| `src/village/` | Đời sống phố làng: nối dân cư, con vật, xe cộ, mua bán, câu cá |
| `src/festival/` | Cảnh hội làng: ao cá chép và rồng, con lân, bảng đánh trống |
| `src/world/` | Địa hình, nhà, phố làng, đồ trang trí Tết, bầu trời, pháo hoa. `ThienNhien.ts` là cây cỏ, núi, bướm; `MatDat.ts` là mặt đất, gạch lát, mặt nước |
| `src/core/` | Phím chuột, máy quay, âm thanh, đọc mô hình (`models.ts`), bộ gộp mô hình (`Builder.ts`) |
| `src/systems/` | Lưu game, lịch âm dương |
| `ban-thu-web/index.html` | Bản chơi thử đầu tiên với đủ 12 mùa hội, dùng để tham khảo (cần mạng) |

## Đặt mô hình mới vào map

Trên map có 30 lô đất phẳng để trống (12 lô lớn ở khu Thủ Thiêm phía đông cảng, các vùng khác mỗi nơi một hai lô), mỗi lô có bảng ghi tên và kích thước.

1. Chép file `.glb` vào `public/mo-hinh/`. Mô hình có ảnh bề mặt cũng được.
2. Mở `src/data/quy-hoach.ts`, thêm `mau: 'ten-file.glb'` vào lô muốn đặt, thêm `cao` nếu công trình cao hơn 8 m.

Mô hình lấy từ kho BlenderAI trỏ tới ảnh dùng chung, nên chép thêm (một lần) thư mục `chat-lieu/` của kho vào `public/mo-hinh/chat-lieu/`. Mẫu thương hiệu cần thêm `mo-hinh/thuong-hieu/khuon/` chép thành `public/mo-hinh/khuon/` và `thuong-hieu/` chép thành `public/mo-hinh/thuong-hieu/`. Các mô hình dùng chung ảnh thì chỉ tốn bộ nhớ một lần.

Game chỉ tải khi người chơi tới gần và bỏ khỏi bộ nhớ khi đi xa. Để máy card GTX 1650 chạy mượt, mỗi mô hình nên dưới 30.000 tam giác, 15 vật liệu, ảnh cỡ 1024 trở xuống. Mô hình nạp kiểu này cần chạy game bằng file .bat, mở file HTML rời thì trình duyệt không cho tải.

## Đo tốc độ trên máy

`node do-hieu-nang.mjs` mở một Chrome ẩn, tới tám vùng, vừa chạy vừa xoay góc nhìn và in số hình/giây, số lần vẽ, bộ nhớ. Thêm `1` hoặc `0` ở cuối để đo mức đồ hoạ vừa hoặc nhẹ. Đặt biến `KIEU=lai`, `KIEU=bay` hay `KIEU=chung` để đo lúc lái xe, bay, chơi chung 16 người, `NOI=het` để đo mọi vùng, `SOI=Làng` để xem việc gì chiếm thời gian trong khung bị khựng.

## Địa danh và chất liệu

- Mỗi nhóm vùng có một file đặt chỗ trong `src/shared/canh/`, một gói mô hình `src/assets/canh-*.bin` và một script Blender ở repo BlenderAI, thư mục `script-blender/canh-quan/`.
- Ngói, gạch, đá, cỏ, cát... nằm chung một bộ ảnh 23 lớp (`src/world/ChatLieu.ts`). Mô hình chọn chất liệu qua tên vật liệu như `goc.ngoi`, nên thêm công trình không tốn thêm bộ nhớ ảnh.

## Sửa mô hình

Mô hình dựng bằng script Blender ở repo [BlenderAI](https://github.com/BeQuang/BlenderAI), folder `script-blender/lang-mua-hoi/`. Đặt hai repo cạnh nhau, sửa script rồi:

1. Kéo script vừa sửa (ví dụ `nha_cua.py`) thả vào `chay-script.bat` của BlenderAI.
2. Trong folder BlenderAI chạy `python script-blender/lang-mua-hoi/dong_goi.py ../game-mua-le-hoi/src/assets/lang-mua-hoi.bin` (cần Python và `pip install numpy`).

`node dong-goi-web.mjs <file.html>` gom cả game vào một file HTML chạy được không cần cài gì (chạy `npm run build` trước).

Máy yếu thì game tự giảm cỏ, độ nét rồi tắt bóng đổ. Bấm F3 để xem FPS.
