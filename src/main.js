import { itemArt } from "./icons.js";
import * as G from "./game.js";
import { drawScene, BED_POSITIONS } from "./art.js";
import { spriteMarkup, preloadSprites } from "./sprites.js";
const $ = (id) => document.getElementById(id),
  KEY = "petal-and-pixie-v2";
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let state = G.fresh(),
  seed = "chamomile",
  view = "garden",
  market = "seeds",
  selected = 0,
  starStock = false,
  craftFlower = "chamomile",
  sound = false,
  audio = null,
  toastTimer = null,
  gardenMenu = null,
  gardenStamp = "";
let migrated = false,
  unreadable = false;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const parsed = G.parseSave(raw);
    if (parsed) state = parsed;
    else unreadable = true;
  } else {
    const old = localStorage.getItem("petal-and-pixie-v1");
    if (old) {
      const parsed = G.parseSave(old);
      if (parsed) {
        state = parsed;
        migrated = true;
      }
    }
  }
} catch {
  unreadable = true;
}
selected = state.orders[0].id;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = $("world"),
  ctx = canvas.getContext("2d");
preloadSprites();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    $("storage-warning").hidden = true;
  } catch {
    $("storage-warning").hidden = false;
  }
}
function toast(message) {
  if (!message) return;
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4200);
}
function chime() {
  if (!sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    [523, 659, 784].forEach((f, i) => {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        t = audio.currentTime + i * 0.07;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  } catch {
    sound = false;
  }
}
const art = (id, label = true) =>
  spriteMarkup("flower", id, label ? G.F(id).name : null);
const avatar = (id, cls = "") => spriteMarkup("fairy", id, G.C(id).name, cls);
const button = (action, id, text, disabled = false, cls = "small") =>
  `<button class="${cls}" data-action="${action}" data-id="${id}" ${disabled ? "disabled" : ""}>${text}</button>`;
function modal(html, context = null) {
  const restoreFocus = $("dialog-content").contains(document.activeElement);
  gardenMenu = context;
  $("dialog").classList.toggle("garden-dialog", context !== null);
  $("dialog-content").innerHTML = html;
  const title = $("dialog-content").querySelector("h2");
  if (title) title.id = "dialog-title";
  $("dialog").setAttribute("aria-labelledby", "dialog-title");
  if (!$("dialog").open) $("dialog").showModal();
  else if (restoreFocus)
    (
      $("dialog-content").querySelector("button:not(:disabled)") ||
      $("close-dialog")
    ).focus({ preventScroll: true });
}
function close() {
  gardenMenu = null;
  $("dialog").close();
}
function execute(fn, ...args) {
  const r = fn(state, ...args);
  if (r.ok) {
    save();
    chime();
  }
  render();
  toast(r.message);
  return r;
}
function go(to) {
  if ($("dialog").open) close();
  view = to;
  document
    .querySelectorAll(".view")
    .forEach((el) => (el.hidden = el.id !== `${to}-view`));
  document.querySelectorAll("[data-view]").forEach((el) => {
    if (el.dataset.view === to) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  render();
  window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
}
function render() {
  const focused = document.activeElement,
    action = focused?.dataset.action,
    focusId = focused?.dataset.id;
  if (!state.orders.some((o) => o.id === selected))
    selected = state.orders[0].id;
  $("hud").innerHTML =
    `<span><small>GÜN</small><strong>${state.day}</strong></span><span><small>YAPRAK</small><strong class="coins">${state.coins}</strong></span><span><small>NEKTAR</small><strong>${state.nectar}</strong></span><span><small>SEVİYE</small><strong>${G.level(state)}</strong></span>`;
  const pending =
    G.dailyQuests(state).filter((q) => !q.claimed && q.value >= q.target)
      .length +
    G.ACHIEVEMENTS.filter(
      (a) =>
        !state.claimed.includes(a.id) && G.goalValue(state, a.stat) >= a.target,
    ).length;
  $("quest-count").textContent = pending ? `(${pending})` : "";
  if (view === "garden") renderGarden();
  if (view === "market") renderMarket();
  if (view === "fairies") renderFairies();
  if (view === "workshop") renderWorkshop();
  if (view === "journal") renderJournal();
  if (gardenMenu !== null && $("dialog").open) renderGardenMenu(gardenMenu);
  if (action)
    Array.from(
      ($("dialog").open ? $("dialog") : document).querySelectorAll(
        "[data-action]",
      ),
    )
      .find(
        (el) =>
          el.dataset.action === action &&
          el.dataset.id === focusId &&
          !el.disabled,
      )
      ?.focus({ preventScroll: true });
}
function renderGarden() {
  const w = G.weather(state);
  $("weather-label").textContent = `${w.icon} ${w.name}`;
  $("weather-label").title = w.text;
  $("weather-label").setAttribute(
    "aria-label",
    `${w.name}: hava etkisini göster`,
  );
  $("end-day").disabled = state.served < 4;
  $("end-day").title =
    state.served < 4
      ? `${4 - state.served} sipariş daha gerekli`
      : "Hazır olduğunda yeni güne geç";
  $("honey").hidden = !state.upgrades.hive;
  $("honey").disabled = state.daily.bee;
  $("pet").hidden = !state.pet;
  $("pet").disabled = state.daily.pet;
  $("visitor-event").disabled = state.eventDone === state.day;
  $("garden-tools").textContent = `♧ ${state.water}/${G.capacity(state)}`;
  renderHotspots();
  renderInventory();
  const c = G.active(state);
  $("player-card").innerHTML =
    `${avatar(c.id, "avatar")}<div><h2>${c.name}</h2><p>${c.passive}</p><button data-action="power" class="small" ${state.skillDay === state.day ? "disabled" : ""} title="${c.detail}">${c.skill}${state.skillDay === state.day ? " · kullanıldı" : ""}</button><br><button data-action="go" data-id="fairies" class="small" style="margin-top:7px">Periyi değiştir</button></div>`;
  $("day-progress").textContent = `${state.served}/4`;
  $("order-list").innerHTML = state.orders
    .map(
      (o) =>
        `<button class="order-tab" data-action="order" data-id="${o.id}" aria-pressed="${o.id === selected}">${avatar(o.visitor)}${G.C(o.visitor).name}${o.premium ? "<b>★</b>" : ""}</button>`,
    )
    .join("");
  const o = state.orders.find((o) => o.id === selected);
  let recipe =
    o.kind === "exact"
      ? `<div class="recipe">${Object.entries(o.items)
          .map(([id, n]) => `<span>${art(id)} ×${n}</span>`)
          .join("")}</div>`
      : `<p class="order-rule">${o.kind === "color" ? `${o.size} adet ${o.color} çiçek` : `${o.size} farklı türden birer çiçek`}</p>`;
  $("order-detail").innerHTML =
    `<h3>${o.kind === "exact" ? "Özel buket" : o.kind === "color" ? "Renk buketi" : "Bahçe seçkisi"}</h3>${recipe}<div class="price">${o.premium ? "★ En az 1 kaliteli çiçek · " : ""}${G.matches(state, selected) ? `${G.reward(state, o)} yaprak` : "Çiçek değeri + sipariş primi"}</div>`;
  $("bouquet").innerHTML = Array.from(
    { length: Math.max(o.size, state.bouquet.length) },
    (_, i) => {
      const b = state.bouquet[i];
      return `<span class="slot">${b ? art(b.id) + (b.quality === "star" ? "<b>★</b>" : "") : "+"}</span>`;
    },
  ).join("");
  $("clear-bouquet").disabled = !state.bouquet.length;
  $("deliver").disabled = !G.matches(state, selected);
  const chapter = G.CHAPTERS[state.chapter];
  $("chapter-card").innerHTML = chapter
    ? `<h3>${chapter.name}</h3><progress max="${chapter.target}" value="${G.goalValue(state, chapter.kind)}"></progress><div class="row"><p>${Math.min(chapter.target, G.goalValue(state, chapter.kind))}/${chapter.target} · ${chapter.reward} yaprak + iksir</p>${button("chapter", "", G.goalValue(state, chapter.kind) >= chapter.target ? "Ödülü al" : "Devam ediyor", G.goalValue(state, chapter.kind) < chapter.target)}</div>`
    : "<h3>Vadinin çiçekçisi ✿</h3><p>Tüm bölümler tamamlandı. Koleksiyonun büyümeye devam ediyor.</p>";
  drawScene(ctx, state, Date.now(), reduced);
}
function canCare(b, now = Date.now()) {
  return (
    b &&
    G.status(b, now) === "growing" &&
    !b.cared &&
    now >= b.startedAt + (b.readyAt - b.startedAt) * 0.35
  );
}
function gardenStatus(now = Date.now()) {
  return state.beds
    .map(
      (b, i) =>
        `${i < state.plotCount ? G.status(b, now) : "locked"}:${canCare(b, now)}`,
    )
    .join("|");
}
function plotLabel(i) {
  if (i >= state.plotCount) return `Tarh ${i + 1}: yeni tarh aç`;
  const b = state.beds[i],
    status = G.status(b);
  const labels = {
    empty: "tohum ek",
    thirsty: "su bekliyor",
    growing: "büyüyor",
    ready: "hasada hazır",
  };
  return `Tarh ${i + 1}: ${b ? G.F(b.id).name + ", " : ""}${labels[status]}`;
}
function renderHotspots() {
  $("plot-hotspots").innerHTML = BED_POSITIONS.map(
    (b, i) =>
      `<button class="plot-hotspot" data-action="inspect" data-id="${i}" aria-label="${plotLabel(i)}" aria-haspopup="dialog" title="${plotLabel(i)}" style="left:${(b.x / 640) * 100}%;top:${(b.y / 360) * 100}%;width:${(b.w / 640) * 100}%;height:${(b.h / 360) * 100}%"></button>`,
  ).join("");
  gardenStamp = gardenStatus();
}
function renderGardenMenu(index) {
  const water = `${state.water}/${G.capacity(state)}`;
  if (index === "tools") {
    modal(
      `<h2>Suluk & araçlar</h2><p>Suluk: ${water}</p><div class="dialog-actions">${button("refill", "", "Suyu doldur", state.water === G.capacity(state), "primary")}${button("water-all", "", "Hepsini sula", !state.water || !state.beds.some((b) => G.status(b) === "thirsty"), "secondary")}${button("harvest-all", "", "Hepsini topla", !state.beds.some((b) => G.status(b) === "ready"), "secondary")}${button("go", "market", "Tohum al", false, "secondary")}</div>`,
      "tools",
    );
    return;
  }
  if (!Number.isInteger(index) || index < 0 || index >= state.beds.length)
    return;
  const b = state.beds[index],
    now = Date.now(),
    status = G.status(b, now);
  let html = `<h2>Tarh ${index + 1}</h2>`;
  if (index >= state.plotCount) {
    const cost = G.UPGRADES.find((u) => u.id === "plots").costs[
      state.upgrades.plots
    ];
    html += `<div class="plot-preview">${itemArt("plots")}<div><h3>Bahçeni büyüt</h3><p>Sıradaki tarh: ${state.plotCount + 1} · ${state.plotCount}/8 açık</p></div></div><div class="dialog-actions">${button("buy-plot", "", `${cost} yaprak · Yeni tarh aç`, state.coins < cost, "primary")}</div>`;
  } else if (status === "empty") {
    if (!state.unlocked.includes(seed)) seed = state.unlocked[0];
    html += `<p class="plot-caption">Ne yetiştirelim?</p><div class="plot-seeds">${G.owned(
      state,
    )
      .map(
        (f) =>
          `<button class="seed" data-action="seed" data-id="${f.id}" aria-pressed="${seed === f.id}">${art(f.id, false)}<span>${f.name}<br><small>${state.seeds[f.id]} tohum</small></span></button>`,
      )
      .join(
        "",
      )}</div><div class="dialog-actions">${button("plant", index, `${G.F(seed).name} ek`, !state.seeds[seed], "primary")}${button("go", "market", "Tohum al", false, "secondary")}</div>`;
  } else {
    const labels = {
      thirsty: "Su bekliyor",
      growing: "Büyüyor",
      ready: "Hasada hazır",
    };
    html += `<div class="plot-preview">${art(b.id)}<div><h3>${G.F(b.id).name}</h3><p>${labels[status]}${b.quality ? " · ★ Kaliteli" : ""}</p></div></div>`;
    if (status === "thirsty") {
      html += `<p>Suluk: ${water}</p><div class="dialog-actions">${button("water", index, "Sula", !state.water, "primary")}${button("refill", "", "Suyu doldur", state.water === G.capacity(state), "secondary")}</div>`;
    } else if (status === "ready") {
      html += `<div class="dialog-actions">${button("harvest", index, "Hasat et", false, "primary")}</div>`;
    } else {
      html += `<div class="growth-status"><progress data-grow="${index}" max="1" value="${Math.max(0, (now - b.startedAt) / (b.readyAt - b.startedAt))}"></progress><span data-remaining="${index}" role="timer">${Math.ceil((b.readyAt - now) / 1000)} sn</span></div><div class="dialog-actions">${button("care", index, b.cared ? "★ Bakımı yapıldı" : "Bakım yap · ★ Kalite", !canCare(b, now), "primary")}${button("fertilizer", index, b.fed ? "Gübrelendi" : `Gübrele · ${state.items.fertilizer} kaldı`, b.fed || !state.items.fertilizer, "secondary")}${button("potion", index, `Hemen büyüt · ${state.items.potion} iksir`, !state.items.potion, "secondary")}</div>${!b.cared && !canCare(b, now) ? '<p class="muted">Filiz biraz büyüyünce bakım yapabilirsin.</p>' : ""}`;
    }
  }
  modal(html, index);
}
function waterAll() {
  let n = 0;
  state.beds.forEach((b, i) => {
    if (G.status(b) === "thirsty" && G.water(state, i).ok) n++;
  });
  save();
  render();
  toast(
    n ? `${n} tarh sulandı.` : "Suya ihtiyacı olan tarh yok veya suluk boş.",
  );
}
function harvestAll() {
  let n = 0;
  state.beds.forEach((b, i) => {
    if (G.status(b) === "ready" && G.harvest(state, i).ok) n++;
  });
  save();
  render();
  toast(n ? `${n} tarh toplandı.` : "Henüz hazır çiçek yok.");
}
function renderInventory() {
  const quality = starStock ? "star" : "normal",
    list = G.owned(state).filter((f) => state.stock[f.id][quality] > 0);
  $("inventory").innerHTML = list.length
    ? list
        .map(
          (f) =>
            `<button class="stock-card" data-action="add" data-id="${f.id}" ${state.bouquet.length >= 5 ? "disabled" : ""} aria-label="${f.name}${starStock ? " kaliteli" : ""} ekle">${art(f.id, false)}<b>${state.stock[f.id][quality]}${starStock ? "★" : ""}</b>${f.name}</button>`,
        )
        .join("")
    : `<div class="empty-inline">${starStock ? "Henüz kaliteli çiçek yok. Büyüyen tarha bakım yap." : "Raf boş. Tohum ek, sula ve çiçeklerini topla."}</div>`;
}
function renderMarket() {
  document
    .querySelectorAll("[data-market]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.market === market)),
    );
  let html = "";
  if (market === "seeds")
    html =
      G.owned(state)
        .map(
          (f) =>
            `<article class="shop-card">${art(f.id)}<h3>${f.name}</h3><div class="details">${state.seeds[f.id]} tohum · ${G.amount(state, f.id)} çiçek<br>${f.time} sn · satış ${f.value} yaprak</div><div class="shop-buttons">${[1, 5, 10].map((n) => button("buy-seeds", `${f.id}:${n}`, `${n} tohum · ${G.seedCost(state, f.id, n)} ◈`, state.coins < G.seedCost(state, f.id, n))).join("")}</div></article>`,
        )
        .join("") +
      `<article class="shop-card"><div class="big-icon">♧</div><h3>Komşu desteği</h3><p>Tohumun, çiçeğin ve paran bittiğinde 2 papatya tohumu.</p>${button("rescue", "", "Desteği al", false, "secondary")}</article>`;
  if (market === "species")
    html =
      G.FLOWERS.filter((f) => !state.unlocked.includes(f.id))
        .map((f) => {
          const c = G.CHARACTERS.find((c) => c.flower === f.id);
          return `<article class="shop-card">${art(f.id)}<h3>${f.name}</h3><p>${c ? `${c.name} ile de açılabilir.` : "Çiçek koleksiyonuna yeni bir tür."} 3 tohum dahil.</p><div class="details">${f.time} sn · tohum ${f.seed} ◈ · satış ${f.value} ◈</div>${button("unlock", f.id, `${f.unlock} ◈ · Türü aç`, state.coins < f.unlock, "primary")}</article>`;
        })
        .join("") || "<p>Tüm türler açık!</p>";
  if (market === "upgrades")
    html = G.UPGRADES.map((u) => {
      const lv = state.upgrades[u.id],
        cost = u.costs[lv];
      return `<article class="shop-card"><div class="big-icon">${itemArt(u.id)}</div><h3>${u.name}</h3><p>${u.text}</p><div class="details">Seviye ${lv}/${u.costs.length}</div>${button("upgrade", u.id, cost ? `${cost} ◈ · Geliştir` : "Tamamlandı", !cost || state.coins < cost, "primary")}</article>`;
    }).join("");
  if (market === "decor")
    html =
      G.DECORATIONS.map(
        (d) =>
          `<article class="shop-card"><div class="big-icon">${itemArt(d.id)}</div><h3>${d.name}</h3><p>${d.text}</p>${button("decor", d.id, state.decor.includes(d.id) ? "Yerleştirildi" : `${d.price} ◈ · Al`, state.decor.includes(d.id) || state.coins < d.price, "primary")}</article>`,
      ).join("") +
      `<article class="shop-card"><div class="big-icon">${itemArt("pet")}</div><h3>Fındık</h3><p>Bir çiçekle besle; günde 1 gübre ve 3 nektar getirsin.</p>${button("adopt", "", state.pet ? "Bahçende" : "120 ◈ · Sahiplen", state.pet || state.coins < 120, "primary")}</article>`;
  $("market-content").innerHTML = html;
}
function renderFairies() {
  $("fairy-count").textContent =
    `${state.characters.length}/${G.CHARACTERS.length} peri`;
  $("fairy-grid").innerHTML = G.CHARACTERS.map((c) => {
    const has = state.characters.includes(c.id);
    return `<article class="fairy-card">${avatar(c.id)}<div class="fairy-info"><h3>${c.name}${state.active === c.id ? "<span>✧</span>" : ""}</h3><p>${c.passive}</p><div class="signature">${art(c.flower, false)}${G.F(c.flower).name} +5 tohum</div><div class="skill-text"><b>${c.skill}</b><br>${c.detail}</div>${button(has ? "equip" : "buy-character", c.id, state.active === c.id ? "Seçili" : has ? "Periyi seç" : `${c.price} ◈ · Aç`, state.active === c.id || (!has && state.coins < c.price), state.active === c.id ? "selected" : has ? "secondary" : "primary")}</div></article>`;
  }).join("");
}
function renderWorkshop() {
  if (!state.unlocked.includes(craftFlower)) craftFlower = "chamomile";
  $("nectar-count").textContent = `${state.nectar} nektar`;
  $("craft-flower").innerHTML = G.owned(state)
    .map(
      (f) =>
        `<option value="${f.id}" ${f.id === craftFlower ? "selected" : ""}>${f.name} · ${state.stock[f.id].normal} adet</option>`,
    )
    .join("");
  $("craft-grid").innerHTML = G.CRAFTS.map(
    (r) =>
      `<article class="shop-card"><div class="big-icon">${itemArt(r.id)}</div><h3>${r.name}</h3><p>${r.text}</p><div class="details">${r.flower} normal çiçek + ${r.nectar} nektar</div><div class="shop-buttons">${button("craft", r.id, "Üret", state.stock[craftFlower].normal < r.flower || state.nectar < r.nectar, "primary")}${["fertilizer", "potion"].includes(r.id) ? button("buy-item", r.id, `${r.id === "fertilizer" ? 15 : 20} ◈ · Al`, state.coins < (r.id === "fertilizer" ? 15 : 20)) : ""}</div></article>`,
  ).join("");
  $("products").innerHTML = G.CRAFTS.map(
    (r) =>
      `<div class="list-row"><span class="label">${r.name} × ${state.items[r.id]}</span>${["tea", "perfume"].includes(r.id) ? button("sell-product", r.id, `${Math.round((r.id === "tea" ? 45 : 95) * (state.active === "amber" ? 1.2 : 1))} ◈ · Sat`, !state.items[r.id]) : "<small>Tarhta kullan</small>"}</div>`,
  ).join("");
  $("sell-flowers").innerHTML =
    G.owned(state)
      .filter((f) => G.amount(state, f.id) > 0)
      .map(
        (f) =>
          `<div class="list-row">${art(f.id, false)}<span class="label">${f.name}<small>${state.stock[f.id].normal} normal · ${state.stock[f.id].star} ★</small></span>${button("sell", f.id, `${Math.round(f.value * (state.active === "amber" ? 1.2 : 1))} ◈ · Sat`, !state.stock[f.id].normal)}${button("sell-star", f.id, `${Math.round(f.value * 1.5 * (state.active === "amber" ? 1.2 : 1))} ◈ · ★ Sat`, !state.stock[f.id].star)}</div>`,
      )
      .join("") || '<p class="muted">Raf boş.</p>';
}
function renderJournal() {
  $("collection-count").textContent =
    `${state.unlocked.length}/${G.FLOWERS.length} tür`;
  $("daily-quests").innerHTML = G.dailyQuests(state)
    .map(
      (q) =>
        `<div class="list-row"><span class="label">${q.name}<small>${Math.min(q.value, q.target)}/${q.target} · ${q.reward} yaprak</small><progress class="quest-progress" max="${q.target}" value="${q.value}"></progress></span>${button("daily", q.id, q.claimed ? "Alındı" : "Ödülü al", q.claimed || q.value < q.target)}</div>`,
    )
    .join("");
  $("achievements").innerHTML = G.ACHIEVEMENTS.map(
    (a) =>
      `<div class="list-row"><span class="label">${a.name}<small>${Math.min(G.goalValue(state, a.stat), a.target)}/${a.target} · ${a.reward} yaprak</small></span>${button("achievement", a.id, state.claimed.includes(a.id) ? "✓" : "Al", state.claimed.includes(a.id) || G.goalValue(state, a.stat) < a.target)}</div>`,
  ).join("");
  $("friendships").innerHTML = G.CHARACTERS.map(
    (c) =>
      `<div class="friend">${avatar(c.id)}<span class="label">${c.name}</span><span class="heart-bar">${"♥".repeat(Math.min(5, state.friendship[c.id]))}${"♡".repeat(Math.max(0, 5 - state.friendship[c.id]))}</span></div>`,
  ).join("");
  $("album").innerHTML = G.FLOWERS.map(
    (f) =>
      `<div class="album-entry ${state.unlocked.includes(f.id) ? "" : "locked"}">${art(f.id, false)}<span>${f.name}</span><span>${state.unlocked.includes(f.id) ? `${state.mastery[f.id]} hasat` : "Kilitli"}</span></div>`,
  ).join("");
  $("game-log").innerHTML =
    state.log.map((x) => `<li>${esc(x)}</li>`).join("") ||
    "<li>Henüz bir işlem yok.</li>";
}
function help() {
  modal(
    `<h2>Nasıl oynanır?</h2><div class="help-section"><h3>Bahçe</h3><p>Sahnedeki bir tarha dokun. Açılan menüden tohum seçip ek, ardından sula. Suluk düğmesinden su doldurabilir ve toplu işlem yapabilirsin. Büyümenin üçte biri geçince bakım yaparsan ★ kaliteli çiçek yetişir. Solma ve kaybetme yok.</p><h3>Buketler & para</h3><p>Bir sipariş seç, raftan istenen çiçekleri bukete ekle. Renk siparişinde aynı renkteki türler; seçkide farklı türler gerekir. ★ sipariş için en az bir kaliteli çiçek kullan. Yanlış buketi çözmek çiçeklerini geri verir.</p><h3>Pazar & periler</h3><p>Tohumlar tüketilir. Tür açmak 3 tohum, peri açmak o perinin çiçeğini ve 5 tohumu verir. Bir periyi seçince pasif özelliği etkinleşir. Günlük yetenek tüm periler için ortaktır: değiştirerek aynı gün tekrar kullanılamaz.</p><h3>Yeni gün</h3><p>4 teslimattan sonra günü bitirebilirsin. Günlük işleri ve balı toplamayı unutma. Hava sırayla güneş, yağmur, rüzgâr, ay ışığı ve şenlik olur. Etkisini görmek için havaya dokun. Her üçüncü gün tohumlar %15 indirimli. Ekili tarhlar korunur.</p><h3>Kaynaklar</h3><p>Hasat nektar verir. Normal çiçekleri atölyede gübre, iksir, çay ve parfüme çevir. Orman gezisi 45 saniyede bir kaynak getirir; parasız kaldığında da çalışır. Karakter ve suluk hızları sulama anında hesaplanır.</p><h3>Kayıt</h3><p>Bu tarayıcıda otomatik saklanır. Ayarlardan yedek indirip geri yükleyebilirsin. Tab ve Enter ile tüm oyun kontrolleri kullanılabilir.</p></div>`,
  );
}
function settings() {
  modal(
    `<h2>Kayıt & ayarlar</h2><p>Gün ${state.day} · ${state.coins} yaprak · ${state.total} teslimat</p><div class="dialog-actions">${button("export", "", "Yedek indir", false, "secondary")}<label class="file-label">Yedeği geri yükle<input id="import-file" type="file" accept="application/json,.json"></label>${button("reset-question", "", "Yeni oyun başlat", false, "danger")}</div>`,
  );
}
const handlers = {
  seed: (id) => {
    seed = id;
    render();
  },
  go: (id) => {
    if (id === "market") market = "seeds";
    go(id);
  },
  order: (id) => {
    selected = Number(id);
    renderGarden();
  },
  inspect: (id) => renderGardenMenu(Number(id)),
  "garden-tools": () => renderGardenMenu("tools"),
  refill: () => execute(G.refill),
  "water-all": waterAll,
  "harvest-all": harvestAll,
  "buy-plot": () => {
    const r = execute(G.upgrade, "plots");
    if (r.ok) renderGardenMenu(state.plotCount - 1);
  },
  plant: (id) => execute(G.plant, Number(id), seed),
  water: (id) => execute(G.water, Number(id)),
  harvest: (id) => execute(G.harvest, Number(id)),
  care: (id) => execute(G.care, Number(id)),
  fertilizer: (id) => execute(G.useItem, Number(id), "fertilizer"),
  potion: (id) => execute(G.useItem, Number(id), "potion"),
  info: (id) => {
    const b = state.beds[Number(id)];
    toast(
      b?.cared
        ? "Bakımı tamam; çiçeğin büyüyor."
        : "Büyümenin üçte birinden sonra bakım yaparak kaliteli yetiştir.",
    );
  },
  add: (id) => execute(G.addFlower, id, starStock ? "star" : "normal"),
  power: () => execute(G.power),
  "buy-seeds": (id) => {
    const [f, n] = id.split(":");
    execute(G.buySeeds, f, Number(n));
  },
  unlock: (id) => execute(G.unlockFlower, id),
  "buy-character": (id) => execute(G.buyCharacter, id),
  equip: (id) => execute(G.equip, id),
  upgrade: (id) => execute(G.upgrade, id),
  decor: (id) => execute(G.buyDecor, id),
  adopt: () => execute(G.adopt),
  rescue: () => execute(G.rescue),
  craft: (id) => execute(G.craft, id, craftFlower),
  "buy-item": (id) => execute(G.buyItem, id),
  "sell-product": (id) => execute(G.sellProduct, id),
  sell: (id) => execute(G.sell, id),
  "sell-star": (id) => execute(G.sell, id, "star"),
  daily: (id) => execute(G.claimDaily, id),
  achievement: (id) => execute(G.claimAchievement, id),
  chapter: () => execute(G.claimChapter),
  "event-choice": (id) => {
    const r = execute(G.eventChoice, id);
    if (r.ok) close();
  },
  feed: (id) => {
    const r = execute(G.feed, id);
    if (r.ok) close();
  },
  export: () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `petal-pixie-gun-${state.day}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  "reset-question": () =>
    modal(
      `<h2>Yeni oyun?</h2><p>Mevcut bahçen bu tarayıcıdan silinecek. İstersen önce yedeğini indir.</p><div class="dialog-actions">${button("export", "", "Yedek indir", false, "secondary")}${button("reset-confirm", "", "Yeni oyuna başla", false, "danger")}${button("close", "", "Vazgeç", false, "secondary")}</div>`,
    ),
  "reset-confirm": () => {
    state = G.fresh();
    seed = "chamomile";
    selected = state.orders[0].id;
    save();
    close();
    go("garden");
    toast("Odette ve papatyaların hazır.");
  },
  close: () => close(),
  "next-day": () => {
    const r = execute(G.nextDay);
    if (r.ok) {
      close();
      go("garden");
    }
  },
  "import-confirm": () => {
    if (pendingImport) {
      state = pendingImport;
      pendingImport = null;
      seed = state.unlocked[0];
      selected = state.orders[0].id;
      save();
      close();
      go("garden");
      toast("Yedek yüklendi.");
    }
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.view) return go(b.dataset.view);
  if (b.dataset.market) {
    market = b.dataset.market;
    renderMarket();
    return;
  }
  if (b.dataset.action && handlers[b.dataset.action])
    handlers[b.dataset.action](b.dataset.id);
});
$("clear-bouquet").onclick = () => execute(G.clearBouquet);
$("deliver").onclick = () => execute(G.deliver, selected);
$("star-stock").onchange = (e) => {
  starStock = e.target.checked;
  renderInventory();
};
$("craft-flower").onchange = (e) => {
  craftFlower = e.target.value;
  renderWorkshop();
};
$("forage").onclick = () => execute(G.forage);
$("honey").onclick = () => execute(G.collectHoney);
$("visitor-event").onclick = () => {
  const e = G.encounter(state);
  modal(
    `<h2>${e.title}</h2>${avatar(e.visitor, "event-portrait")}<p>${e.text}</p><div class="dialog-actions">${button("event-choice", "trade", `${e.cost} yaprak: ${e.trade}`, state.coins < e.cost, "secondary")}${button("event-choice", "help", e.help, false, "secondary")}</div>`,
  );
};
$("pet").onclick = () =>
  modal(
    `<h2>Fındık</h2><p>Bir çiçek karşılığında 1 gübre ve 3 nektar getirir.</p><div class="dialog-actions">${
      G.owned(state)
        .filter((f) => state.stock[f.id].normal > 0)
        .map((f) => button("feed", f.id, `${f.name} ver`, false, "secondary"))
        .join("") || "<p>Rafta normal çiçek yok.</p>"
    }</div>`,
  );
$("end-day").onclick = () =>
  modal(
    `<h2>Gün ${state.day} tamamlandı</h2><p>${state.served} buket · ${state.daily.harvests} hasat · ${state.daily.crafts} üretim</p><p>Yarın: ${G.WEATHER[state.day % 5].name}. Alınmamış günlük ödüller yenilenir; tarhlar ve çiçekler korunur.</p><div class="dialog-actions">${button("next-day", "", "Ertesi güne geç", false, "primary")}${button("close", "", "Biraz daha kal", false, "secondary")}</div>`,
  );
$("weather-label").onclick = () =>
  modal(
    `<h2>${G.weather(state).icon} ${G.weather(state).name}</h2><p>${G.weather(state).text}</p>${state.day % 3 === 0 ? "<p>Bugün tohumlar %15 indirimli.</p>" : ""}`,
  );
$("help").onclick = help;
$("settings").onclick = settings;
$("close-dialog").onclick = close;
$("dialog").addEventListener("close", () => {
  gardenMenu = null;
});
$("audio").onclick = () => {
  sound = !sound;
  $("audio").setAttribute("aria-pressed", String(sound));
  $("audio").setAttribute("aria-label", sound ? "Sesi kapat" : "Sesi aç");
  chime();
};
let pendingImport = null;
document.addEventListener("change", async (e) => {
  if (e.target.id !== "import-file") return;
  const file = e.target.files?.[0];
  if (!file || file.size > 200000) {
    toast("Yedek dosyası çok büyük.");
    return;
  }
  const parsed = G.parseSave(await file.text());
  if (!parsed) {
    toast("Bu dosya geçerli bir oyun yedeği değil.");
    return;
  }
  pendingImport = parsed;
  modal(
    `<h2>Yedeği yükle?</h2><p>Gün ${parsed.day} · ${parsed.coins} yaprak. Bu tarayıcıdaki ilerlemenin yerini alacak.</p><div class="dialog-actions">${button("export", "", "Önce mevcut yedeği indir", false, "secondary")}${button("import-confirm", "", "Bu yedeği yükle", false, "primary")}${button("close", "", "Vazgeç", false, "secondary")}</div>`,
  );
});
let lastFrame = 0;
function frame(t) {
  if (view === "garden" && !document.hidden && t - lastFrame > 90) {
    drawScene(ctx, state, Date.now(), reduced);
    lastFrame = t;
  }
  requestAnimationFrame(frame);
}
setInterval(() => {
  if (document.hidden || view !== "garden") return;
  const now = Date.now();
  if (gardenStatus(now) !== gardenStamp) render();
  document.querySelectorAll("[data-remaining]").forEach((el) => {
    const b = state.beds[Number(el.dataset.remaining)];
    if (b)
      el.textContent = `${Math.max(0, Math.ceil((b.readyAt - now) / 1000))} sn`;
  });
  document.querySelectorAll("[data-grow]").forEach((el) => {
    const b = state.beds[Number(el.dataset.grow)];
    if (b)
      el.value = Math.min(1, (now - b.startedAt) / (b.readyAt - b.startedAt));
  });
  const seconds = Math.max(0, Math.ceil((state.forageAt - now) / 1000));
  $("forage").textContent = seconds
    ? `♧ Orman · ${seconds} sn`
    : "♧ Ormana çık";
  $("forage").disabled = seconds > 0;
  if (reduced) drawScene(ctx, state, now, true);
}, 500);
render();
requestAnimationFrame(frame);
if (migrated) {
  save();
  toast("Eski bahçen yeni sürüme taşındı.");
}
if (unreadable) {
  $("storage-warning").hidden = false;
  toast("Kayıt okunamadı. Önceki veri otomatik silinmedi.");
}
