import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { NOTICE_BOARD, START } from '../src/navigation.js';

function supply(s,o) {
  for(const [id,n] of Object.entries(o.items)) s.stock[id][o.quality]=n;
  s.village.player={...NOTICE_BOARD};
}

test('daily commissions freeze unlocked species until the next day',()=>{
  const s=G.fresh(), first=G.commissions(s);
  assert.equal(first.length,3);
  for(const o of first) assert.deepEqual(Object.keys(o.items),['chamomile']);
  s.unlocked.push('rose','lavender');
  assert.deepEqual(G.commissions(s),first);
  s.served=4;G.nextDay(s);
  assert.deepEqual(s.board.pool,s.unlocked);
  const mixed=G.commissions(s).find(o=>o.id==='festival');
  assert.equal(Object.keys(mixed.items).length,3);
  assert.ok(Object.keys(mixed.items).every(id=>s.unlocked.includes(id)));
});

test('special packages require the board and exact quality without spending on failure',()=>{
  const s=G.fresh(), o=G.commissions(s).find(o=>o.id==='moon');
  s.stock.chamomile.normal=20;s.village.player={...NOTICE_BOARD};
  const before=JSON.stringify(s);
  assert.equal(G.commissionReady(s,o.id),false);
  assert.equal(G.deliverCommission(s,o.id).ok,false);assert.equal(JSON.stringify(s),before);
  supply(s,o);s.village.player={...START};
  assert.equal(G.deliverCommission(s,o.id).ok,false);assert.equal(s.board.claimed,null);
  s.village.player={...NOTICE_BOARD};assert.ok(G.deliverCommission(s,o.id).ok);
  assert.equal(s.stock.chamomile.star,0);assert.equal(s.stock.chamomile.normal,20);
});

test('one commission per day pays once and leaves reserved bouquet flowers untouched',()=>{
  const s=G.fresh(), o=G.commissions(s)[0];s.stock.chamomile.normal=9;
  for(let i=0;i<3;i++)G.addFlower(s,'chamomile');
  s.village.player={...NOTICE_BOARD};const coins=s.coins,nectar=s.nectar;
  assert.ok(G.deliverCommission(s,o.id).ok);
  assert.equal(s.coins-coins,o.reward);assert.equal(s.nectar-nectar,o.nectar);
  assert.equal(s.bouquet.length,3);assert.equal(s.stock.chamomile.normal,0);
  assert.equal(s.xp,12);assert.equal(s.daily.income,o.reward);
  const after=JSON.stringify(s);
  for(const id of ['teahouse','moon','festival','missing']) assert.equal(G.deliverCommission(s,id).ok,false);
  assert.equal(JSON.stringify(s),after);assert.ok(G.parseSave(after));
});

test('daily finances track income and spending once and reset after the report',()=>{
  const s=G.fresh(), opening=s.coins;
  assert.ok(G.buySeeds(s,'chamomile',5).ok);
  assert.equal(G.buySeeds(s,'chamomile',5).ok,false);
  s.stock.chamomile.normal=2;G.sell(s,'chamomile');
  let d=G.daySummary(s);
  assert.equal(d.income,7);assert.equal(d.expenses,25);assert.equal(d.net,-18);
  assert.equal(d.balance,opening+d.net);assert.equal(d.nextWeather.id,'rain');
  s.served=4;s.board.claimed='teahouse';G.nextDay(s);
  d=G.daySummary(s);assert.equal(d.income,0);assert.equal(d.expenses,0);assert.equal(d.tips,0);
  assert.equal(d.balance,17);assert.equal(s.board.claimed,null);
});

test('older saves gain the board and accounting without losing progress',()=>{
  const s=G.fresh();s.day=9;s.coins=145;s.unlocked.push('rose');
  delete s.board;for(const k of ['income','expenses','tips'])delete s.daily[k];
  const restored=G.parseSave(JSON.stringify(s));
  assert.ok(restored);assert.equal(restored.coins,145);assert.equal(restored.day,9);
  assert.deepEqual(restored.board.pool,s.unlocked);assert.equal(restored.daily.income,0);
  assert.deepEqual(G.parseSave(JSON.stringify(restored)),restored);
});

test('invalid board and accounting values cannot enter a saved game',()=>{
  for(const change of [s=>s.board=null,s=>s.board.pool=[],s=>s.board.pool=['rose'],s=>s.board.pool=['chamomile','chamomile'],s=>s.board.claimed='unknown',s=>s.daily.income=-1,s=>s.daily.expenses='10',s=>s.daily.tips=100]) {
    const s=G.fresh();change(s);assert.equal(G.parseSave(JSON.stringify(s)),null);
  }
});
