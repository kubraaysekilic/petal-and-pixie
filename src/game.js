import {
  FLOWERS,
  CHARACTERS,
  UPGRADES,
  DECORATIONS,
  WEATHER,
  CRAFTS,
  ACHIEVEMENTS,
  CHAPTERS,
  ENCOUNTERS,
  F,
  C,
} from "./data.js?v=3.1.0";
export * from "./data.js?v=3.1.0";
import { freshVillage, validVillage, customer, nearCustomer, tip, finishService } from './village.js?v=3.1.0';
import { POND, NOTICE_BOARD, distance } from './navigation.js?v=3.1.0';
import { freshBoard, validBoard, commissions, commissionReady } from './commissions.js?v=3.1.0';
export { commissions, commissionReady } from './commissions.js?v=3.1.0';
const countMap = () => Object.fromEntries(FLOWERS.map((f) => [f.id, 0]));
const int = (v, min = 0, max = 1e9) =>
  Number.isSafeInteger(v) && v >= min && v <= max;
export const capacity = (s) => 8 + s.upgrades.well * 4;
export const weather = (s) => WEATHER[(s.day - 1) % WEATHER.length];
export const level = (s) => 1 + Math.floor(s.xp / 160);
export const active = (s) => C(s.active);
export const owned = (s) => s.unlocked.map(F);
export const amount = (s, id) => s.stock[id].normal + s.stock[id].star;
export const bagTotal = (s) =>
  Object.values(s.stock).reduce((n, v) => n + v.normal + v.star, 0);
export const goalValue = (s, key) =>
  key === "species"
    ? s.unlocked.length
    : key === "fairies"
      ? s.characters.length
      : key === "plots"
        ? s.plotCount
        : s.stats[key] || 0;
export const result = (ok, message) => ({ ok, message });
function gain(s, n) {
  s.coins += n;
  s.stats.earned += n;
  s.daily.income += n;
}
function spend(s, n) {
  s.coins -= n;
  s.daily.expenses += n;
}
function daily(s) {
  s.daily = {
    harvests: 0,
    orders: 0,
    crafts: 0,
    claimed: [],
    forages: 0,
    bee: false,
    pet: false,
    income: 0,
    expenses: 0,
    tips: 0,
  };
}
function random(seed) {
  let v = seed >>> 0;
  return () => {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    return v / 4294967296;
  };
}
export function makeOrder(s) {
  const serial = s.serial++,
    rng = random(serial * 73 + s.day * 137),
    ids = s.unlocked;
  const guests = CHARACTERS.filter(c => c.id !== s.active);
  const visitor = guests[(serial + s.day - 2) % guests.length];
  const kind =
    ids.length >= 3 && serial % 5 === 0
      ? "variety"
      : ids.length >= 2 && serial % 4 === 0
        ? "color"
        : "exact";
  const first = ids[Math.floor(rng() * ids.length)],
    size = s.day >= 3 && serial % 3 === 0 ? 4 : 3;
  const items = { [first]: kind === "variety" ? 3 : size };
  if (kind === "exact" && ids.length > 1 && serial % 2 === 0) {
    const second = ids[(ids.indexOf(first) + 1) % ids.length];
    items[first] = size - 1;
    items[second] = 1;
  }
  return {
    id: serial,
    visitor: visitor.id,
    kind,
    items,
    color: F(first).group,
    size: kind === "variety" ? 3 : size,
    premium: s.day >= 3 && serial % 6 === 0 ? 1 : 0,
  };
}
export function fresh() {
  const s = {
    version: 2,
    day: 1,
    coins: 35,
    xp: 0,
    total: 0,
    served: 0,
    serial: 1,
    active: "mira",
    characters: ["mira"],
    unlocked: ["chamomile"],
    seeds: countMap(),
    stock: Object.fromEntries(
      FLOWERS.map((f) => [f.id, { normal: 0, star: 0 }]),
    ),
    plotCount: 4,
    beds: Array(8).fill(null),
    bouquet: [],
    orders: [],
    water: 8,
    nectar: 0,
    items: { fertilizer: 1, potion: 1, tea: 0, perfume: 0 },
    upgrades: { plots: 0, watering: 0, soil: 0, sign: 0, hive: 0, well: 0 },
    decor: [],
    pet: false,
    friendship: Object.fromEntries(CHARACTERS.map((c) => [c.id, 0])),
    mastery: countMap(),
    claimed: [],
    chapter: 0,
    skillDay: 0,
    forageAt: 0,
    eventDone: 0,
    rescueDay: 0,
    stats: { harvests: 0, orders: 0, crafts: 0, earned: 0 },
    daily: null,
    log: [],
    village: freshVillage(),
  };
  s.seeds.chamomile = 8;
  daily(s);
  s.board = freshBoard(s);
  s.orders = Array.from({ length: 3 }, () => makeOrder(s));
  return s;
}
export function log(s, message) {
  s.log.unshift(message);
  s.log = s.log.slice(0, 12);
  return result(true, message);
}
export function growthTime(s, id) {
  let mult = 1 - s.upgrades.watering * 0.15;
  if (s.active === "nil") mult *= 0.75;
  if (weather(s).id === "sun" && F(id).group === "sarı") mult *= 0.75;
  return Math.ceil(F(id).time * 1000 * mult);
}
export function status(b, now = Date.now()) {
  return !b
    ? "empty"
    : !b.watered
      ? "thirsty"
      : now >= b.readyAt
        ? "ready"
        : "growing";
}
function waterBed(s, b, now) {
  b.watered = true;
  b.startedAt = now;
  b.readyAt = now + growthTime(s, b.id);
  if (weather(s).id === "moon" && ["mor", "mavi"].includes(F(b.id).group))
    b.quality = true;
}
export function plant(s, index, id, now = Date.now()) {
  if (
    !int(index, 0, s.plotCount - 1) ||
    !s.unlocked.includes(id) ||
    s.beds[index]
  )
    return result(false, "Bu tarha ekim yapılamıyor.");
  if (s.seeds[id] < 1)
    return result(false, "Tohum kalmadı. Pazardan alabilirsin.");
  s.seeds[id]--;
  const b = {
    id,
    watered: false,
    startedAt: 0,
    readyAt: 0,
    quality: false,
    cared: false,
    fed: false,
    potion: false,
  };
  s.beds[index] = b;
  if (weather(s).id === "rain") waterBed(s, b, now);
  return log(s, `${F(id).name} ekildi.`);
}
export function water(s, index, now = Date.now()) {
  const b = s.beds[index];
  if (!b || b.watered) return result(false, "Bu tarhın suya ihtiyacı yok.");
  if (s.water < 1) return result(false, "Suluktaki su bitti. Kuyudan doldur.");
  s.water--;
  waterBed(s, b, now);
  return log(s, "Tarh sulandı.");
}
export function refill(s) {
  if (distance(s.village.player, POND.shore) > 25)
    return result(false, "Suluğu doldurmak için göletin yanına git.");
  if (s.water === capacity(s)) return result(false, "Suluk zaten dolu.");
  s.water = capacity(s);
  return log(s, "Suluk doldu.");
}
export function care(s, index, now = Date.now()) {
  const b = s.beds[index];
  if (!b || !b.watered || b.cared || status(b, now) === "ready")
    return result(false, "Bakım için büyüyen bir çiçek seç.");
  if (now < b.startedAt + (b.readyAt - b.startedAt) * 0.35)
    return result(false, "Filiz biraz büyüsün; ardından bakım yapabilirsin.");
  b.cared = true;
  b.quality = true;
  return log(s, "Bakım tamam. Bu hasat yıldızlı olacak.");
}
export function useItem(s, index, item, now = Date.now()) {
  const b = s.beds[index];
  if (
    !b ||
    !b.watered ||
    !["fertilizer", "potion"].includes(item) ||
    s.items[item] < 1
  )
    return result(false, "Büyüyen bir tarh ve uygun malzeme gerekiyor.");
  if (
    status(b, now) === "ready" ||
    (item === "fertilizer" && b.fed) ||
    (item === "potion" && b.potion)
  )
    return result(false, "Bu tarhta artık kullanılamaz.");
  s.items[item]--;
  if (item === "fertilizer") {
    b.fed = true;
    b.quality = true;
  } else {
    b.potion = true;
    b.readyAt = now;
  }
  return log(
    s,
    item === "fertilizer" ? "Tarh gübrelendi." : "Çiçek hemen açtı.",
  );
}
export function harvest(s, index, now = Date.now()) {
  const b = s.beds[index];
  if (!b || status(b, now) !== "ready")
    return result(false, "Henüz hasat zamanı değil.");
  const n =
    2 +
    s.upgrades.soil +
    (s.active === "mira" && b.id === "chamomile" ? 1 : 0) +
    (b.fed ? 1 : 0) +
    (s.active === "moka" && b.fed ? 1 : 0) +
    (s.active === "ember" && b.potion ? 2 : 0);
  const quality =
    b.quality || (s.mastery[b.id] > 0 && (s.mastery[b.id] + 1) % 5 === 0);
  s.stock[b.id][quality ? "star" : "normal"] += n;
  s.mastery[b.id]++;
  s.beds[index] = null;
  s.stats.harvests++;
  s.daily.harvests++;
  s.xp += 8;
  s.nectar += 1 + s.upgrades.hive + (s.active === "flora" ? 1 : 0);
  return log(s, `+${n} ${F(b.id).name}${quality ? " ★" : ""}, +nektar`);
}
export function seedCost(s, id, qty) {
  return Math.max(
    1,
    Math.ceil(
      F(id).seed *
        qty *
        (s.active === "defne" ? 0.8 : 1) *
        (s.day % 3 === 0 ? 0.85 : 1),
    ),
  );
}
export function buySeeds(s, id, qty = 5) {
  if (!s.unlocked.includes(id) || ![1, 5, 10].includes(qty))
    return result(false, "Önce bu türü açmalısın.");
  const cost = seedCost(s, id, qty);
  if (s.coins < cost) return result(false, "Yeterli yaprak yok.");
  spend(s, cost);
  s.seeds[id] += qty;
  return log(s, `${qty} ${F(id).name} tohumu alındı.`);
}
export function unlockFlower(s, id) {
  const f = F(id);
  if (!f || s.unlocked.includes(id)) return result(false, "Bu tür zaten açık.");
  if (level(s) < f.level) return result(false, `Bu çiçek için seviye ${f.level} gerekiyor.`);
  if (s.coins < f.unlock) return result(false, "Yeterli yaprak yok.");
  spend(s, f.unlock);
  s.unlocked.push(id);
  s.seeds[id] += 3;
  return log(s, `${f.name} açıldı. +3 tohum`);
}
export function buyCharacter(s, id) {
  const c = C(id);
  if (!c || s.characters.includes(id))
    return result(false, "Bu peri zaten sende.");
  if (level(s) < c.level) return result(false, `${c.name} için seviye ${c.level} gerekiyor.`);
  if (s.coins < c.price) return result(false, "Yeterli yaprak yok.");
  spend(s, c.price);
  s.characters.push(id);
  if (!s.unlocked.includes(c.flower)) s.unlocked.push(c.flower);
  s.seeds[c.flower] += 5;
  return log(s, `${c.name} katıldı. ${F(c.flower).name} +5 tohum`);
}
export function equip(s, id) {
  if (!s.characters.includes(id))
    return result(false, "Bu peri henüz açık değil.");
  s.active = id;
  return log(s, `${C(id).name} seçildi.`);
}
export function power(s, now = Date.now()) {
  if (s.skillDay === s.day) return result(false, "Günlük yetenek kullanıldı.");
  const c = active(s),
    growing = s.beds.filter(
      (b) => b && b.watered && status(b, now) !== "ready",
    );
  if (c.power === "ripen" && !growing.length)
    return result(false, "Önce çiçek ek ve sula.");
  if (c.power === "quality" && !s.beds.some(Boolean))
    return result(false, "Önce çiçek ek.");
  s.skillDay = s.day;
  if (c.power === "ripen") growing.forEach((b) => (b.readyAt = now));
  if (c.power === "rain") {
    s.beds.filter((b) => b && !b.watered).forEach((b) => waterBed(s, b, now));
    s.water = capacity(s);
  }
  if (c.power === "gift") s.stock[c.flower].star += 3;
  if (c.power === "quality")
    s.beds.filter(Boolean).forEach((b) => (b.quality = true));
  if (c.power === "seeds") s.unlocked.forEach((id) => (s.seeds[id] += 2));
  if (c.power === "fertilizer") s.items.fertilizer += 2;
  if (c.power === "basket") {
    gain(s, 30);
    s.nectar += 3;
  }
  if (c.power === "tea") {
    s.items.potion += 2;
    s.nectar += 2;
  }
  return log(s, `${c.skill} kullanıldı.`);
}
export function addFlower(s, id, quality = "normal") {
  if (
    !F(id) ||
    !["normal", "star"].includes(quality) ||
    s.stock[id][quality] < 1 ||
    s.bouquet.length >= 5
  )
    return result(false, "Bu çiçek eklenemiyor.");
  s.stock[id][quality]--;
  s.bouquet.push({ id, quality });
  return result(true, "Çiçek eklendi.");
}
export function clearBouquet(s) {
  for (const b of s.bouquet) s.stock[b.id][b.quality]++;
  s.bouquet = [];
  return result(true, "Çiçekler rafa döndü.");
}
export function matches(s, orderId) {
  const o = s.orders.find((o) => o.id === orderId);
  if (
    !o ||
    s.bouquet.length !== o.size ||
    s.bouquet.filter((b) => b.quality === "star").length < o.premium
  )
    return false;
  if (o.kind === "color")
    return s.bouquet.every((b) => F(b.id).group === o.color);
  if (o.kind === "variety")
    return new Set(s.bouquet.map((b) => b.id)).size === o.size;
  const counts = {};
  s.bouquet.forEach((b) => (counts[b.id] = (counts[b.id] || 0) + 1));
  return (
    Object.keys(counts).length === Object.keys(o.items).length &&
    Object.entries(o.items).every(([id, n]) => counts[id] === n)
  );
}
export function reward(s, o) {
  let base =
    s.bouquet.reduce(
      (n, b) =>
        n +
        F(b.id).value *
          (b.quality === "star" ? (s.active === "aurora" ? 2 : 1.5) : 1),
      0,
    ) + 8;
  let bonus =
    1 +
    s.upgrades.sign * 0.1 +
    (s.active === "lale" ? 0.15 : 0) +
    (weather(s).id === "festival"
      ? 0.3
      : weather(s).id === "breeze"
        ? 0.15
        : 0);
  return (
    Math.round(base * bonus) +
    Math.min(12, s.friendship[o.visitor] * 2) +
    (s.decor.includes("lanterns") ? 2 : 0) +
    (s.decor.includes("arch") ? 3 : 0)
  );
}
export function deliver(s, orderId) {
  if (!matches(s, orderId)) return result(false, "Buket siparişle eşleşmiyor.");
  const index = s.orders.findIndex((o) => o.id === orderId),
    o = s.orders[index],
    pay = reward(s, o);
  gain(s, pay);
  s.friendship[o.visitor]++;
  s.total++;
  s.served++;
  s.stats.orders++;
  s.daily.orders++;
  s.xp += 20;
  s.bouquet = [];
  s.orders[index] = makeOrder(s);
  return log(s, `${C(o.visitor).name}: Teşekkürler! +${pay} yaprak`);
}
export function serveCustomer(s, orderId) {
  const c = customer(s, orderId);
  if (!c || c.phase !== 'accepted' || !nearCustomer(s, c))
    return result(false, "Siparişi al ve teslim için müşterinin yanına git.");
  const bonus = tip(s, orderId);
  const delivered = deliver(s, orderId);
  if (!delivered.ok) return delivered;
  gain(s, bonus);
  s.daily.tips += bonus;
  const gift = finishService(s, c, bonus);
  if (gift) s.nectar++;
  const message = `${delivered.message}${bonus ? ` · ${bonus} bahşiş` : ''}${gift ? ' · Servis serisi: +1 nektar' : ''}`;
  s.log[0] = message;
  return { ok: true, message, tip: bonus };
}
export function prepareBouquet(s, orderId) {
  const o = s.orders.find(o => o.id === orderId);
  if (!o) return result(false, 'Sipariş bulunamadı.');
  const available = structuredClone(s.stock);
  for (const b of s.bouquet) available[b.id][b.quality]++;
  const ids = o.kind === 'exact' ? Object.entries(o.items).flatMap(([id,n]) => Array(n).fill(id)) : [];
  if (o.kind !== 'exact') {
    const flowers = owned(s).filter(f => (o.kind !== 'color' || f.group === o.color) && amount({stock: available}, f.id));
    // A premium variety must include a species with a starred flower.
    if (o.premium) flowers.sort((a,b) => Number(available[b.id].star > 0) - Number(available[a.id].star > 0));
    for (const f of flowers) {
      const n = o.kind === 'variety' ? 1 : Math.min(o.size - ids.length, available[f.id].normal + available[f.id].star);
      ids.push(...Array(n).fill(f.id));
      if (ids.length === o.size) break;
    }
  }
  const bouquet = [];
  for (const id of ids) {
    const quality = available[id].normal ? 'normal' : 'star';
    if (!available[id][quality]) return result(false, 'Tarife yetecek çiçek yok.');
    available[id][quality]--; bouquet.push({id,quality});
  }
  if (o.premium && !bouquet.some(b => b.quality === 'star')) {
    const b = bouquet.find(b => available[b.id].star > 0);
    if (b) { available[b.id].normal++; available[b.id].star--; b.quality = 'star'; }
  }
  if (!matches({...s,bouquet}, orderId)) return result(false, 'Tarife yetecek çiçek veya ★ kalite yok.');
  s.stock = available; s.bouquet = bouquet;
  return result(true, 'Buket hazır. Müşterine götürebilirsin.');
}
export function sell(s, id, quality = "normal", qty = 1) {
  if (
    !F(id) ||
    !["normal", "star"].includes(quality) ||
    !int(qty, 1, 99) ||
    s.stock[id][quality] < qty
  )
    return result(false, "Yeterli çiçek yok.");
  s.stock[id][quality] -= qty;
  const value = Math.round(
    F(id).value *
      qty *
      (quality === "star" ? 1.5 : 1) *
      (s.active === "amber" ? 1.2 : 1),
  );
  gain(s, value);
  return log(s, `Çiçek satıldı. +${value} yaprak`);
}
export function upgrade(s, id) {
  const u = UPGRADES.find((u) => u.id === id),
    lv = s.upgrades[id];
  if (!u || lv >= u.costs.length)
    return result(false, "Geliştirme tamamlandı.");
  if (s.coins < u.costs[lv]) return result(false, "Yeterli yaprak yok.");
  spend(s, u.costs[lv]);
  s.upgrades[id]++;
  if (id === "plots") s.plotCount++;
  if (id === "well") s.water = capacity(s);
  return log(s, `${u.name} geliştirildi.`);
}
export function buyDecor(s, id) {
  const d = DECORATIONS.find((d) => d.id === id);
  if (!d || s.decor.includes(id)) return result(false, "Zaten alındı.");
  if (s.coins < d.price) return result(false, "Yeterli yaprak yok.");
  spend(s, d.price);
  s.decor.push(id);
  return log(s, `${d.name} yerleştirildi.`);
}
export function buyItem(s, item) {
  const costs = { fertilizer: 15, potion: 20 };
  if (!costs[item] || s.coins < costs[item])
    return result(false, "Yeterli yaprak yok.");
  spend(s, costs[item]);
  s.items[item]++;
  return log(s, "Malzeme alındı.");
}
export function craft(s, id, flower) {
  const r = CRAFTS.find((r) => r.id === id);
  if (
    !r ||
    !F(flower) ||
    s.stock[flower].normal < r.flower ||
    s.nectar < r.nectar
  )
    return result(false, "Normal çiçek veya nektar eksik.");
  s.stock[flower].normal -= r.flower;
  s.nectar -= r.nectar;
  s.items[id]++;
  s.stats.crafts++;
  s.daily.crafts++;
  s.xp += 12;
  return log(s, `${r.name} üretildi.`);
}
export function sellProduct(s, id) {
  const price = { tea: 45, perfume: 95 };
  if (!price[id] || s.items[id] < 1) return result(false, "Ürün yok.");
  s.items[id]--;
  const n = Math.round(price[id] * (s.active === "amber" ? 1.2 : 1));
  gain(s, n);
  return log(s, `Ürün satıldı. +${n} yaprak`);
}
export function forage(s, now = Date.now()) {
  if (now < s.forageAt) return result(false, "Patika birazdan yeniden açılır.");
  const n = s.active === "hazel" ? 2 : 1;
  s.forageAt = now + 45000;
  s.daily.forages++;
  gain(s, 7 * n);
  s.nectar += n;
  const id = s.unlocked[(s.daily.forages + s.day - 2) % s.unlocked.length];
  s.seeds[id] += n;
  return log(
    s,
    `Ormandan: +${7 * n} yaprak, +${n} nektar, +${n} ${F(id).name} tohumu`,
  );
}
export function rescue(s) {
  if (
    s.rescueDay === s.day ||
    s.coins >= F('chamomile').seed ||
    s.seeds.chamomile > 0 ||
    bagTotal(s) > 0 ||
    s.bouquet.length ||
    s.beds.some(Boolean)
  )
    return result(false, "Destek paketi şu anda gerekmiyor.");
  s.rescueDay = s.day;
  s.seeds.chamomile += 2;
  return log(s, "Komşundan 2 papatya tohumu geldi.");
}
export function adopt(s) {
  if (s.pet || s.coins < 120)
    return result(
      false,
      s.pet ? "Fındık zaten yanında." : "120 yaprak gerekiyor.",
    );
  spend(s, 120);
  s.pet = true;
  return log(s, "Fındık bahçeye yerleşti.");
}
export function feed(s, id) {
  if (!s.pet || s.daily.pet || !F(id) || s.stock[id].normal < 1)
    return result(
      false,
      "Bir normal çiçek gerekiyor; günde bir kez beslenebilir.",
    );
  s.stock[id].normal--;
  s.daily.pet = true;
  s.items.fertilizer++;
  s.nectar += 3;
  return log(s, "Fındık sana 1 gübre ve 3 nektar getirdi.");
}
export function collectHoney(s) {
  if (!s.upgrades.hive || s.daily.bee)
    return result(false, "Bal bugün toplandı veya kovan yok.");
  s.daily.bee = true;
  gain(s, 15 * s.upgrades.hive);
  s.nectar += 2;
  return log(s, `Bal satıldı. +${15 * s.upgrades.hive} yaprak, +2 nektar`);
}
export const encounter = (s) => ENCOUNTERS[(s.day - 1) % ENCOUNTERS.length];
export function eventChoice(s, choice) {
  if (s.eventDone === s.day || !["trade", "help"].includes(choice))
    return result(false, "Bugünkü ziyaret tamamlandı.");
  const e = encounter(s),
    day = (s.day - 1) % 5,
    last = s.unlocked.at(-1);
  if (choice === "trade") {
    if (s.coins < e.cost) return result(false, `${e.cost} yaprak gerekiyor.`);
    spend(s, e.cost);
    if (day === 0) {
      s.items.potion++;
      s.items.fertilizer++;
    }
    if (day === 1) s.items.fertilizer += 2;
    if (day === 2) s.seeds[last] += 5;
    if (day === 3) s.stock[last].star += 3;
    if (day === 4) {
      s.items.tea++;
      s.items.potion++;
    }
  } else {
    if (day === 0) {
      gain(s, 8);
      s.nectar += 2;
    }
    if (day === 1) {
      s.stock.chamomile.normal += 2;
      s.nectar++;
    }
    if (day === 2) {
      s.seeds.chamomile += 3;
      s.nectar += 2;
    }
    if (day === 3) {
      gain(s, 10);
      s.nectar += 2;
    }
    if (day === 4) {
      gain(s, 16);
      s.nectar += 3;
    }
  }
  s.eventDone = s.day;
  return log(
    s,
    `${C(e.visitor).name}: ${choice === "trade" ? e.trade : e.help}`,
  );
}
export function dailyQuests(s) {
  return [
    { id: "harvests", name: "6 tarh hasat et", target: 6, reward: 25 },
    { id: "orders", name: "4 buket teslim et", target: 4, reward: 35 },
    { id: "crafts", name: "2 ürün üret", target: 2, reward: 25 },
  ].map((q) => ({
    ...q,
    value: s.daily[q.id],
    claimed: s.daily.claimed.includes(q.id),
  }));
}
export function claimDaily(s, id) {
  const q = dailyQuests(s).find((q) => q.id === id);
  if (!q || q.claimed || q.value < q.target)
    return result(false, "Görev henüz tamamlanmadı.");
  s.daily.claimed.push(id);
  gain(s, q.reward);
  return log(s, `Görev ödülü: +${q.reward} yaprak`);
}
export function claimAchievement(s, id) {
  const a = ACHIEVEMENTS.find((a) => a.id === id);
  if (!a || s.claimed.includes(id) || goalValue(s, a.stat) < a.target)
    return result(false, "Rozet henüz hazır değil.");
  s.claimed.push(id);
  gain(s, a.reward);
  return log(s, `${a.name}: +${a.reward} yaprak`);
}
export function claimChapter(s) {
  const c = CHAPTERS[s.chapter];
  if (!c || goalValue(s, c.kind) < c.target)
    return result(false, "Bölüm hedefi henüz tamamlanmadı.");
  gain(s, c.reward);
  s.chapter++;
  s.items.potion++;
  return log(s, `Bölüm tamamlandı. +${c.reward} yaprak, +1 iksir`);
}
export function nextDay(s) {
  if (s.served < 4)
    return result(false, "Yeni gün için en az 4 buket teslim et.");
  clearBouquet(s);
  s.day++;
  s.served = 0;
  daily(s);
  s.board = freshBoard(s);
  s.water = capacity(s);
  if (s.decor.includes("pond")) s.nectar += 3;
  s.orders = Array.from({ length: 3 }, () => makeOrder(s));
  s.village.visitors = [];
  s.village.nextArrival = s.village.clock + 1.5;
  return log(s, `${s.day}. gün · ${weather(s).name}`);
}
export function deliverCommission(s, id) {
  if (distance(s.village.player, NOTICE_BOARD) > 20)
    return result(false, 'Paketi dükkânın yanındaki panoya götür.');
  if (!commissionReady(s,id)) return result(false, s.board.claimed ? 'Bugünün özel siparişi tamamlandı.' : 'Rafta istenen tür ve kalitede yeterli çiçek yok.');
  const o = commissions(s).find(o => o.id === id);
  for (const [flower,qty] of Object.entries(o.items)) s.stock[flower][o.quality] -= qty;
  s.board.claimed = id;
  gain(s,o.reward); s.nectar += o.nectar; s.xp += 12;
  return log(s, `${o.name}: +${o.reward} yaprak, +${o.nectar} nektar`);
}
export function daySummary(s) {
  return { income:s.daily.income, expenses:s.daily.expenses, net:s.daily.income-s.daily.expenses,
    tips:s.daily.tips, orders:s.daily.orders, harvests:s.daily.harvests, crafts:s.daily.crafts,
    commission:!!s.board.claimed, balance:s.coins, nextWeather:WEATHER[s.day % WEATHER.length] };
}
function validate(s) {
  if (
    !s ||
    s.version !== 2 ||
    !int(s.day, 1, 1e6) ||
    !int(s.coins) ||
    !int(s.xp) ||
    !int(s.total) ||
    !int(s.served) ||
    !int(s.serial, 1) ||
    !int(s.plotCount, 4, 8) ||
    !Array.isArray(s.characters) ||
    !s.characters.includes("mira") ||
    s.characters.some((id) => !C(id)) ||
    new Set(s.characters).size !== s.characters.length ||
    !s.characters.includes(s.active) ||
    !Array.isArray(s.unlocked) ||
    !s.unlocked.includes("chamomile") ||
    s.unlocked.some((id) => !F(id)) ||
    new Set(s.unlocked).size !== s.unlocked.length
  )
    return false;
  for (const f of FLOWERS)
    if (
      !int(s.seeds?.[f.id]) ||
      !int(s.stock?.[f.id]?.normal) ||
      !int(s.stock?.[f.id]?.star) ||
      !int(s.mastery?.[f.id])
    )
      return false;
  for (const u of UPGRADES)
    if (!int(s.upgrades?.[u.id], 0, u.costs.length)) return false;
  if (
    s.plotCount !== 4 + s.upgrades.plots ||
    !int(s.water, 0, capacity(s)) ||
    !int(s.nectar) ||
    !Array.isArray(s.beds) ||
    s.beds.length !== 8
  )
    return false;
  if (
    s.beds.some(
      (b, i) =>
        b &&
        (i >= s.plotCount ||
          !s.unlocked.includes(b.id) ||
          ["watered", "quality", "cared", "fed", "potion"].some(
            (k) => typeof b[k] !== "boolean",
          ) ||
          !Number.isFinite(b.readyAt) ||
          !Number.isFinite(b.startedAt) ||
          b.readyAt < 0 ||
          b.startedAt < 0),
    )
  )
    return false;
  if (
    !Array.isArray(s.bouquet) ||
    s.bouquet.length > 5 ||
    s.bouquet.some(
      (b) =>
        !s.unlocked.includes(b.id) || !["normal", "star"].includes(b.quality),
    )
  )
    return false;
  if (
    !Array.isArray(s.orders) ||
    s.orders.length !== 3 ||
    new Set(s.orders.map((o) => o.id)).size !== 3 ||
    s.orders.some(
      (o) =>
        !int(o.id, 1) ||
        o.id >= s.serial ||
        !C(o.visitor) ||
        !["exact", "variety", "color"].includes(o.kind) ||
        !int(o.size, 3, 4) ||
        !int(o.premium, 0, 1) ||
        !o.items ||
        Object.entries(o.items).some(
          ([id, n]) => !s.unlocked.includes(id) || !int(n, 1, 4),
        ) ||
        Object.values(o.items).reduce((a, b) => a + b, 0) !== o.size ||
        !FLOWERS.some((f) => f.group === o.color),
    )
  )
    return false;
  if (
    !s.daily ||
    ["harvests", "orders", "crafts", "forages"].some((k) => !int(s.daily[k])) ||
    !Array.isArray(s.daily.claimed) ||
    s.daily.claimed.some(
      (k) => !["harvests", "orders", "crafts"].includes(k),
    ) ||
    typeof s.daily.bee !== "boolean" ||
    typeof s.daily.pet !== "boolean"
  )
    return false;
  if (
    ["harvests", "orders", "crafts", "earned"].some(
      (k) => !int(s.stats?.[k]),
    ) ||
    ["fertilizer", "potion", "tea", "perfume"].some(
      (k) => !int(s.items?.[k]),
    ) ||
    CHARACTERS.some((c) => !int(s.friendship?.[c.id])) ||
    !int(s.chapter, 0, CHAPTERS.length) ||
    !int(s.skillDay) ||
    !int(s.eventDone) ||
    !int(s.rescueDay) ||
    !Number.isFinite(s.forageAt) ||
    s.forageAt < 0 ||
    typeof s.pet !== "boolean"
  )
    return false;
  if (
    !Array.isArray(s.claimed) ||
    s.claimed.some((id) => !ACHIEVEMENTS.some((a) => a.id === id)) ||
    !Array.isArray(s.decor) ||
    s.decor.some((id) => !DECORATIONS.some((d) => d.id === id)) ||
    !Array.isArray(s.log) ||
    s.log.length > 12 ||
    s.log.some((x) => typeof x !== "string" || x.length > 300)
  )
    return false;
  if (!validVillage(s.village, s.orders) || s.village.visitors.some(c => !C(c.fairy)) || !validBoard(s)) return false;
  if (['income','expenses','tips'].some(k => !int(s.daily[k])) || s.daily.tips > s.daily.income) return false;
  return true;
}
export function migrate(old) {
  if (
    !old ||
    old.version !== 1 ||
    !int(old.day, 1) ||
    !int(old.coins) ||
    !int(old.total) ||
    !int(old.level, 0, 2) ||
    !Array.isArray(old.stock) ||
    old.stock.length !== 3 ||
    old.stock.some((n) => !int(n)) ||
    !Array.isArray(old.bouquet) ||
    old.bouquet.length !== 3 ||
    old.bouquet.some((n) => !int(n, 0, 3))
  )
    return null;
  const s = fresh();
  s.day = old.day;
  s.coins = old.coins;
  s.total = old.total;
  s.stats.orders = old.total;
  s.xp = old.total * 20;
  s.unlocked = ["chamomile", "rose", "lavender"];
  s.board = freshBoard(s);
  s.upgrades.soil = old.level;
  s.upgrades.plots = 2;
  s.plotCount = 6;
  for (const [i, id] of ["rose", "chamomile", "lavender"].entries()) {
    s.stock[id].normal = old.stock[i] + old.bouquet[i];
    s.seeds[id] = 5;
  }
  // Existing v1 crops become one guaranteed mature flower; no old progress is silently lost.
  if (Array.isArray(old.beds))
    for (const b of old.beds)
      if (b && int(b.flower, 0, 2))
        s.stock[["rose", "chamomile", "lavender"][b.flower]].normal +=
          1 + old.level;
  s.orders = Array.from({ length: 3 }, () => makeOrder(s));
  log(s, "Eski bahçen yeni sürüme taşındı.");
  return s;
}
export function parseSave(raw) {
  try {
    if (typeof raw !== "string" || raw.length > 200000) return null;
    const s = JSON.parse(raw);
    if (s?.version === 1) return migrate(s);
    if (s?.version === 2 && !Object.hasOwn(s, 'village')) s.village = freshVillage();
    if (s?.version === 2 && Array.isArray(s.unlocked) && !Object.hasOwn(s,'board')) s.board = freshBoard(s);
    if (s?.version === 2 && s.daily && typeof s.daily === 'object')
      for (const k of ['income','expenses','tips']) if (!Object.hasOwn(s.daily,k)) s.daily[k] = 0;
    return validate(s) ? s : null;
  } catch {
    return null;
  }
}
export function restore(raw) {
  return parseSave(raw) || fresh();
}
