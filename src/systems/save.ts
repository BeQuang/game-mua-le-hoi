import { newPlayer, restore, type PlayerState } from '../shared/game';

const KEY = 'lang-mua-hoi.luu.v1', ME = 'toi';

/** Lưu trên trình duyệt này. Khi có máy chủ thì thay hai hàm dưới đây. */
export function load(): PlayerState {
  try { return restore(JSON.parse(localStorage.getItem(KEY) ?? 'null'), ME); } catch { return newPlayer(ME); }
}
export function save(s: PlayerState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* trình duyệt chặn lưu thì vẫn chơi được */ }
}
