# 3. Map thử nghiệm

Đảo nhỏ rộng khoảng 90 m, chạy từ đầu này sang đầu kia mất chừng 12 giây. Mục đích là **kiểm tra cảm giác chơi**, chưa cần đẹp hay đầy đủ.

```
                  Bắc
         đồi             tre
        (xu)   ĐÌNH   cây   (xu)
           cây   (xu)
                  |
  NHÀ 1 ------ SÂN ĐÌNH ------ NHÀ 2
              (trưởng làng)
         (xu)     |      cây
        NHÀ 3   bạn ở đây    AO (xu)
                  Nam
```

## Mỗi chỗ thử một thứ

| Khu vực | Kiểm tra |
|---|---|
| Sân đình | Đi, chạy, xoay máy quay, nói chuyện |
| Quanh nhà | Va chạm, máy quay khi sát tường |
| Đồi | Leo dốc, nhảy khi đang trên dốc |
| Ao | Lội nước, đi chậm lại |
| Bờ biển | Giới hạn map |

## Bảng nhận xét khi chơi thử

Ghi điểm từ 1 đến 5 và một câu lý do.

| Câu hỏi | Điểm | Ghi chú |
|---|---|---|
| Tốc độ đi và chạy có vừa không? | | |
| Nhảy có thích tay không? | | |
| Máy quay có gây chóng mặt không? | | |
| Có bị kẹt ở đâu không? (bấm F3, chép lại vị trí) | | |
| Khoảng cách giữa các nơi quá gần hay quá xa? | | |
| FPS trên máy bạn là bao nhiêu? (bấm F3) | | |

## Sửa nhanh

- Tốc độ, lực nhảy, độ dốc: `TUNING` trong `src/shared/movement.ts`
- Vị trí nhà, cây, đồi, ao: `src/data/map-thu-nghiem.ts`
- Khoảng cách máy quay: `distance` trong `src/core/FollowCamera.ts`
