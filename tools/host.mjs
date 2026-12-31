import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const id='salary-island';
const app=spawn(process.argv[2],['--plugin-host'],{windowsHide:true,cwd:root,timeout:12000});
const close=once(app,'close'),rows=[];
createInterface({input:app.stdout}).on('line',s=>rows.push(JSON.parse(s)));
function send(m){app.stdin.write(JSON.stringify({id,...m})+'\n');}
const event=(name,data={})=>send({t:'event',name,data});
const wait=async check=>{
  for(let i=0;i<100;i++){
    if(rows.some(e=>e.t==='error'))throw Error(JSON.stringify(rows.slice(-2)));
    if(check())return;
    await sleep(20);
  }
  throw Error('Timed out: '+JSON.stringify(rows.slice(-2)).slice(0,1800));
};
try{
  await wait(()=>rows.some(r=>r.t==='ready'));
  send({t:'load',rev:1,lang:'zh',level:10,api:12,perms:[],dir:root,data:path.join(root,'dist','.host-'+Date.now()),file:'main.js',sets:{}});
  await wait(()=>rows.some(r=>r.t==='out'&&r.bar));
  event('show');
  await wait(()=>rows.some(r=>r.ui?.some(x=>x.open===':settings:salary-island')));
  event('set',{pay:'8800',start:'8:30',end:'17:00',rest:'45',period:'0'});
  await wait(()=>JSON.stringify(rows).includes('7 小时 45 分钟'));
  event('set',{end:'07:20'});
  await wait(()=>JSON.stringify(rows).includes('下班时间须晚于上班时间'));
  event('set',{end:'17:00',hide:'1'});
  await wait(()=>JSON.stringify(rows).includes('••••'));
  assert.ok(rows.some(msg=>msg.island?.bare&&msg.island.level==='passive'&&!msg.island.draw));
  assert.ok(!JSON.stringify(rows).includes('NaN'));
  event('hide');send({t:'unload'});await sleep(120);
  assert.deepEqual(rows.filter(e=>e.t==='error'),[]);
}finally{app.stdin.end();await close;}
console.log(id+' OK');
