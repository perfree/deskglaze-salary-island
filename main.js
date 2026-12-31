// Pay and work hours are edited on the native plugin settings page.
const zh = /^zh/i.test(desk.lang);
const t = (cn,en) => zh ? cn : en;
const pad = n => String(n).padStart(2,'0');
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();

const label = (x,y,w,size,color,text,align='l') =>
  'text '+[x,y,w,size+8,size,align,color,clean(text).replace(/;/g,'；')].join(' ');
function publish(caption,sub,icon,color,lines) {
  desk.bar({icon,text:''});
  desk.island({text:caption,sub,icon,color,level:'passive',bare:true});
  return {tag:'canvas',w:360,size:108,draw:['rect 0 0 360 108 15 '+tint, ...lines]};
}
const tint='#35251D', honey='#FFD061', ivory='#FFF7E9';
const settingsPage=':settings:salary-island';
const periods=[t('月薪','Monthly'),t('日薪','Daily'),t('时薪','Hourly')];
const weeks=[t('周一至五','Mon–Fri'),t('周一至六','Mon–Sat'),t('每天','Daily')];
const minutes=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const clock=s=>pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60);
let timer;
const defaults={period:'0',pay:'',start:'09:00',end:'18:00',rest:'60',week:'0',payday:'10',hide:'0'};
const fields={...defaults,...desk.settings};
// Only migrate an untouched settings page. Keep the legacy record until the host
// echoes the new values, so an interrupted migration can safely resume.
let legacy=desk.storage.get('prefs',null);
if(legacy){
  const target={period:String(legacy.period), pay:legacy.pay?String(legacy.pay):'',
    start:minutes(legacy.day),end:minutes(legacy.end),rest:String(legacy.rest),
    week:String(legacy.week),payday:String(legacy.payday),hide:legacy.hide?'1':'0'};
  const pending=Object.keys(defaults).filter(k=>fields[k]!==target[k]);
  if(!pending.length||pending.some(k=>fields[k]!==defaults[k])){
    desk.storage.remove('prefs');legacy=null;
  }else{
    for(const k of pending){desk.set(k,target[k]);fields[k]=target[k];}
  }
}
function parseTime(s,allowMidnight=false){
  const value=clean(s).replace(/：/g,':');
  const match=/^(\d{1,2})(?::?(\d{2}))?$/.exec(value);
  if(!match)return NaN;
  const h=Number(match[1]),m=Number(match[2]||0);
  return (h<24&&m<60||allowMidnight&&h===24&&m===0)?h*60+m:NaN;
}
function read(){
  const raw=clean(fields.pay).replace(/[,， ]/g,'');
  const pay=raw===''?0:/^\d{1,8}(\.\d{1,2})?$/.test(raw)?Number(raw):NaN;
  const p={pay,period:+fields.period,week:+fields.week,day:parseTime(fields.start),
    end:parseTime(fields.end,true),rest:+fields.rest,payday:+fields.payday,hide:fields.hide==='1'};
  if(!Number.isFinite(pay))p.error=t('薪资请填写非负数字','Enter a valid pay amount');
  else if(!Number.isFinite(p.day+p.end))p.error=t('时间格式应为 09:00','Use HH:MM, e.g. 09:00');
  else if(p.day>=p.end)p.error=t('下班时间须晚于上班时间','Finish must follow start');
  else if(p.end-p.day<=p.rest)p.error=t('午休须短于班次','Shorten the lunch break');
  return p;
}
let opts=read();
function stats(now,p){
  const minute=now.getHours()*60+now.getMinutes()+now.getSeconds()/60;
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate();
  const works=i=>(i+6)%7 < 5+p.week;
  const last=new Date(y,m+1,0).getDate();
  let days=0;
  for(let n=1;n<=last;n++)if(works(new Date(y,m,n).getDay()))days++;
  const span=p.end-p.day, pause=p.rest, work=span-pause;
  const lunch=Math.max(p.day,Math.min(720,p.end-pause));
  const earnedMinutes=Math.max(0,Math.min(span,minute-p.day)-Math.min(pause,Math.max(0,minute-lunch)));
  const daily=p.period===0?p.pay/days:p.period===1?p.pay:p.pay*work/60;
  const on=works(now.getDay()), fraction=on?earnedMinutes/work:0;
  const status=!on?t('休息日','Day off'):minute<p.day?t('距离上班','Until start'):
    minute>=p.end?t('已下班','Off duty'):minute>=lunch&&minute<lunch+pause?t('午休中','On break'):t('距离下班','Until finish');
  const to=minute<p.day?p.day:p.end;
  const seconds=on?Math.max(0,Math.round((to-minute)*60)):0;
  const payday=Math.min(p.payday,last);
  const until=payday>=d?payday-d:last-d+Math.min(p.payday,new Date(y,m+2,0).getDate());
  return {days,amount:daily*fraction,fraction,status,seconds,until,on,working:on&&minute>=p.day&&minute<p.end};
}
function render(){
  clearTimeout(timer);
  const settings={tag:'button',text:t('设置薪资和工时','Pay and hours'),open:settingsPage,check:true};
  desk.menu([{text:settings.text,icon:'E713',open:settingsPage}]);
  if(opts.error){
    const card=publish(t('摸鱼岛','Payday Island'),opts.error,'E823',honey,[
      'img 5 17 81 78 0 icon.png',label(90,23,260,16,honey,opts.error),
      label(90,54,260,12,ivory,t('请点下方按钮修改','Open settings below'))]);
    desk.panel([card,settings]);return;
  }
  const s=stats(new Date(),opts);
  const amount=opts.hide?'¥ ••••':!opts.pay?t('未设置','Set pay'):'¥ '+s.amount.toFixed(2);
  const remain=s.seconds?clock(s.seconds):s.status;
  const card=publish((s.seconds?remain+' ':'')+(s.working&&opts.pay&&!opts.hide?'¥'+Math.floor(s.amount):s.status),
    t('今日已赚 ','Today ')+amount,'E823',honey,[
      'img 5 17 81 78 0 icon.png',label(90,20,119,13,ivory,t('今日已赚','Today')),
      label(88,43,128,amount.length>9?17:22,honey,amount),
      label(90,78,120,10,'#DBBF9F',t('本地估算','Estimate')),
      'line 216 16 216 92 1 #71523D',label(231,11,120,12,ivory,s.status),
      label(230,31,124,22,ivory,s.seconds?remain:'—'),
      'rect 231 69 113 5 2 #715F4F','rect 231 69 '+113*s.fraction+' 5 2 '+honey,
      label(230,77,58,10,ivory,minutes(opts.day)),label(289,77,55,10,ivory,minutes(opts.end),'r')
    ]);
  const work=opts.end-opts.day-opts.rest;
  const duration=Math.floor(work/60)+t(' 小时','h')+(work%60?' '+work%60+t(' 分钟','m'):'');
  desk.panel([card,settings,
    {tag:'row',panel_only:true,text:t('计薪方式','Pay basis'),right:periods[opts.period]},
    {tag:'row',panel_only:true,text:weeks[opts.week],right:minutes(opts.day)+' – '+minutes(opts.end)},
    {tag:'row',panel_only:true,text:t('每日工时','Work per day'),right:duration},
    {tag:'row',panel_only:true,text:t('发薪日','Payday'),right:s.until?t('还有 '+s.until+' 天',s.until+'d left'):t('今天','Today')},
    {tag:'switch',panel_only:true,text:t('隐藏金额','Hide earnings'),act:'hideMoney',check:opts.hide}
  ]);
  timer=setTimeout(render,(s.seconds?1000:60000)-Date.now()%(s.seconds?1000:60000)+20);
}
desk.on('act',({act,text})=>{
  if(act==='hideMoney'&&(text==='0'||text==='1'))desk.set('hide',text);
});
desk.on('set',changes=>{
  Object.assign(fields,changes);
  if(legacy && Object.keys(defaults).every(k=>(desk.settings[k]??defaults[k])===fields[k])){
    desk.storage.remove('prefs');legacy=null;
  }
  opts=read();render();
});
desk.on('show',render);
desk.on('system.resume',render);
desk.on('unload',()=>clearTimeout(timer));
render();
