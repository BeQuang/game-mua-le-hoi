/** SỰ KIỆN DỌC ĐƯỜNG: chuyện bất ngờ xảy ra gần người chơi. Sửa tiền thưởng, câu nói ở đây. */
export type SuKienId = 'cuop' | 'lac' | 'hong' | 'vi' | 'thach' | 'hat' | 'vit' | 'cuoi' | 'chay' | 'bong' | 'den' | 'ufo';
export const SU_KIEN: Record<SuKienId, { name: string; pay: number; tin: string; xong: string }> = {
  cuop: { name: 'Bắt kẻ giật túi', pay: 9, tin: 'Bớ người ta! Nó giật túi của tôi!', xong: 'Cảm ơn bạn! Cái túi có tấm hình má tôi, may quá.' },
  lac: { name: 'Bé đi lạc', pay: 10, tin: 'Hu hu... Con lạc mẹ rồi...', xong: 'Trời ơi con tôi! Cảm ơn bạn nhiều lắm!' },
  hong: { name: 'Xe chết máy', pay: 6, tin: 'Bạn ơi, đẩy giùm tôi một đoạn với!', xong: 'Nổ máy rồi! Cảm ơn nha, gửi bạn ly cà phê.' },
  vi: { name: 'Trả lại ví', pay: 7, tin: 'Ai đó đánh rơi cái ví...', xong: 'Ví của tôi! Người tốt vẫn còn nhiều quá.' },
  thach: { name: 'Thách đua', pay: 14, tin: 'Ê, xe ngon đó! Đua một đoạn không?', xong: 'Thua tâm phục khẩu phục! Tiền nước nè.' },
  vit: { name: 'Đàn vịt qua đường', pay: 12, tin: 'Vịt ơi về chuồng! Trời ơi nó đi hết ra đường rồi!', xong: 'Đủ tám con! Tối qua nhà tôi ăn cháo... hành nhé.' },
  cuoi: { name: 'Bó hoa cô dâu', pay: 16, tin: 'Có bó hoa cưới ai làm rơi...', xong: 'Cô dâu cười tươi như hoa. Hai họ mời bạn ly nước ngọt.' },
  chay: { name: 'Đống rơm bén lửa', pay: 12, tin: 'Cháy, cháy! Bà con ơi mang nước ra!', xong: 'Tắt hết rồi! May mà có bạn đi ngang.' },
  bong: { name: 'Chùm bóng bay tuột tay', pay: 8, tin: 'Bóng của con bay mất rồi!', xong: 'Bé ôm chặt chùm bóng, cười toe.' },
  den: { name: 'Đêm thả đèn trời', pay: 5, tin: 'Lại đây thả đèn với xóm mình!', xong: 'Cả trời đầy đốm vàng. Mong điều ước thành thật.' },
  ufo: { name: 'Đốm sáng lạ', pay: 18, tin: 'Cái gì sáng rực ngoài kia vậy ta...', xong: 'Kể ra chắc không ai tin đâu.' },
  hat: { name: 'Nghệ sĩ đường phố', pay: 0, tin: 'Bài này tặng bạn đi đường xa...', xong: 'Nghe xong khoẻ hẳn!' },
};
/** Giúp đủ số lần này thì được người ta gọi là hiệp sĩ. */
export const HIEP_SI = 10;
