import * as G from './game.js?v=3.1.0';
import * as V from './village.js?v=3.1.0';
import { spriteMarkup } from './sprites.js?v=3.1.0';
const flower = id => spriteMarkup('flower', id, null);
const button = (action, id, text, disabled = false, cls = 'secondary') => `<button class="${cls}" data-action="${action}" data-id="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`;
export function recipeMarkup(o) {
  if (o.kind === 'exact') return `<div class="recipe">${Object.entries(o.items).map(([id,n]) => `<span>${flower(id)} ×${n}</span>`).join('')}</div>`;
  return `<p>${o.kind === 'color' ? `${o.size} adet ${o.color} çiçek` : `${o.size} farklı türden birer çiçek`}</p>`;
}
export function menuMarkup(s, context, seed, ready, busy) {
  let title, html = '', caption = '';
  if (context === 'pond') {
    title = 'Gölet';
    html = `<p class="water-level">Suluk <strong>${s.water}/${G.capacity(s)}</strong></p><div class="bubble-actions">${button('refill','', 'Suluğu doldur', s.water === G.capacity(s), 'primary')}${button('water-all','', 'Tarhları sırayla sula', !s.water || !s.beds.some(b => G.status(b) === 'thirsty'))}${button('harvest-all','', 'Hasat turuna çık', !s.beds.some(b => G.status(b) === 'ready'))}</div>`;
  } else if (typeof context === 'string' && context.startsWith('customer:')) {
    const id = Number(context.split(':')[1]), c = V.customer(s,id), o = s.orders.find(o => o.id === id);
    if (!c || !o) return null;
    title = G.C(c.fairy).name;
    if (c.phase === 'waiting') {
      html = `<div class="customer-greeting">${spriteMarkup('fairy', c.fairy, null)}<p>Merhaba! Bugün bir buket almak istiyorum.</p></div><div class="bubble-actions">${button('greet',id,'Siparişi al',false,'primary')}</div>`;
    } else if (c.phase === 'accepted') {
      caption = 'Bir buket, biraz mutluluk.';
      html = `${recipeMarkup(o)}${o.premium ? '<p>★ En az bir kaliteli çiçek.</p>' : ''}<div class="bubble-actions">${button('prepare',id,'Buketi hazırla')}${button('serve',id,'Buketi teslim et',!G.matches(s,id),'primary')}</div><p class="tip-caption">Hızlı servis: <span data-tip="${id}">${V.tip(s,id)}</span> yaprak bahşiş</p>`;
    } else html = '<p>Birazdan burada.</p>';
  } else {
    const index = Number(context), b = s.beds[index], status = G.status(b), now = Date.now();
    title = `Tarh ${index + 1}`;
    if (index >= s.plotCount) {
      const cost = G.UPGRADES.find(u => u.id === 'plots').costs[s.upgrades.plots];
      html = `<p>Sıradaki tarh: ${s.plotCount + 1}</p><div class="bubble-actions">${button('buy-plot','',`${cost} yaprak · Yeni tarh aç`,s.coins < cost,'primary')}</div>`;
    } else if (status === 'empty') {
      html = `<div class="plot-seeds">${G.owned(s).map(f => `<button class="seed" data-action="seed" data-id="${f.id}" aria-pressed="${seed === f.id}">${flower(f.id)}<span>${f.name}<small>${s.seeds[f.id]} tohum</small></span></button>`).join('')}</div><div class="bubble-actions">${button('plant',index,`${G.F(seed).name} ek`,!s.seeds[seed],'primary')}${button('go','market','Tohum al')}</div>`;
    } else {
      const labels = {thirsty:'Su bekliyor',growing:'Büyüyor',ready:'Hasada hazır'};
      html = `<div class="plot-preview">${flower(b.id)}<div><h3>${G.F(b.id).name}</h3><p>${labels[status]}${b.quality ? ' · ★' : ''}</p></div></div>`;
      if (status === 'thirsty') html += `<div class="bubble-actions">${button('water',index,`Sula · ${s.water} su`,!s.water,'primary')}${button('pond','','Gölete git')}</div>`;
      if (status === 'ready') html += `<div class="bubble-actions">${button('harvest',index,'Hasat et',false,'primary')}</div>`;
      if (status === 'growing') {
        const careReady = !b.cared && now >= b.startedAt + (b.readyAt - b.startedAt) * .35;
        html += `<div class="growth-status"><progress data-grow="${index}" max="1" value="${(now-b.startedAt)/(b.readyAt-b.startedAt)}"></progress><span data-remaining="${index}" role="timer">${Math.max(0,Math.ceil((b.readyAt-now)/1000))} sn</span></div><div class="bubble-actions">${button('care',index,b.cared ? '★ Bakım tamam' : 'Bakım yap',!careReady,'primary')}${button('fertilizer',index,`Gübre · ${s.items.fertilizer}`,b.fed || !s.items.fertilizer)}${button('potion',index,`İksir · ${s.items.potion}`,!s.items.potion)}</div>`;
      }
    }
  }
  return `<h2 id="garden-title">${title}</h2>${caption ? `<p class="bubble-caption">${caption}</p>` : ''}${!ready || busy ? `<p class="approach-status">${busy || 'Yanına gidiliyor…'}</p>` : ''}<fieldset ${!ready || busy ? 'disabled' : ''}>${html}</fieldset>`;
}
