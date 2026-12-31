import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('./main.js',import.meta.url),'utf8');
function boot(lang='zh',state={}){
  const events={}, ui={};
  const desk={lang,storage:{get:(k,d)=>structuredClone(state[k]??d),set:(k,v)=>{state[k]=structuredClone(v)}},
    on:(k,f)=>events[k]=f,bar:v=>ui.bar=v,panel:v=>ui.panel=v,island:v=>ui.island=v};
  const ctx=vm.createContext({desk,setTimeout:()=>15,clearTimeout:()=>{}});
  vm.runInContext(src,ctx);
  return {act:(act,text='')=>events.act({act,text}),eval:s=>vm.runInContext(s,ctx),state,ui,events};
}
test('bilingual UI, island and panel lifecycle',()=>{
  for(const lang of ['zh','en']){
    const {ui,events}=boot(lang);events.show();
    assert.equal(ui.panel[0].tag,'canvas');
    assert.ok(ui.island.bare&&ui.island.draw.length>0);
    assert.ok(ui.bar.icon);
    events['system.resume']();events.unload();
  }
});
test('work hours, lunch, weekends and payday',()=>{
  const {eval:run}=boot();
  const calc=(h,m)=>run('stats(new Date(2026,11,28,'+h+','+m+'),{...opts,period:1,pay:800})');
  assert.equal(calc(7,0).amount,0);
  assert.equal(calc(12,0).amount,300);
  assert.equal(calc(12,49).amount,300);
  assert.equal(calc(14,0).amount,400);
  assert.equal(calc(14,0).seconds,14400);
  assert.equal(calc(19,0).amount,800);
  assert.equal(calc(19,0).until,13);
  assert.equal(run('stats(new Date(2026,11,27,14),{...opts,pay:2000}).amount'),0);
  assert.equal(run('stats(new Date(2027,1,28),{...opts,payday:31}).until'),0);
});
test('settings validate values, survive reload and hide money',()=>{
  const {act,ui,state}=boot();act('edit');act('period','日薪');act('save','-500');
  assert.equal(state.prefs,undefined);
  act('save','800');assert.equal(state.prefs.pay,800);
  act('hideMoney','1');
  assert.ok(!JSON.stringify(ui).includes('¥ ' + '0.00'));
  assert.match(JSON.stringify(boot('en',state).ui),/••••/);
  act('edit');act('end','540');act('save','200');assert.equal(state.prefs.pay,800);
});
