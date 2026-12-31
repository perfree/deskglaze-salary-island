// The standard island owns navigation. Our publisher owns its compact view and panel.
const zh = /^zh/i.test(desk.lang);
const t = (cn,en) => zh ? cn : en;
const pad = n => String(n).padStart(2,'0');
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();

const button = (text,act,check=false) => ({tag:'button',text,act,check});
const title = (text,right='') => ({tag:'title',text,right});

const label = (x,y,w,size,color,text,align='l') =>
  'text '+[x,y,w,size+8,size,align,color,clean(text).replace(/;/g,'；')].join(' ');
function publish(caption,sub,icon,color,lines) {
  desk.bar({icon,text:''});
  desk.island({text:caption,sub,icon,color,level:'active',bare:true,w:158,
    draw:['img 7 2 22 22 0 icon.png',label(34,2,117,13,'#FFFFFF',caption)]});
  return {tag:'canvas',w:360,size:108,draw:['rect 0 0 360 108 15 '+tint, ...lines]};
}
const tint='#35251D', honey='#FFD061', ivory='#FFF7E9';
const opts=desk.storage.get('prefs',{pay:0,day:9*60,end:18*60,period:0,hide:false,rest:60,payday:10,week:0});
const periods=[t('月薪','Monthly'),t('日薪','Daily'),t('时薪','Hourly')];
const weeks=[t('周一至五','Mon–Fri'),t('周一至六','Mon–Sat'),t('每天','Daily')];
const minutes=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const clock=s=>pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60);
let edit=false,error='',timer;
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
let draft;
function render(){
  clearTimeout(timer);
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
  const panel=[card];
  if(edit){
    panel.push(title(t('工作设置','Schedule'),t('仅本机保存','Local only')),
      {tag:'select',options:periods,value:periods[draft.period],act:'period'},
      {tag:'input',text:t('输入薪资，留空保持不变','Pay in CNY, blank to keep'),act:'save'},
      {tag:'select',options:weeks,value:weeks[draft.week],act:'week'});
    for(const [act,text,min,max,step] of [
      ['day',t('上班','Start'),0,1425,15],['end',t('下班','End'),15,1440,15],
      ['rest',t('午休','Break'),0,180,15],['payday',t('每月发薪日','Payday'),1,31,1]]){
      panel.push({tag:'slider',text,min,max,step,value:draft[act],act,
        right:act==='payday'?String(draft.payday):act==='rest'?draft.rest+' min':minutes(draft[act])});
    }
    if(error)panel.push({tag:'text',text:error,color:'#EA8054'});
    panel.push(button(t('保存','Save'),'save',true),button(t('取消','Cancel'),'cancel'));
  }else{
    panel.push({tag:'row',text:t('发薪日','Payday'),right:s.until?t('还有 '+s.until+' 天',s.until+'d left'):t('今天','Today')},
      {tag:'row',text:weeks[opts.week],right:minutes(opts.day)+' – '+minutes(opts.end)},
      {tag:'switch',text:t('隐藏金额','Hide earnings'),act:'hideMoney',check:opts.hide},
      button(opts.pay?t('修改薪资和工时','Edit pay and hours'):t('设置薪资和工时','Set pay and hours'),'edit',!opts.pay));
  }
  desk.panel(panel);
  timer=setTimeout(render,(s.seconds?1000:60000)-Date.now()%(s.seconds?1000:60000)+20);
}
desk.on('act',({act,text})=>{
  error='';
  if(act==='edit'){draft={...opts};edit=true;}
  else if(act==='hideMoney'){opts.hide=text==='1';desk.storage.set('prefs',opts);}
  else if(edit){
    if(act==='period'&&periods.includes(text))draft.period=periods.indexOf(text);
    if(act==='week'&&weeks.includes(text))draft.week=weeks.indexOf(text);
    if(['day','end','rest','payday'].includes(act)&&Number.isFinite(+text))draft[act]=+text;
    if(act==='cancel')edit=false;
    if(act==='save'){
      const pay=clean(text).replace(/[,， ]/g,'');
      if(pay&&!/^\d{1,8}(\.\d{1,2})?$/.test(pay))error=t('请输入有效的金额','Enter a valid amount');
      else {
        if(pay)draft.pay=+pay;
        if(draft.day>=draft.end-draft.rest)error=t('下班要晚于上班，且工时需大于午休','Check shift and break times');
        else {Object.assign(opts,draft);desk.storage.set('prefs',opts);edit=false;}
      }
    }
  }
  render();
});
desk.on('hide',()=>{edit=false;draft=null;error='';render();});
desk.on('show',render);
desk.on('system.resume',render);
desk.on('unload',()=>clearTimeout(timer));
render();
