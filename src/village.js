import { START, ENTRANCE, QUEUE, distance, walkable, walker, moveTo, stepWalker } from './navigation.js?v=3.1.0';

export const freshVillage = () => ({
  player: { ...START }, clock: 0, nextArrival: 1.5, open: true,
  visitors: [], streak: 0, best: 0, tips: 0,
});
export function validVillage(v, orders) {
  const nonnegative = n => Number.isFinite(n) && n >= 0 && n < 1e12;
  return !!v && walkable(v.player) && nonnegative(v.clock) && nonnegative(v.nextArrival) &&
    typeof v.open === 'boolean' && ['streak','best','tips'].every(k => Number.isSafeInteger(v[k]) && nonnegative(v[k])) &&
    Array.isArray(v.visitors) && v.visitors.length <= 6 && v.visitors.filter(c => c?.phase !== 'leaving').length <= 3 && new Set(v.visitors.map(c => c?.orderId)).size === v.visitors.length &&
    v.visitors.every(c => c && Number.isSafeInteger(c.orderId) && c.orderId > 0 && typeof c.fairy === 'string' && walkable(c) &&
      nonnegative(c.age) && ['arriving','waiting','accepted','leaving'].includes(c.phase) &&
      (c.phase === 'leaving' || orders.some(o => o.id === c.orderId && o.visitor === c.fairy)));
}
export function tickVillage(s, seconds, walkers) {
  const v = s.village, dt = Math.max(0, Math.min(seconds, .1));
  v.clock += dt;
  let changed = false;
  const live = v.visitors.filter(c => c.phase !== 'leaving');
  if (v.open && live.length < 3 && v.clock >= v.nextArrival) {
    const order = s.orders.find(o => !v.visitors.some(c => c.orderId === o.id));
    if (order) {
      v.visitors.push({ orderId: order.id, fairy: order.visitor, ...ENTRANCE, phase: 'arriving', age: 0 });
      v.nextArrival = v.clock + (s.day % 5 === 0 ? 12 : 20);
      changed = true;
    }
  }
  let slot = 0;
  for (const c of v.visitors) {
    let w = walkers.get(c.orderId);
    if (!w) { w = walker(c); walkers.set(c.orderId, w); }
    const target = c.phase === 'leaving' ? ENTRANCE : QUEUE[slot++];
    if (distance(c, target) > 1 && (!w.target || distance(w.target, target) > 1)) moveTo(w, target);
    stepWalker(w, dt, null, c.phase === 'leaving' ? 48 : 38);
    if (c.phase === 'arriving' && distance(c, target) <= 1) { c.phase = 'waiting'; changed = true; }
    if (c.phase === 'accepted') c.age += dt;
  }
  v.visitors = v.visitors.filter(c => {
    if (c.phase === 'leaving' && distance(c, ENTRANCE) <= 1) { walkers.delete(c.orderId); changed = true; return false; }
    return true;
  });
  return changed;
}
export const customer = (s, id) => s.village.visitors.find(c => c.orderId === id && c.phase !== 'leaving');
export function selectedOrder(s, id) {
  const visiting = s.orders.filter(o => customer(s, o.id));
  return (visiting.find(o => o.id === id) || visiting[0] || s.orders.find(o => o.id === id) || s.orders[0]).id;
}
export const nearCustomer = (s, c) => !!c && distance(s.village.player, c) <= 39;
export function greet(s, id) {
  const c = customer(s, id);
  if (!c || c.phase !== 'waiting' || !nearCustomer(s, c)) return { ok: false, message: 'Önce müşterinin yanına git.' };
  c.phase = 'accepted'; c.age = 0;
  return { ok: true, message: 'Sipariş alındı. Buketi hazırlayabilirsin.' };
}
export function tip(s, id) {
  const c = customer(s, id);
  if (c?.phase !== 'accepted') return 0;
  return c.age <= 90 ? 5 + Math.min(3, s.village.streak) : c.age <= 180 ? 2 : 0;
}
export function finishService(s, c, bonus) {
  const v = s.village;
  if (c.age <= 90) v.streak++; else v.streak = 0;
  v.best = Math.max(v.best, v.streak); v.tips += bonus;
  c.phase = 'leaving';
  v.nextArrival = Math.max(v.nextArrival, v.clock + 7);
  return v.streak > 0 && v.streak % 3 === 0;
}
