import { F } from './data.js?v=3.1.0';

// Freeze the species pool for the whole day, so purchases cannot reroll offers.
export const freshBoard = s => ({ pool: [...s.unlocked], claimed: null });
export function validBoard(s) {
  const b = s.board;
  return !!b && Array.isArray(b.pool) && b.pool.length > 0 && b.pool.length <= 19 &&
    new Set(b.pool).size === b.pool.length && b.pool.every(id => s.unlocked.includes(id)) &&
    [null, 'teahouse', 'moon', 'festival'].includes(b.claimed);
}
export function commissions(s) {
  const pool = s.board.pool;
  const at = n => pool[(s.day - 1 + n) % pool.length];
  const mixed = {};
  for (let i = 0; i < 3; i++) mixed[at(i)] = (mixed[at(i)] || 0) + 2;
  return [
    { id:'teahouse', name:'Çay evine çiçekler', items:{[at(0)]:6}, quality:'normal', nectar:1, extra:8 },
    { id:'moon', name:'Ay ışığı töreni', items:{[at(1)]:3}, quality:'star', nectar:3, extra:6 },
    { id:'festival', name:'Vadi şenliği', items:mixed, quality:'normal', nectar:2, extra:4 },
  ].map(o => ({...o, reward: Math.round(Object.entries(o.items).reduce((n,[id,qty]) => n + F(id).value*qty*(o.quality==='star'?1.5:1),0)) + o.extra}));
}
export function commissionReady(s, id) {
  const o = commissions(s).find(o => o.id === id);
  return !!o && !s.board.claimed && Object.entries(o.items).every(([id,n]) => s.stock[id][o.quality] >= n);
}
