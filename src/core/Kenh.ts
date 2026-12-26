/** ĐƯỜNG DÂY CHƠI CHUNG. Mỗi người gửi trạng thái của mình, đường dây lo phát cho người khác trong phòng.
 *  Ba kiểu: phòng của trang Claude, máy chủ mạng nhà (`3-choi-chung.bat`), và hai thẻ trên cùng một máy (để thử). */
export interface Ban { id: string; me: boolean; data: Record<string, unknown> }
export interface Kenh { kind: string; send(patch: Record<string, unknown>): void; list(): Ban[]; onLost: () => void; leave(): void }

interface Room { presence(p: Record<string, unknown>): Promise<void>; peers(): readonly { peer: string; sameTab: boolean; presence: Record<string, unknown> }[]; onPeers(f: () => void, e?: () => void): () => void; leave(): Promise<void> }
declare global { interface Window { claude?: { use(name: string): Promise<unknown> }; CHOI_CHUNG?: boolean } }

const wait = <X>(p: Promise<X>, ms: number) => Promise.race([p, new Promise<null>((ok) => setTimeout(() => ok(null), ms))]);

async function trang(room: string): Promise<Kenh | null> {
  if (!window.claude) return null;
  const lobby = (await wait(window.claude.use('room'), 15000)) as { join(n: string): Promise<Room> } | null;
  if (!lobby) return null;
  const r = await lobby.join(room), k: Kenh = {
    kind: 'trang', onLost: () => {},
    send: (p) => { void r.presence(p).catch(() => {}); },
    list: () => r.peers().map((q) => ({ id: q.peer, me: q.sameTab, data: q.presence })),
    leave: () => { void r.leave().catch(() => {}); },
  };
  r.onPeers(() => {}, () => k.onLost());
  return k;
}
function may(room: string): Promise<Kenh | null> {
  if (!window.CHOI_CHUNG) return Promise.resolve(null);
  return new Promise((ok) => {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/choi?phong=${encodeURIComponent(room)}`), all = new Map<string, Record<string, unknown>>();
    let me = '', gone = false;
    const k: Kenh = {
      kind: 'may', onLost: () => {}, send: (p) => { all.set(me, { ...all.get(me), ...p }); if (ws.readyState === 1) ws.send(JSON.stringify(p)); },
      list: () => [...all].map(([id, data]) => ({ id, me: id === me, data })), leave: () => { gone = true; ws.close(); },
    };
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data)) as { me?: string; id?: string; data?: Record<string, unknown>; bye?: string };
      if (m.me) { me = m.me; all.set(me, {}); ok(k); } else if (m.bye) all.delete(m.bye); else if (m.id && m.data) all.set(m.id, { ...all.get(m.id), ...m.data });
    };
    ws.onerror = () => ok(null);
    ws.onclose = () => { ok(null); if (!gone) k.onLost(); };
  });
}
/** Hai thẻ trình duyệt trên cùng một máy, chỉ bật khi mở trang với `?chung`. */
function the(room: string): Kenh | null {
  if (!new URLSearchParams(location.search).has('chung')) return null;
  const c = new BroadcastChannel(`lang-mua-hoi-${room}`), me = Math.random().toString(36).slice(2, 10), all = new Map<string, { at: number; data: Record<string, unknown> }>([[me, { at: 0, data: {} }]]);
  c.onmessage = (e) => { const m = e.data as { id: string; data?: Record<string, unknown> }; if (m.data) all.set(m.id, { at: Date.now(), data: m.data }); else all.delete(m.id); };
  return {
    kind: 'the', onLost: () => {}, send: (p) => { const q = all.get(me)!; q.data = { ...q.data, ...p }; c.postMessage({ id: me, data: q.data }); },
    list: () => { for (const [id, q] of all) if (id !== me && Date.now() - q.at > 6000) all.delete(id); return [...all].map(([id, q]) => ({ id, me: id === me, data: q.data })); },
    leave: () => { c.postMessage({ id: me }); c.close(); },
  };
}
export async function moKenh(room: string): Promise<Kenh | null> {
  const name = room.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'lang';
  try { return the(name) ?? (await may(name)) ?? (await trang(name)); } catch { return null; }
}
