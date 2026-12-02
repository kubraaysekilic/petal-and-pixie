// All positions are feet coordinates in the 640 × 360 garden.
export const BED_POSITIONS = Array.from({ length: 8 }, (_, i) => ({
  x: 422 + (i % 4) * 51, y: 246 + Math.floor(i / 4) * 44, w: 48, h: 32,
}));
export const POND = { x: 100, y: 270, shore: { x: 180, y: 284 } };
export const NOTICE_BOARD = { x: 174, y: 252 };
export const ENTRANCE = { x: 318, y: 348 };
export const QUEUE = [{ x: 288, y: 274 }, { x: 232, y: 297 }, { x: 251, y: 335 }];
export const START = { x: 384, y: 274 };
const bounds = { left: 16, right: 624, top: 176, bottom: 348 };
const obstacles = [
  // The right eave overhang is visual; the walkable side passage is at x=416.
  { x: 182, y: 126, w: 228, h: 120 },
  { x: 86, y: 186, w: 73, h: 44 },
  ...BED_POSITIONS,
];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const bedPoint = (i) => ({ x: BED_POSITIONS[i].x + 24, y: i < 4 ? 284 : 332 });
export function walkable(p) {
  if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) ||
      p.x < bounds.left || p.x > bounds.right || p.y < bounds.top || p.y > bounds.bottom) return false;
  if (obstacles.some(b => p.x > b.x - 3 && p.x < b.x + b.w + 3 && p.y > b.y - 3 && p.y < b.y + b.h + 3)) return false;
  return ((p.x - 100) / 71) ** 2 + ((p.y - 275) / 34) ** 2 >= 1;
}
const unoccupied = (p, blockers) => !blockers.some(b => distance(p,b) < 18);
export function clearLine(a, b, blockers = []) {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 2));
  for (let n = 0; n <= steps; n++)
    { const p = { x: a.x + (b.x - a.x) * n / steps, y: a.y + (b.y - a.y) * n / steps };
      if (!walkable(p) || !unoccupied(p,blockers)) return false; }
  return true;
}
const grid = [];
const lookup = new Map();
for (let y = bounds.top; y <= bounds.bottom; y += 4)
  for (let x = bounds.left; x <= bounds.right; x += 4) {
    const p = { x, y, index: grid.length };
    if (walkable(p)) { grid.push(p); lookup.set(`${x},${y}`, p); }
  }
const neighbors = grid.map(p => {
  const ns = [];
  for (let dy = -4; dy <= 4; dy += 4)
    for (let dx = -4; dx <= 4; dx += 4) {
      if (!dx && !dy) continue;
      const q = lookup.get(`${p.x + dx},${p.y + dy}`);
      if (q && clearLine(p, q)) ns.push(q.index);
    }
  return ns;
});
function nearest(p, blockers = []) {
  let best = grid[0], d = Infinity;
  for (const q of grid) { const dd = distance(p, q); if (dd < d && unoccupied(q,blockers)) { d = dd; best = q; } }
  return best;
}
export function findPath(from, to, blockers = []) {
  if (!walkable(from) || !Number.isFinite(to?.x) || !Number.isFinite(to?.y)) return [];
  blockers = blockers.filter(b => distance(from,b) >= 18);
  const target = walkable(to) && unoccupied(to,blockers) ? { x: to.x, y: to.y } : nearest(to,blockers);
  if (clearLine(from, target, blockers)) return [{ x: target.x, y: target.y }];
  const start = nearest(from,blockers), end = nearest(target,blockers), open = [start.index];
  const cost = new Map([[start.index, 0]]), parent = new Map(), closed = new Set();
  while (open.length) {
    let at = 0;
    for (let i = 1; i < open.length; i++)
      if (cost.get(open[i]) + distance(grid[open[i]], end) < cost.get(open[at]) + distance(grid[open[at]], end)) at = i;
    const current = open.splice(at, 1)[0];
    if (current === end.index) {
      const path = [end]; let cursor = current;
      while (parent.has(cursor)) { cursor = parent.get(cursor); path.unshift(grid[cursor]); }
      if (clearLine(path.at(-1), target,blockers)) path.push(target);
      const smooth = []; let anchor = from, n = 0;
      while (n < path.length) {
        let last = n;
        while (last + 1 < path.length && clearLine(anchor, path[last + 1],blockers)) last++;
        smooth.push({ x: path[last].x, y: path[last].y }); anchor = path[last]; n = last + 1;
      }
      return smooth;
    }
    closed.add(current);
    for (const next of neighbors[current]) {
      if (closed.has(next)) continue;
      if (!unoccupied(grid[next],blockers) || !clearLine(grid[current],grid[next],blockers)) continue;
      const candidate = cost.get(current) + distance(grid[current], grid[next]);
      if (candidate < (cost.get(next) ?? Infinity)) {
        cost.set(next, candidate); parent.set(next, current);
        if (!open.includes(next)) open.push(next);
      }
    }
  }
  return [];
}
export const walker = (position) => ({ position, path: [], facing: 1, stride: 0, moving: false, target: null });
export function moveTo(w, point, blockers = []) {
  w.path = findPath(w.position, point, blockers);
  w.target = w.path.at(-1) || null;
  return w.path.length > 0;
}
export function stop(w) { w.path = []; w.target = null; w.moving = false; }
function translate(w, dx, dy, blockers) {
  const p = w.position;
  if (walkable({ x: p.x + dx, y: p.y }) && unoccupied({ x:p.x+dx,y:p.y },blockers)) p.x += dx;
  if (walkable({ x: p.x, y: p.y + dy }) && unoccupied({ x:p.x,y:p.y+dy },blockers)) p.y += dy;
  if (Math.abs(dx) > .01) w.facing = dx < 0 ? -1 : 1;
}
export function stepWalker(w, seconds, direction = null, speed = 82, blockers = []) {
  const dt = Math.max(0, Math.min(seconds, .1)), before = { ...w.position };
  blockers = blockers.filter(b => distance(w.position,b) >= 18);
  if (direction && (direction.x || direction.y)) {
    stop(w); const len = Math.hypot(direction.x, direction.y);
    const amount = speed * dt, pieces = Math.max(1, Math.ceil(amount / 2));
    for (let i = 0; i < pieces; i++) translate(w, direction.x / len * amount / pieces, direction.y / len * amount / pieces,blockers);
  } else {
    let remaining = speed * dt;
    while (w.path.length && remaining > 0) {
      const next = w.path[0], d = distance(w.position, next);
      if (d < .05) { w.path.shift(); continue; }
      const step = Math.min(remaining, d);
      translate(w, (next.x - w.position.x) / d * step, (next.y - w.position.y) / d * step,blockers);
      remaining -= step;
      if (distance(w.position, next) < .1) w.path.shift();
    }
  }
  w.moving = distance(before, w.position) > .01;
  if (w.moving) w.stride += distance(before, w.position) / 5;
  if (!w.path.length) w.target = null;
  return w.moving;
}
