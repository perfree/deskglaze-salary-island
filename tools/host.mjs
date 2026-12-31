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
  for(const [act,text=''] of [["edit"],["save","8800"],["hideMoney","1"]]){
    await sleep(120);
    event('act',{act,text});
  }
  await sleep(190);
  const output=rows.filter(r=>r.t==='out');
  const last=JSON.stringify(output.slice(-2));
  assert.ok(!last.includes('这段时间已有课'));
  assert.ok(output.some(msg=>msg.island && msg.island.bare));
  assert.ok(last.includes('••••'),last.slice(0,900));
  assert.ok(last.includes('icon.png'));
  event('hide');send({t:'unload'});await sleep(120);
  assert.deepEqual(rows.filter(e=>e.t==='error'),[]);
}finally{app.stdin.end();await close;}
console.log(id+' OK');
