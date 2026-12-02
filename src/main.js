import { itemArt } from "./icons.js?v=3.1.0";
import * as G from "./game.js?v=3.1.0";
import { drawScene } from "./art.js?v=3.1.0";
import * as N from './navigation.js?v=3.1.0';
import * as V from './village.js?v=3.1.0';
import { menuMarkup, recipeMarkup } from "./garden-ui.js?v=3.1.0";
const { BED_POSITIONS } = N;
import { spriteMarkup, preloadSprites } from "./sprites.js?v=3.1.0";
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
let player = N.walker(state.village.player), npcWalkers = new Map(), tasks = [], action = null, effects = [];
const keys = new Set();
let menuReady = null;
const worldState = () => ({ player, npcWalkers, effects, action, selected: gardenMenu, parcel:tasks[0]?.kind==='parcel' });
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
function modal(html) {
  cancelWalk();
  closeBubble();
  const restoreFocus = $("dialog-content").contains(document.activeElement);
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
  closeBubble();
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
  close();
  cancelWalk();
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
  if (gardenMenu !== null) renderGardenMenu(gardenMenu);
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

  const visiting = state.orders.filter(o => V.customer(state,o.id));
  selected = V.selectedOrder(state, selected);
  $('shop-state').textContent = state.village.open ? 'Dükkân açık' : 'Dükkân kapalı';
  $('shop-state').setAttribute('aria-pressed', String(state.village.open));
  $('service-streak').textContent = state.village.streak ? `✦ ${state.village.streak} hızlı servis · Toplam ${state.village.tips} bahşiş` : 'Her 3 hızlı serviste +1 nektar';
  $('order-list').innerHTML = visiting.map(o => {
    const c = V.customer(state,o.id);
    return `<button class="order-tab" data-action="order" data-id="${o.id}" aria-pressed="${o.id === selected}" ${c.phase === 'arriving' ? 'disabled' : ''}>${avatar(o.visitor)}<span>${G.C(o.visitor).name}<small>${c.phase === 'arriving' ? 'Yolda' : c.phase === 'waiting' ? 'Karşıla' : 'Sipariş alındı'}</small></span></button>`;
  }).join('') || '<p class="empty-queue">'+(state.village.open ? 'Patikadan ilk müşterin geliyor.' : 'Yeni müşteri gelmesi için dükkânı aç.')+'</p>';
  const o = state.orders.find(o => o.id === selected), visitor = V.customer(state,selected), accepted = visitor?.phase === 'accepted';
  $('order-detail').innerHTML = accepted
    ? `<h3>${o.kind === 'exact' ? 'Özel buket' : o.kind === 'color' ? 'Renk buketi' : 'Bahçe seçkisi'}</h3>${recipeMarkup(o)}<div class="price">${o.premium ? '★ En az 1 kaliteli çiçek · ' : ''}${G.matches(state,selected) ? G.reward(state,o)+' yaprak' : 'Çiçek değeri + sipariş primi'}</div><p class="tip-caption">Hızlı servis: <span data-tip="${selected}">${V.tip(state,selected)}</span> yaprak bahşiş</p>`
    : visitor?.phase === 'waiting' ? `<p>${G.C(o.visitor).name} seni bekliyor.</p>${button('order',selected,'Müşteriyi karşıla',false,'primary')}` : '<p class="muted">Müşterine tıkla, yanına gidip siparişini al.</p>';
  $('bouquet').innerHTML = Array.from({length:Math.max(o.size,state.bouquet.length)},(_,i) => {
    const b = state.bouquet[i]; return `<span class="slot">${b ? art(b.id)+(b.quality === 'star' ? '<b>★</b>' : '') : '+'}</span>`;
  }).join('');
  $('clear-bouquet').disabled = !state.bouquet.length;
  $('prepare-bouquet').disabled = !accepted;
  $('deliver').disabled = !accepted || !G.matches(state,selected) || !!action;
  $('deliver').textContent = 'Müşteriye götür';
  renderCustomerHotspots();

  const chapter = G.CHAPTERS[state.chapter];
  $("chapter-card").innerHTML = chapter
    ? `<h3>${chapter.name}</h3><progress max="${chapter.target}" value="${G.goalValue(state, chapter.kind)}"></progress><div class="row"><p>${Math.min(chapter.target, G.goalValue(state, chapter.kind))}/${chapter.target} · ${chapter.reward} yaprak + iksir</p>${button("chapter", "", G.goalValue(state, chapter.kind) >= chapter.target ? "Ödülü al" : "Devam ediyor", G.goalValue(state, chapter.kind) < chapter.target)}</div>`
    : "<h3>Vadinin çiçekçisi ✿</h3><p>Tüm bölümler tamamlandı. Koleksiyonun büyümeye devam ediyor.</p>";
  drawScene(ctx, state, Date.now(), reduced, worldState());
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

function pointFor(context) {
  if (context === 'board') return N.NOTICE_BOARD;
  if (context === 'pond') return N.POND.shore;
  if (typeof context === 'number') return N.bedPoint(context);
  if (context === 'forest') return {x:40,y:333};
  if (context === 'hive') return {x:555,y:213};
  if (typeof context === 'string' && context.startsWith('customer:')) {
    const c = V.customer(state,Number(context.split(':')[1]));
    return c ? {x:c.x+31,y:Math.min(345,c.y+5)} : null;
  }
  return null;
}
function walkTo(point) { return N.moveTo(player,point,state.village.visitors); }
function near(context) {
  if (String(context).startsWith('customer:')) return V.nearCustomer(state,V.customer(state,Number(context.split(':')[1])));
  const p = pointFor(context);
  return !!p && N.distance(player.position,p) < (context === 'pond' ? 23 : 11);
}
function closeBubble() {
  const focused = $('garden-popover').contains(document.activeElement);
  gardenMenu = null; menuReady = null; $('garden-popover').hidden = true;
  if (focused) canvas.focus({preventScroll:true});
}
function cancelWalk() {
  keys.clear(); N.stop(player); tasks = []; action = null;
  $('movement-status').textContent = 'Bahçen seni bekliyor.';
}
function resetWorld() {
  player = N.walker(state.village.player); npcWalkers = new Map(); tasks=[];action=null;effects=[];keys.clear();
}
function inspect(context) {
  cancelWalk();
  if ($('dialog').open) $('dialog').close();
  if (!near(context)) {
    const p = pointFor(context);
    if (!p || !walkTo(p)) { toast('Buraya giden bir yol yok.'); return; }
  }
  gardenMenu = context; menuReady = null;
  $('movement-status').textContent=near(context)?'İşlem seçebilirsin.':'Yanına gidiliyor…';
  renderGardenMenu(context);
  $('garden-popover').querySelector('.bubble-close').focus({preventScroll:true});
}
function positionBubble() {
  if (gardenMenu === null) return;
  const stage = $('world-stage'), box = $('garden-popover'), r = stage.getBoundingClientRect();
  let x,y;
  if (typeof gardenMenu === 'number') { const b=BED_POSITIONS[gardenMenu];x=b.x+b.w/2;y=b.y; }
  else if (gardenMenu === 'pond') { x=107;y=248; }
  else { const c=V.customer(state,Number(String(gardenMenu).split(':')[1])); if(!c)return;x=c.x;y=c.y-49; }
  const ax=x*r.width/640, ay=y*r.height/360;
  const left=Math.max(6,Math.min(r.width-box.offsetWidth-6,ax-box.offsetWidth/2));
  let top=ay-box.offsetHeight-16;
  top=Math.max(8-r.top,Math.min(innerHeight-r.top-box.offsetHeight-8,top));
  box.style.left=`${left}px`;box.style.top=`${top}px`;
  box.style.setProperty('--tail-x',`${Math.max(20,Math.min(box.offsetWidth-20,ax-left))}px`);
}
function renderGardenMenu(context) {
  if (!state.unlocked.includes(seed)) seed=state.unlocked[0];
  const ready=near(context), label=action?.label || (tasks.length ? 'Hazırlanıyor…' : '');
  const html=menuMarkup(state,context,seed,ready,label);
  if (!html) { closeBubble();return; }
  const box=$('garden-popover'), active=document.activeElement;
  const oldAction=box.contains(active) ? active.dataset.action : null, oldId=active.dataset.id;
  gardenMenu=context;menuReady=`${ready}:${label}`;
  $('garden-content').innerHTML=html;box.hidden=false;
  if (oldAction) {
    const focus=Array.from(box.querySelectorAll('button')).find(b=>b.dataset.action===oldAction && b.dataset.id===oldId && !b.matches(':disabled'));
    (focus || box.querySelector('.bubble-close')).focus({preventScroll:true});
  }
  positionBubble();
}
function queueTask(context, run, label, kind='sparkle') {
  cancelWalk();
  tasks=[{context,run,label,kind}];
  startTask();
}
function startTask() {
  const job=tasks[0];if(!job)return;
  const p=pointFor(job.context);
  if (!p || (!near(job.context) && !walkTo(p))) {cancelWalk();toast('Buraya ulaşamıyorum.');return;}
  $('movement-status').textContent=near(job.context) ? job.label : 'Yanına gidiliyor…';
  if (gardenMenu!==null) renderGardenMenu(gardenMenu);
}
function plotAction(index, fn, label, kind='sparkle', ...args) {
  queueTask(index,()=>execute(fn,index,...args),label,kind);
}
function gardenTour(type) {
  cancelWalk();closeBubble();
  const wanted=type==='water'?'thirsty':'ready';
  tasks=state.beds.flatMap((b,i)=>G.status(b)===wanted ? [{context:i,run:()=>execute(type==='water'?G.water:G.harvest,i),label:type==='water'?'Sulanıyor…':'Toplanıyor…',kind:type==='water'?'water':'harvest'}]:[]);
  if (!tasks.length) {toast('İşlem bekleyen tarh yok.');return;}
  if (type==='water') tasks=tasks.slice(0,state.water);
  if (!tasks.length) {inspect('pond');toast('Önce suluğu doldur.');return;}
  startTask();
}
function renderCustomerHotspots() {
  $('customer-hotspots').innerHTML=state.village.visitors.filter(c=>['waiting','accepted'].includes(c.phase)).map(c=>`<button class="customer-hotspot" data-action="order" data-id="${c.orderId}" aria-label="${G.C(c.fairy).name}: ${c.phase==='waiting'?'sipariş al':'siparişi göster'}" aria-haspopup="dialog"></button>`).join('');
  positionCustomers();
}
function positionCustomers() {
  $('customer-hotspots').querySelectorAll('button').forEach(b=>{
    const c=V.customer(state,Number(b.dataset.id));if(!c)return;
    b.style.left=`${(c.x-20)/640*100}%`;b.style.top=`${(c.y-50)/360*100}%`;
  });
}
function updateWorld(dt) {
  let changed=V.tickVillage(state,dt,npcWalkers);
  const following=tasks[0]?.context ?? gardenMenu;
  if (!action && String(following).startsWith('customer:') && !near(following)) {
    const p=pointFor(following);
    if(p && (!player.target || N.distance(player.target,p)>8)) walkTo(p);
  }
  const direction={x:Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),y:Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))};
  const wasMoving=player.moving;
  if (!action) {
    const destination=player.target;
    N.stepWalker(player,dt,direction,82,state.village.visitors);
    if(destination && !player.moving && player.path.length) walkTo(destination);
  }
  if(wasMoving && !player.moving && !tasks.length) $('movement-status').textContent=gardenMenu!==null?'İşlem seçebilirsin.':'Buradasın.';
  if (tasks.length && !action && near(tasks[0].context)) {
    N.stop(player); const job=tasks[0];action={...job,left:job.kind==='water'?0.8:0.55};
    $('movement-status').textContent=job.label;changed=true;
  }
  if (action) {
    action.left-=dt;
    if(action.left<=0) {
      const job=tasks.shift(), p=pointFor(job.context)||player.position;action=null;
      if(near(job.context)) {
        const r=job.run();
        if(r?.ok)effects.push({x:p.x,y:p.y-12,kind:job.kind,life:1.4,total:1.4,label:job.kind==='water'?'Su':job.kind==='harvest'?'+ Çiçek':job.kind==='serve'?'Teşekkürler!':'✦'});
        else tasks=[];
      } else tasks=[];
      if(tasks.length)startTask();else $('movement-status').textContent='Tamamlandı.';
      changed=true;
    }
  }
  effects=effects.filter(e=>(e.life-=dt)>0);
  positionCustomers();
  if (changed) {save();render();}
  if (gardenMenu!==null) {
    const stamp=`${near(gardenMenu)}:${action?.label || (tasks.length?'Hazırlanıyor…':'')}`;
    if(stamp!==menuReady)renderGardenMenu(gardenMenu);
    positionBubble();
  }
}
function nearestInteraction() {
  const choices=[{context:'board',point:N.NOTICE_BOARD},{context:'pond',point:N.POND.shore},...BED_POSITIONS.map((b,i)=>({context:i,point:N.bedPoint(i)})),...state.village.visitors.filter(c=>c.phase==='waiting'||c.phase==='accepted').map(c=>({context:`customer:${c.orderId}`,point:c}))];
  const found=choices.sort((a,b)=>N.distance(player.position,a.point)-N.distance(player.position,b.point))[0];
  if(found && N.distance(player.position,found.point)<48) {
    if(found.context==='board') openBoard(); else inspect(found.context);
  } else toast('Bir tarha, gölete, panoya veya müşteriye yaklaş.');
}
function openBoard() {
  closeBubble();
  queueTask('board',()=>{go('journal');return {ok:true};},'Panoya bakılıyor…');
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
          return `<article class="shop-card">${art(f.id)}<h3>${f.name}</h3><p>${c ? `${c.name} ile de açılabilir.` : "Çiçek koleksiyonuna yeni bir tür."} 3 tohum dahil.</p><div class="details">${f.time} sn · tohum ${f.seed} ◈ · satış ${f.value} ◈<br>Seviye ${f.level} gerekli</div>${button("unlock", f.id, `${f.unlock} ◈ · Türü aç`, state.coins < f.unlock || G.level(state) < f.level, "primary")}</article>`;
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
    return `<article class="fairy-card">${avatar(c.id)}<div class="fairy-info"><h3>${c.name}${state.active === c.id ? "<span>✧</span>" : ""}</h3><p>${c.passive}</p>${has ? "" : `<p class="unlock-level">Seviye ${c.level} gerekli</p>`}<div class="signature">${art(c.flower, false)}${G.F(c.flower).name} +5 tohum</div><div class="skill-text"><b>${c.skill}</b><br>${c.detail}</div>${button(has ? "equip" : "buy-character", c.id, state.active === c.id ? "Seçili" : has ? "Periyi seç" : `${c.price} ◈ · Aç`, state.active === c.id || (!has && (state.coins < c.price || G.level(state) < c.level)), state.active === c.id ? "selected" : has ? "secondary" : "primary")}</div></article>`;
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
  $('commission-caption').textContent=state.board.claimed ? 'Bugünün paketi yola çıktı. Yeni siparişler yarın.' : 'Her gün birini seç. İstenen çiçekleri raftan paketle, panoya götür.';
  $('commission-board').innerHTML=G.commissions(state).map(o=>`<article class="commission-card ${state.board.claimed===o.id?'completed':''}"><span class="tag">${o.quality==='star'?'★ Kaliteli':'Normal çiçek'}</span><h3>${o.name}</h3><div class="commission-flowers">${Object.entries(o.items).map(([id,n])=>`<div>${art(id,false)}<span>${G.F(id).name}<small>${Math.min(n,state.stock[id][o.quality])}/${n}</small></span></div>`).join('')}</div><p>${o.reward} yaprak · ${o.nectar} nektar · 12 XP</p>${button('commission-deliver',o.id,state.board.claimed===o.id?'✓ Teslim edildi':state.board.claimed?'Yarın yenilenir':'Paketle ve götür',!G.commissionReady(state,o.id),'primary')}</article>`).join('');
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
function showDaySummary() {
  const d=G.daySummary(state), pending=G.dailyQuests(state).filter(q=>!q.claimed&&q.value>=q.target).length;
  modal(`<h2>Gün ${state.day} · Dükkân defteri</h2><div class="day-totals"><div><span>Gelen yaprak</span><strong>+${d.income}</strong></div><div><span>Harcanan</span><strong>−${d.expenses}</strong></div><div><span>Günün farkı</span><strong>${d.net>=0?'+':''}${d.net}</strong></div><div><span>Kasada</span><strong>${d.balance}</strong></div></div><p>${d.orders} buket · ${d.harvests} hasat · ${d.crafts} üretim</p><p>${d.tips} yaprak bahşiş · Özel paket: ${d.commission?'teslim edildi':'tamamlanmadı'}</p>${pending?`<p class="day-reminder">${pending} günlük görev ödülü seni bekliyor.</p>`:''}<div class="tomorrow-card"><strong>Yarın ${d.nextWeather.icon} ${d.nextWeather.name}</strong><p>${d.nextWeather.text}</p>${(state.day+1)%3===0?'<p>Tohumlar %15 indirimli.</p>':''}</div><p class="muted">Tarhlar ve çiçekler korunur. Günlük işler ve pano yenilenir.</p><div class="dialog-actions">${button('next-day','','Ertesi güne geç',state.served<4,'primary')}${button('close','','Bahçede kal',false,'secondary')}</div>${state.served<4?`<p class="muted">Yeni gün için ${4-state.served} buket daha teslim et.</p>`:''}`);
}
function help() {
  modal(
    `<h2>Nasıl oynanır?</h2><div class="help-section"><h3>Bahçe</h3><p>WASD / yön tuşlarıyla veya zemine sol tıklayarak yürü. Bir tarha tıklayınca peri yanına gider ve baloncuk açılır. E ile yakınındaki nesneyi kullan, Esc ile yürüyüşü veya işlemi iptal et. Suluğu soldaki göletin kıyısında doldur. Toplu işlemlerde tarhlar sırayla ziyaret edilir. Büyümenin üçte biri geçince bakım yaparsan ★ kaliteli çiçek yetişir. Solma ve kaybetme yok.</p><h3>Buketler & para</h3><p>Patikadan gelen müşterine tıkla ve siparişini al. Raftan çiçekleri seç veya tarife göre buketi hazırla, sonra müşterine götür. İlk 90 saniyede teslimat 5–8 yaprak bahşiş verir; 180 saniyeye kadar 2 yaprak. Geç kalınca müşteri gitmez; normal ödeme korunur. Her 3 hızlı serviste 1 nektar kazanırsın. Dükkân kapalıyken yeni müşteri gelmez. Diğer ekranlarda ve pencerelerde müşteri saati durur. Renk siparişinde aynı renkteki türler; seçkide farklı türler gerekir. ★ sipariş için en az bir kaliteli çiçek kullan. Yanlış buketi çözmek çiçeklerini geri verir.</p><h3>Pazar & periler</h3><p>Tohumlar tüketilir. Yeni tür ve periler yaprak ve dükkân seviyesi gerektirir; her 160 deneyimde bir seviye kazanırsın. Tür açmak 3 tohum, peri açmak imza çiçeğini ve 5 tohumu verir. Bir periyi seçince pasif özelliği etkinleşir. Günlük yetenek tüm periler için ortaktır: değiştirerek aynı gün tekrar kullanılamaz.</p><h3>Özel siparişler</h3><p>Dükkânın yanındaki panoda her gün üç teklif var; günde birini tamamlayabilirsin. Normal ve kaliteli çiçek şartlarına dikkat et. Paketi hazırlayınca peri panoya götürür. Defterdeki Gün özeti, kazançlarını ve yarının havasını gösterir.</p><h3>Yeni gün</h3><p>4 teslimattan sonra günü bitirebilirsin. Günlük işleri ve balı toplamayı unutma. Hava sırayla güneş, yağmur, rüzgâr, ay ışığı ve şenlik olur. Etkisini görmek için havaya dokun. Her üçüncü gün tohumlar %15 indirimli. Ekili tarhlar korunur.</p><h3>Kaynaklar</h3><p>Hasat nektar verir. Normal çiçekleri atölyede gübre, iksir, çay ve parfüme çevir. Orman gezisi 45 saniyede bir kaynak getirir; parasız kaldığında da çalışır. Karakter ve suluk hızları sulama anında hesaplanır.</p><h3>Kayıt</h3><p>Bu tarayıcıda otomatik saklanır. Ayarlardan yedek indirip geri yükleyebilirsin. Tab ve Enter ile tüm oyun kontrolleri kullanılabilir.</p></div>`,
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

  order: (id) => { selected=Number(id);inspect(`customer:${id}`);render(); },
  inspect: (id) => inspect(Number(id)),
  'close-bubble': () => {cancelWalk();closeBubble();},
  pond: () => inspect('pond'),
  board: openBoard,
  'day-summary': showDaySummary,
  'commission-deliver': id => {
    go('garden');
    queueTask('board',()=>execute(G.deliverCommission,id),'Paket teslim ediliyor…','parcel');
  },
  'garden-tools': () => inspect('pond'),
  refill: () => queueTask('pond',()=>execute(G.refill),'Su dolduruluyor…','water'),
  'water-all': () => gardenTour('water'),
  'harvest-all': () => gardenTour('harvest'),
  'buy-plot': () => queueTask(gardenMenu,()=>{const r=execute(G.upgrade,'plots');if(r.ok)inspect(state.plotCount-1);return r;},'Tarh hazırlanıyor…'),
  plant: id => plotAction(Number(id),G.plant,'Tohum ekiliyor…','sparkle',seed),
  water: id => plotAction(Number(id),G.water,'Sulanıyor…','water'),
  harvest: id => plotAction(Number(id),G.harvest,'Çiçekler toplanıyor…','harvest'),
  care: id => plotAction(Number(id),G.care,'Bakım yapılıyor…'),
  fertilizer: id => plotAction(Number(id),G.useItem,'Gübreleniyor…','sparkle','fertilizer'),
  potion: id => plotAction(Number(id),G.useItem,'Çiçek açıyor…','sparkle','potion'),
  greet: id => queueTask(`customer:${id}`,()=>execute(V.greet,Number(id)),'Merhaba…','serve'),
  prepare: id => execute(G.prepareBouquet,Number(id)),
  serve: id => queueTask(`customer:${id}`,()=>execute(G.serveCustomer,Number(id)),'Buket teslim ediliyor…','serve'),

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
    resetWorld();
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
      resetWorld();
      close();
      go("garden");
    }
  },
  "import-confirm": () => {
    if (pendingImport) {
      state = pendingImport;
      resetWorld();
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
$('deliver').onclick = () => handlers.serve(selected);
$('prepare-bouquet').onclick = () => execute(G.prepareBouquet,selected);
$('shop-state').onclick = () => {state.village.open=!state.village.open;save();render();toast(state.village.open?'Dükkân açıldı.':'Yeni müşteri alımı durdu. Bekleyenleri ağırlayabilirsin.');};
$("star-stock").onchange = (e) => {
  starStock = e.target.checked;
  renderInventory();
};
$("craft-flower").onchange = (e) => {
  craftFlower = e.target.value;
  renderWorkshop();
};
$("forage").onclick = () => queueTask("forest",()=>execute(G.forage),"Ormanda toplanıyor…","harvest");
$("honey").onclick = () => queueTask("hive",()=>execute(G.collectHoney),"Bal toplanıyor…","harvest");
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
$("end-day").onclick = showDaySummary;
$("weather-label").onclick = () =>
  modal(
    `<h2>${G.weather(state).icon} ${G.weather(state).name}</h2><p>${G.weather(state).text}</p>${state.day % 3 === 0 ? "<p>Bugün tohumlar %15 indirimli.</p>" : ""}`,
  );
$("help").onclick = help;
$("settings").onclick = settings;
$("close-dialog").onclick = close;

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

const movementKeys=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable="true"]'))return;
  const key=e.key.toLowerCase();
  if(view!=='garden'||$('dialog').open)return;
  if(movementKeys.has(key)) {
    e.preventDefault(); if(!keys.has(key)){tasks=[];action=null;N.stop(player);closeBubble();}keys.add(key);
    $('movement-status').textContent='Bahçede geziniyor…';
  } else if(key==='e'&&!e.repeat){e.preventDefault();nearestInteraction();}
  else if(key==='escape'){cancelWalk();closeBubble();}
});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();save();});
document.addEventListener('visibilitychange',()=>{keys.clear();save();});
window.addEventListener('pagehide',save);
window.addEventListener('resize',positionBubble);
window.addEventListener('scroll',positionBubble,{passive:true});
canvas.addEventListener('click',e=>{
  if(e.button!==0)return;
  cancelWalk();closeBubble();canvas.focus({preventScroll:true});
  const r=canvas.getBoundingClientRect(), p={x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*360/r.height};
  if(walkTo(p))$('movement-status').textContent='Seçtiğin yere gidiliyor…';
});
document.addEventListener('pointerdown',e=>{
  if(gardenMenu!==null&&!e.target.closest('#garden-popover,.plot-hotspot,.customer-hotspot,.pond-hotspot,#garden-tools'))closeBubble();
});
let lastFrame=0;
function frame(t) {
  const dt=Math.min(.05,(t-lastFrame)/1000 || 0);lastFrame=t;
  if(view==='garden'&&!document.hidden&&!$('dialog').open)updateWorld(dt);
  if(view==='garden'&&!document.hidden)drawScene(ctx,state,Date.now(),reduced,worldState());
  requestAnimationFrame(frame);
}
setInterval(()=>{if(!document.hidden)save();},5000);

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
  document.querySelectorAll('[data-tip]').forEach(el=>el.textContent=V.tip(state,Number(el.dataset.tip)));
  if (reduced) drawScene(ctx,state,now,true,worldState());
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
