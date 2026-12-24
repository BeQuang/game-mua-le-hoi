import type { Look } from '../entities/Person';

/** Bộ nhân vật mẫu. Đổi màu, đổi khăn nón ở đây; hình khối nằm trong `src/entities/trang-phuc.ts`. */
export interface OutfitSample { id: string; name: string; region: string; note: string; look: Look }

export const OUTFIT_SAMPLES: OutfitSample[] = [
  {
    id: 'tu-than', name: 'Áo tứ thân', region: 'Bắc Bộ',
    note: 'Yếm đỏ, thắt lưng lụa, váy đen, khăn mỏ quạ, tay cầm nón quai thao',
    look: { outfit: 'tu-than', top: '#7a4426', bottom: '#221d26', accent: '#d7263d', sash: '#7cc66a', hat: 'mo-qua', quaiThao: true },
  },
  {
    id: 'ngu-than', name: 'Áo ngũ thân nam', region: 'Huế và cả nước',
    note: 'Cổ đứng, năm khuy cài sườn phải, khăn đóng, quần trắng',
    look: { outfit: 'ngu-than', top: '#1f4e8c', bottom: '#f5f1e6', accent: '#f0c14b', hat: 'khan', hatColor: '#16213d' },
  },
  {
    id: 'ao-dai', name: 'Áo dài nữ', region: 'Cả nước',
    note: 'Áo đỏ thêu hoa mai, quần trắng, đội mấn vàng, tóc dài',
    look: { outfit: 'ao-dai', top: '#d92b3a', bottom: '#fbf7ee', accent: '#ffcf3f', hat: 'man', hatColor: '#e5b02e', hair: 'dai' },
  },
  {
    id: 'ba-ba', name: 'Áo bà ba', region: 'Nam Bộ',
    note: 'Cổ tròn, hai túi, khăn rằn quàng cổ, nón lá, quần đen',
    look: { outfit: 'ba-ba', top: '#6b4a8c', bottom: '#1e1b22', accent: '#d9c7ee', hat: 'non', scarf: 'ran', hair: 'bui' },
  },
  {
    id: 'thai', name: 'Áo cóm người Thái đen', region: 'Tây Bắc',
    note: 'Cúc bạc hình bướm, thắt lưng xanh, váy đen, khăn piêu',
    look: { outfit: 'thai', top: '#2b2f4f', bottom: '#1a1a24', accent: '#c9304b', sash: '#2fa36b', hat: 'pieu', hair: 'bui' },
  },
];

const lookOf = (id: string) => OUTFIT_SAMPLES.find((s) => s.id === id)!.look;

/** Trang phục đang dùng trong game. Đổi id để người chơi mặc bộ khác. */
export const PLAYER_LOOK: Look = lookOf('ba-ba');
export const ELDER_LOOK: Look = { ...lookOf('ngu-than'), top: '#14532d', beard: true };
