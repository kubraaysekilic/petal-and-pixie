import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../src/navigation.js';
import * as V from '../src/village.js';
import * as G from '../src/game.js';

const tick = (s,seconds,walkers=new Map()) => {
  for(let t=0;t<seconds;t+=.05) V.tickVillage(s,.05,walkers);
  return walkers;
};
function walk(from,to) {
  const w=N.walker({...from});assert.ok(N.moveTo(w,to));
  for(let i=0;i<2000&&w.path.length;i++) {
    N.stepWalker(w,.05);assert.ok(N.walkable(w.position),'Every movement step must stay on walkable ground');
  }
  assert.equal(w.path.length,0,'Movement must finish without getting stuck');
  assert.ok(N.distance(w.position,to)<1,JSON.stringify({actual:w.position,to}));
}
test('every bed, pond bank and customer position is reachable around obstacles',()=>{
  const targets=[N.POND.shore,N.NOTICE_BOARD,...N.BED_POSITIONS.map((b,i)=>N.bedPoint(i)),...N.QUEUE,N.ENTRANCE,{x:40,y:333},{x:555,y:213}];
  for(const target of targets) {walk(N.START,target);walk(N.POND.shore,target);}
});
test('clicking a blocked building or pond resolves to reachable nearby ground',()=>{
  for(const p of [{x:300,y:180},{x:100,y:275},{x:447,y:260}]) {
    const path=N.findPath(N.START,p);assert.ok(path.length);
    assert.ok(N.walkable(path.at(-1)));
    let previous=N.START;
    for(const next of path){assert.ok(N.clearLine(previous,next));previous=next;}
  }
});
test('manual diagonal speed is normalized, walls block movement and stop cancels a route',()=>{
  const a=N.walker({x:330,y:320}), b=N.walker({x:330,y:320});
  N.stepWalker(a,.1,{x:1,y:0});N.stepWalker(b,.1,{x:1,y:1});
  assert.ok(Math.abs(N.distance({x:330,y:320},a.position)-N.distance({x:330,y:320},b.position))<.001);
  const w=N.walker({x:380,y:255});for(let i=0;i<100;i++)N.stepWalker(w,.05,{x:0,y:-1});
  assert.ok(w.position.y>=249);assert.ok(N.walkable(w.position));
  N.moveTo(w,N.POND.shore);N.stop(w);const p={...w.position};N.stepWalker(w,.1);assert.deepEqual(w.position,p);
});
test('automatic movement routes around waiting customers instead of crossing them',()=>{
  const blockers=[{x:288,y:274},{x:232,y:297},{x:251,y:335}];
  const w=N.walker({...N.START});assert.ok(N.moveTo(w,N.POND.shore,blockers));
  for(let i=0;i<2000&&w.path.length;i++){
    N.stepWalker(w,.05,null,82,blockers);
    assert.ok(blockers.every(c=>N.distance(c,w.position)>=17.9));
  }
  assert.ok(N.distance(w.position,N.POND.shore)<1);
});
test('customers arrive over time, walk to the queue, and stop spawning when closed',()=>{
  const s=G.fresh(),walkers=new Map();
  tick(s,1,walkers);assert.equal(s.village.visitors.length,0);
  tick(s,10,walkers);assert.equal(s.village.visitors.length,1);assert.equal(s.village.visitors[0].phase,'waiting');
  s.village.open=false;tick(s,70,walkers);assert.equal(s.village.visitors.length,1);
  s.village.open=true;tick(s,50,walkers);assert.equal(s.village.visitors.length,3);
  assert.ok(s.village.visitors.every(c=>c.phase==='waiting'));assert.ok(V.validVillage(s.village,s.orders));
});
test('greeting and delivery require proximity and service can pay only once',()=>{
  const s=G.fresh();tick(s,10);const c=s.village.visitors[0];
  assert.equal(V.greet(s,c.orderId).ok,false);
  s.village.player={x:c.x+25,y:c.y};assert.ok(V.greet(s,c.orderId).ok);
  assert.equal(V.greet(s,c.orderId).ok,false);
  s.stock.chamomile.normal=3;assert.ok(G.prepareBouquet(s,c.orderId).ok);
  s.village.player={...N.START};assert.equal(G.serveCustomer(s,c.orderId).ok,false);
  s.village.player={x:c.x+25,y:c.y};const before=s.coins;
  assert.ok(G.serveCustomer(s,c.orderId).ok);assert.equal(s.coins-before,34);assert.equal(s.village.tips,5);
  assert.equal(s.daily.income,34);assert.equal(s.daily.tips,5);
  assert.equal(s.village.streak,1);assert.equal(c.phase,'leaving');
  assert.equal(G.serveCustomer(s,c.orderId).ok,false);assert.ok(G.parseSave(JSON.stringify(s)));
  tick(s,10);assert.ok(!s.village.visitors.some(v=>v.orderId===c.orderId));
});
test('waiting customers do not expire; tips decrease and a third fast delivery gives nectar',()=>{
  const s=G.fresh();tick(s,65);const c=s.village.visitors[0];
  s.village.player={x:c.x+25,y:c.y};V.greet(s,c.orderId);
  c.age=91;assert.equal(V.tip(s,c.orderId),2);
  c.age=181;assert.equal(V.tip(s,c.orderId),0);assert.equal(c.phase,'accepted');
  c.age=10;s.village.streak=2;s.stock.chamomile.normal=3;G.prepareBouquet(s,c.orderId);
  const nectar=s.nectar;assert.ok(G.serveCustomer(s,c.orderId).ok);
  assert.equal(s.village.streak,3);assert.equal(s.nectar,nectar+1);assert.equal(s.village.tips,7);
});

test('serving the last customer while closed leaves a valid selection until the next arrival',()=>{
  const s=G.fresh();tick(s,10);s.village.open=false;
  const c=s.village.visitors[0], oldId=c.orderId;
  s.village.player={x:c.x+25,y:c.y};V.greet(s,oldId);
  s.stock.chamomile.normal=3;G.prepareBouquet(s,oldId);G.serveCustomer(s,oldId);
  const selected=V.selectedOrder(s,oldId);
  assert.notEqual(selected,oldId);assert.ok(s.orders.some(o=>o.id===selected));
  tick(s,30);assert.equal(s.village.visitors.length,0);
  assert.equal(V.selectedOrder(s,selected),selected);
  s.village.open=true;tick(s,12);
  assert.ok(V.customer(s,V.selectedOrder(s,selected)));
});
test('water can be refilled only on the pond bank and only when needed',()=>{
  const s=G.fresh();s.water=2;
  assert.equal(G.refill(s).ok,false);assert.equal(s.water,2);
  s.village.player={...N.POND.shore};assert.ok(G.refill(s).ok);assert.equal(s.water,8);
  assert.equal(G.refill(s).ok,false);
});
test('legacy v2 saves retain paid unlocks even below the new level requirement',()=>{
  const s=G.fresh();delete s.village;s.characters.push('lale');s.unlocked.push('rose');s.coins=9;
  const loaded=G.parseSave(JSON.stringify(s));assert.ok(loaded);assert.equal(loaded.coins,9);
  assert.ok(G.equip(loaded,'lale').ok);assert.equal(G.level(loaded),1);assert.ok(N.walkable(loaded.village.player));
});
test('customer timers and position survive reload and invalid world data is rejected',()=>{
  const s=G.fresh();tick(s,12);const c=s.village.visitors[0];s.village.player={x:c.x+25,y:c.y};V.greet(s,c.orderId);tick(s,20);
  assert.deepEqual(G.parseSave(JSON.stringify(s)),s);
  for(const mutate of [s=>s.village.player={x:100,y:275},s=>s.village.clock=-1,s=>s.village.visitors.push(null),s=>s.village.visitors[0].orderId=999]){
    const bad=structuredClone(s);mutate(bad);assert.equal(G.parseSave(JSON.stringify(bad)),null);
  }
});
test('automatic bouquets preserve reserved flowers on failure and satisfy premium variety',()=>{
  const s=G.fresh();s.stock.chamomile.normal=2;G.addFlower(s,'chamomile');const before=JSON.stringify(s);
  assert.equal(G.prepareBouquet(s,s.orders[0].id).ok,false);assert.equal(JSON.stringify(s),before);
  s.unlocked.push('rose','lavender');s.stock.rose.normal=2;s.stock.lavender.star=1;
  const o=s.orders[0];o.kind='variety';o.size=3;o.premium=1;
  assert.ok(G.prepareBouquet(s,o.id).ok);assert.ok(G.matches(s,o.id));
  assert.equal(s.bouquet.filter(b=>b.quality==='star').length,1);
});
test('progression requires savings and level; locked flowers do not leak into orders',()=>{
  const s=G.fresh();s.coins=10000;
  assert.equal(G.buyCharacter(s,'lale').ok,false);assert.equal(G.unlockFlower(s,'rose').ok,false);
  assert.equal(s.coins,10000);
  for(let i=0;i<30;i++){const o=G.makeOrder(s);assert.deepEqual(Object.keys(o.items),['chamomile']);}
  s.xp=480;assert.ok(G.buyCharacter(s,'lale').ok);assert.equal(s.coins,9350);assert.equal(s.seeds.rose,5);
});
