import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('./main.js',import.meta.url),'utf8');
function boot(lang='zh',state={},settings={}){
  const events={}, ui={};
  const desk={lang,settings,menu:v=>ui.menu=v,set:(k,v)=>{(ui.writes??={})[k]=v;},
    storage:{remove:k=>{delete state[k];},get:(k,d)=>structuredClone(state[k]??d),set:(k,v)=>{state[k]=structuredClone(v)}},
    on:(k,f)=>events[k]=f,bar:v=>ui.bar=v,panel:v=>ui.panel=v,island:v=>ui.island=v};
  const ctx=vm.createContext({desk,setTimeout:()=>15,clearTimeout:()=>{}});
  vm.runInContext(src,ctx);
  return {act:(act,text='')=>events.act({act,text}),eval:s=>vm.runInContext(s,ctx),state,ui,events};
}
test('bilingual UI, island and panel lifecycle',()=>{
  for(const lang of ['zh','en']){
    const {ui,events}=boot(lang);events.show();
    assert.equal(ui.panel[0].tag,'canvas');
    assert.ok(ui.island.bare);
    assert.equal(ui.island.level,'passive');
    assert.equal(ui.island.draw,undefined);
    assert.equal(ui.panel[1].open,':settings:salary-island');
    assert.equal(ui.menu[0].open,ui.panel[1].open);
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
test('native settings change calculation, time validation and masking',()=>{
  const ini=readFileSync(new URL('./plugin.ini',import.meta.url),'utf8');
  assert.match(ini,/^island_expanded=1$/m);
  assert.doesNotMatch(ini,/^island=/m);
  for(const k of ['start','end','pay','period','week','rest','payday','hide']){
    const set=ini.split('\n').find(line=>line.startsWith('set='+k+' '));
    assert.ok(set && /\| (text|switch|choice|slider)( |$)/.test(set));
  }
  const {act,events,eval:run,ui}=boot();
  events.set({pay:'800',period:'1',start:'8：30',end:'1700',rest:'45',week:'2'});
  assert.equal(run('opts.day'),510);
  assert.equal(run('opts.end'),1020);
  assert.equal(run('stats(new Date(2026,11,27,18),opts).amount'),800);
  assert.ok(ui.panel.find(e=>e.right==='7 小时 45 分钟'));
  assert.ok(ui.panel.slice(2).every(e=>e.panel_only));
  events.set({period:'2',pay:'100.00'});
  assert.equal(run('stats(new Date(2026,11,28,18),opts).amount'),775);
  for(const change of [{pay:'-1'},{pay:'100',end:'8'},{end:'08:45'},{end:'24:01'},{end:'9:90'}]){
    events.set(change);
    assert.ok(run('opts.error'));
    assert.ok(!JSON.stringify(ui.panel).includes('NaN'));
  }
  events.set({end:'24:00'});
  assert.equal(run('opts.end'),1440);
  act('hideMoney','1');
  assert.equal(ui.writes.hide,'1');
  events.set({hide:'1'});assert.match(JSON.stringify(ui.panel),/••••/);
  events.set({pay:'',hide:'0'});assert.equal(run('opts.pay'),0);
});
test('migrate existing local settings and remove old values only after settings arrive',()=>{
  const state={prefs:{pay:10800,day:480,end:1060,period:0,week:0,payday:15,hide:true,rest:45}};
  const settings={};
  const b=boot('zh',state,settings);
  assert.equal(b.ui.writes.pay,'10800');
  assert.equal(b.ui.writes.start,'08:00');
  assert.equal(b.ui.writes.end,'17:40');
  assert.ok(state.prefs);
  Object.assign(settings,b.ui.writes);b.events.set(b.ui.writes);
  assert.equal(state.prefs,undefined);
  assert.equal(boot('en',state,settings).eval('opts.pay'),10800);
});
