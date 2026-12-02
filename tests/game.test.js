import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../src/game.js";
const grow = (s, id = "chamomile", index = 0) => {
  assert.ok(G.plant(s, index, id, 100).ok);
  if (!s.beds[index].watered) assert.ok(G.water(s, index, 100).ok);
  return s.beds[index];
};
const satisfy = (s, o) => {
  G.clearBouquet(s);
  const ids =
    o.kind === "exact"
      ? Object.entries(o.items).flatMap(([id, n]) => Array(n).fill(id))
      : o.kind === "variety"
        ? s.unlocked.slice(0, 3)
        : Array(o.size).fill(
            s.unlocked.find((id) => G.F(id).group === o.color),
          );
  ids.forEach((id, i) => {
    const q = i < o.premium ? "star" : "normal";
    s.stock[id][q]++;
    G.addFlower(s, id, q);
  });
};
test("new game starts with one flower, one fairy and paid consumable seeds", () => {
  const s = G.fresh();
  assert.deepEqual(s.characters, ["mira"]);
  assert.deepEqual(s.unlocked, ["chamomile"]);
  assert.equal(G.bagTotal(s), 0);
  assert.equal(s.seeds.chamomile, 8);
  assert.equal(s.plotCount, 4);
  G.plant(s, 0, "chamomile", 0);
  assert.equal(s.seeds.chamomile, 7);
  assert.equal(G.plant(s, 0, "rose").ok, false);
});
test("water is consumed; exact growth boundary and one-time harvest", () => {
  const s = G.fresh(),
    b = grow(s);
  assert.equal(s.water, 7);
  assert.equal(G.harvest(s, 0, b.readyAt - 1).ok, false);
  assert.ok(G.harvest(s, 0, b.readyAt).ok);
  assert.equal(s.stock.chamomile.normal, 3);
  assert.equal(G.harvest(s, 0, b.readyAt).ok, false);
  assert.equal(s.nectar, 1);
});
test("care opens after 35 percent and yields starred flowers", () => {
  const s = G.fresh(),
    b = grow(s);
  assert.equal(G.care(s, 0, 101).ok, false);
  assert.ok(G.care(s, 0, 100 + (b.readyAt - 100) * 0.4).ok);
  assert.equal(G.care(s, 0, b.readyAt - 1).ok, false);
  G.harvest(s, 0, b.readyAt);
  assert.equal(s.stock.chamomile.star, 3);
});
test("fertilizer and potion consume stock once and change harvest", () => {
  const s = G.fresh();
  grow(s);
  assert.ok(G.useItem(s, 0, "fertilizer", 101).ok);
  assert.equal(G.useItem(s, 0, "fertilizer", 102).ok, false);
  assert.ok(G.useItem(s, 0, "potion", 102).ok);
  G.harvest(s, 0, 102);
  assert.equal(s.stock.chamomile.star, 4);
  assert.equal(s.items.potion, 0);
});
test("seed buying and unlock costs cannot overspend or duplicate unlock", () => {
  const s = G.fresh();
  assert.equal(G.buySeeds(s, "rose").ok, false);
  assert.equal(G.unlockFlower(s, "rose").ok, false);
  s.coins = 340;
  assert.equal(G.unlockFlower(s, "rose").ok, false, 'Coins alone do not bypass shop level');
  s.xp = 320;
  assert.ok(G.unlockFlower(s, "rose").ok);
  assert.equal(s.coins, 20);
  assert.equal(s.seeds.rose, 3);
  assert.equal(G.unlockFlower(s, "rose").ok, false);
  assert.equal(G.buySeeds(s, "rose", 5).ok, false);
  assert.ok(G.buySeeds(s, "rose", 1).ok);
  assert.equal(s.coins, 8);
});
test("purchased character unlocks signature, gives seeds, must be equipped", () => {
  const s = G.fresh();
  s.coins = 720;
  assert.equal(G.buyCharacter(s, "lale").ok, false);
  s.xp = 480;
  assert.ok(G.buyCharacter(s, "lale").ok);
  assert.equal(s.coins, 70);
  assert.ok(s.unlocked.includes("rose"));
  assert.equal(s.seeds.rose, 5);
  assert.equal(s.active, "mira");
  assert.ok(G.equip(s, "lale").ok);
  assert.equal(G.buyCharacter(s, "lale").ok, false);
  assert.equal(G.equip(s, "ember").ok, false);
});
test("daily power is shared across character switching", () => {
  const s = G.fresh();
  assert.equal(G.power(s, 100).ok, false);
  grow(s);
  assert.ok(G.power(s, 101).ok);
  s.coins = 700;
  s.xp = 480;
  assert.ok(G.buyCharacter(s, "lale").ok);
  assert.ok(G.equip(s, "lale").ok);
  assert.equal(G.power(s, 102).ok, false);
  assert.equal(s.stock.rose.star, 0);
});
test("bouquet is reversible and enforces capacity and inventory", () => {
  const s = G.fresh();
  s.stock.chamomile.normal = 6;
  for (let i = 0; i < 5; i++) assert.ok(G.addFlower(s, "chamomile").ok);
  assert.equal(G.addFlower(s, "chamomile").ok, false);
  assert.equal(G.addFlower(s, "rose").ok, false);
  G.clearBouquet(s);
  assert.equal(s.stock.chamomile.normal, 6);
});
test("only matching order can award once, replacement has a new id", () => {
  const s = G.fresh(),
    o = s.orders[0],
    before = s.coins;
  assert.equal(G.deliver(s, o.id).ok, false);
  satisfy(s, o);
  assert.ok(G.matches(s, o.id));
  const reward = G.reward(s, o);
  assert.ok(G.deliver(s, o.id).ok);
  assert.equal(s.coins, before + reward);
  assert.equal(G.deliver(s, o.id).ok, false);
  assert.equal(s.total, 1);
  assert.equal(s.friendship[o.visitor], 1);
});
test("variety and color recipes require their actual rules", () => {
  const s = G.fresh();
  s.unlocked.push("rose", "lavender");
  s.orders[0] = {
    id: 80,
    visitor: "nil",
    kind: "variety",
    items: { rose: 3 },
    color: "pembe",
    size: 3,
    premium: 0,
  };
  s.serial = 81;
  satisfy(s, s.orders[0]);
  assert.ok(G.matches(s, 80));
  G.clearBouquet(s);
  s.stock.rose.normal = 3;
  for (let i = 0; i < 3; i++) G.addFlower(s, "rose");
  assert.equal(G.matches(s, 80), false);
  s.orders[0].kind = "color";
  assert.ok(G.matches(s, 80));
});
test("premium order needs one star and pays a quality premium", () => {
  const s = G.fresh(),
    o = s.orders[0];
  o.premium = 1;
  satisfy(s, o);
  assert.ok(G.matches(s, o.id));
  const withStar = G.reward(s, o);
  s.bouquet.forEach((b) => (b.quality = "normal"));
  assert.equal(G.matches(s, o.id), false);
  assert.ok(withStar > G.reward(s, o));
});
test("new day resets daily limits but preserves gardens and returns bouquet", () => {
  const s = G.fresh();
  assert.equal(G.nextDay(s).ok, false);
  s.served = 4;
  grow(s);
  s.stock.chamomile.normal = 1;
  G.addFlower(s, "chamomile");
  s.daily.bee = true;
  assert.ok(G.nextDay(s).ok);
  assert.equal(s.day, 2);
  assert.equal(s.water, 8);
  assert.equal(s.stock.chamomile.normal, 1);
  assert.ok(s.beds[0]);
  assert.equal(s.daily.bee, false);
});
test("rain waters automatically and moon gives color quality", () => {
  const s = G.fresh();
  s.day = 2;
  G.plant(s, 0, "chamomile", 100);
  assert.ok(s.beds[0].watered);
  assert.equal(s.water, 8);
  s.day = 4;
  s.unlocked.push("lavender");
  s.seeds.lavender = 1;
  const b = grow(s, "lavender", 1);
  assert.ok(b.quality);
});
test("upgrades cost progressively and cannot exceed cap", () => {
  const s = G.fresh();
  s.coins = 10000;
  for (let i = 0; i < 4; i++) assert.ok(G.upgrade(s, "plots").ok);
  assert.equal(s.plotCount, 8);
  assert.equal(G.upgrade(s, "plots").ok, false);
  G.upgrade(s, "well");
  assert.equal(G.capacity(s), 12);
  assert.equal(s.water, 12);
});
test("craft consumes only normal flowers and rejects insufficient resources", () => {
  const s = G.fresh();
  s.stock.chamomile.normal = 4;
  s.stock.chamomile.star = 50;
  s.nectar = 1;
  assert.ok(G.craft(s, "tea", "chamomile").ok);
  assert.equal(s.stock.chamomile.normal, 0);
  assert.equal(s.stock.chamomile.star, 50);
  assert.equal(G.craft(s, "tea", "chamomile").ok, false);
  const before = s.coins;
  assert.ok(G.sellProduct(s, "tea").ok);
  assert.equal(s.coins, before + 45);
  assert.equal(G.sellProduct(s, "tea").ok, false);
});
test("forage respects cooldown; no cash or unlocked plants required", () => {
  const s = G.fresh();
  s.coins = 0;
  s.seeds.chamomile = 0;
  assert.ok(G.forage(s, 100).ok);
  assert.equal(s.coins, 7);
  assert.equal(G.forage(s, 101).ok, false);
  assert.ok(G.forage(s, 45100).ok);
});
test("rescue works only when genuinely stuck and once per day", () => {
  const s = G.fresh();
  assert.equal(G.rescue(s).ok, false);
  s.coins = 0;
  s.seeds.chamomile = 0;
  assert.ok(G.rescue(s).ok);
  s.seeds.chamomile = 0;
  assert.equal(G.rescue(s).ok, false);
});
test("daily, badge and chapter rewards cannot be claimed twice", () => {
  const s = G.fresh();
  s.daily.orders = 4;
  const n = s.coins;
  assert.ok(G.claimDaily(s, "orders").ok);
  assert.equal(s.coins, n + 35);
  assert.equal(G.claimDaily(s, "orders").ok, false);
  s.stats.orders = 3;
  assert.ok(G.claimAchievement(s, "first").ok);
  assert.equal(G.claimAchievement(s, "first").ok, false);
  assert.ok(G.claimChapter(s).ok);
  assert.equal(G.claimChapter(s).ok, false);
});
test("traveler choice, honey and pet rewards are once daily", () => {
  const s = G.fresh();
  assert.ok(G.eventChoice(s, "help").ok);
  assert.equal(G.eventChoice(s, "trade").ok, false);
  s.coins = 1000;
  G.upgrade(s, "hive");
  assert.ok(G.collectHoney(s).ok);
  assert.equal(G.collectHoney(s).ok, false);
  G.adopt(s);
  s.stock.chamomile.normal = 2;
  assert.ok(G.feed(s, "chamomile").ok);
  assert.equal(G.feed(s, "chamomile").ok, false);
});
test("five encounters have distinct rewards and reject unaffordable trades atomically", () => {
  const rewards = [
    (s) => s.items.fertilizer === 2 && s.items.potion === 2,
    (s) => s.items.fertilizer === 3,
    (s) => s.seeds.chamomile === 13,
    (s) => s.stock.chamomile.star === 3,
    (s) => s.items.tea === 1 && s.items.potion === 2,
  ];
  for (let day = 1; day <= 5; day++) {
    const s = G.fresh();
    s.day = day;
    s.coins = 0;
    const before = JSON.stringify(s);
    assert.equal(G.eventChoice(s, "trade").ok, false);
    assert.equal(JSON.stringify(s), before);
    s.coins = 30;
    const cost = G.encounter(s).cost;
    assert.ok(G.eventChoice(s, "trade").ok);
    assert.equal(s.coins, 30 - cost);
    assert.ok(rewards[day - 1](s));
    assert.equal(G.eventChoice(s, "help").ok, false);
    const free = G.fresh();
    free.day = day;
    free.coins = 0;
    assert.ok(G.eventChoice(free, "help").ok);
    assert.equal(free.coins >= 0, true);
    assert.ok(G.parseSave(JSON.stringify(free)));
  }
});
test("character and weather bonuses affect actual costs, growth and sale value", () => {
  const s = G.fresh();
  s.active = "defne";
  assert.equal(G.seedCost(s, "chamomile", 5), 20);
  s.day = 3;
  assert.equal(G.seedCost(s, "chamomile", 5), 17);
  s.day = 1;
  s.active = "nil";
  assert.equal(G.growthTime(s, "chamomile"), 18000);
  s.active = "amber";
  s.items.tea = 1;
  const before = s.coins;
  G.sellProduct(s, "tea");
  assert.equal(s.coins - before, 54);
  s.active = "mira";
  satisfy(s, s.orders[0]);
  const normal = G.reward(s, s.orders[0]);
  s.day = 5;
  assert.ok(G.reward(s, s.orders[0]) > normal);
});
test("all new generated orders are achievable with unlocked species", () => {
  const s = G.fresh();
  s.day = 6;
  s.unlocked = G.FLOWERS.map((f) => f.id);
  for (let i = 0; i < 100; i++) {
    s.orders[0] = G.makeOrder(s);
    satisfy(s, s.orders[0]);
    assert.ok(G.matches(s, s.orders[0].id));
    assert.ok(G.parseSave(JSON.stringify(s)));
  }
});
test("save round trip preserves timers, paid unlocks and reserved stock", () => {
  const s = G.fresh();
  grow(s);
  s.coins = 700;
  s.xp = 480;
  assert.ok(G.buyCharacter(s, "lale").ok);
  s.stock.rose.star = 2;
  G.addFlower(s, "rose", "star");
  assert.deepEqual(G.parseSave(JSON.stringify(s)), s);
});
test("bad saves are rejected without silently replacing data on import", () => {
  for (const raw of [
    "null",
    "bad",
    "{}",
    JSON.stringify({ ...G.fresh(), coins: -1 }),
    JSON.stringify({ ...G.fresh(), characters: ["unknown"] }),
    JSON.stringify({ ...G.fresh(), orders: [] }),
  ])
    assert.equal(G.parseSave(raw), null);
});
test("v1 save migration preserves currency, flower stock and planted progress", () => {
  const s = G.parseSave(
    JSON.stringify({
      version: 1,
      day: 2,
      coins: 37,
      total: 3,
      level: 1,
      stock: [1, 2, 3],
      bouquet: [1, 0, 0],
      beds: [{ flower: 0 }, null],
    }),
  );
  assert.equal(s.version, 2);
  assert.equal(s.coins, 37);
  assert.equal(s.stock.rose.normal, 4);
  assert.equal(s.stock.lavender.normal, 3);
  assert.equal(s.plotCount, 6);
  assert.ok(G.parseSave(JSON.stringify(s)));
});
test("simulated first 15 days can finance progression without cheating currency", () => {
  const s = G.fresh();
  let now = 100;
  for (let day = 1; day <= 15; day++) {
    for (let k = 0; k < 4; k++) {
      const o = s.orders[0];
      for (const [id, n] of Object.entries(o.items)) {
        while (s.stock[id].normal + s.stock[id].star < n) {
          if (!s.seeds[id]) {
            while (s.coins < G.seedCost(s, id, 1)) {
              G.forage(s, now);
              now += 45001;
            }
            assert.ok(G.buySeeds(s, id, 1).ok);
          }
          G.plant(s, 0, id, now);
          if (!s.beds[0].watered) {
            G.refill(s);
            G.water(s, 0, now);
          }
          const b = s.beds[0];
          G.care(s, 0, now + (b.readyAt - now) * 0.5);
          now = b.readyAt;
          G.harvest(s, 0, now);
        }
      }
      G.clearBouquet(s);
      for (const [id, n] of Object.entries(o.items))
        for (let j = 0; j < n; j++)
          G.addFlower(s, id, s.stock[id].star > 0 ? "star" : "normal");
      assert.ok(G.deliver(s, o.id).ok);
    }
    G.claimDaily(s, "orders");
    assert.ok(G.nextDay(s).ok);
  }
  assert.ok(s.coins > 1000);
  assert.ok(G.buyCharacter(s, "lale").ok);
  assert.ok(G.unlockFlower(s, "lavender").ok);
  assert.ok(G.upgrade(s, "plots").ok);
});
