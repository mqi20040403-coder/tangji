'use strict';
const $ = sel=>document.querySelector(sel), root=$('#app'), dialog=$('#modal');
const escapeHTML = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 home:'<path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 14h1m3 0h1m3 0h.2M8 17.5h1m3 0h1"/>',
 chart:'<path d="M3.5 3.5v15a2 2 0 0 0 2 2h15M7 14l4-5 4 3 6-7"/>',
 bars:'<path stroke-width="3.6" d="M5 20v-7m7 7V5m7 15V9"/>',
 settings:'<path d="m9 4 .6-2h4.8l.6 2 2 1.2 2.2-.45 2.4 4.15L20 10.5v3l1.6 1.6-2.4 4.15-2.2-.45-2 1.2-.6 2H9.6L9 20l-2-1.2-2.2.45-2.4-4.15L4 13.5v-3L2.4 8.9l2.4-4.15L7 5.2Z"/><circle cx="12" cy="12" r="3.4"/>',
 export:'<path d="M12 14V2m-4 4 4-4 4 4M7 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/>',
 shield:'<path d="M12 2 4 5v6c0 5.6 3.3 8.9 8 11 4.7-2.1 8-5.4 8-11V5Z"/><path d="m8 12 2.6 2.6L16 9"/>',
 drop:'<path fill="currentColor" stroke="none" d="M12 1C10.4 1 3.8 9.7 3.8 14A8.2 8.2 0 0 0 20.2 14C20.2 9.7 13.6 1 12 1ZM8 13.5a4 4 0 0 0 3 4c1.6.45.9 2.3-.5 1.9-3.1-.9-4.6-3.3-4.4-6 .1-1.4 2-1.3 1.9.1Z"/>',
 down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle fill="currentColor" cx="12" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l3.5 2"/>',
 book:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 3v18m4-12h4m-4 4h3"/>',
 file:'<path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 0v6h6M8 12h7m-7 4h5"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 18 8-8 10 10m-7-7 3-3 4 4"/><circle cx="8" cy="7.5" r="1"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
 phone:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 text:'<path d="m2 18 4-10 4 10m-6-4h4m3 4 5-14 6 14m-9-5h7"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-5m0-4v.3"/>',
 undo:'<path d="M4 4v6h6"/><path d="M4 10a8.5 8.5 0 1 1 1 7"/>'
};
const icon=(i,size=22)=>`<svg aria-hidden="true" class="ic ${i}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</svg>`;
const btn=(action,html,cls='',attr='')=>`<button type="button" class="${cls}" data-act="${action}" ${attr}>${html}</button>`;
const pad=n=>String(n).padStart(2,'0'), iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), today=()=>iso(new Date());
const dateOf=x=>new Date(x+'T12:00:00'), shift=(x,n)=>{let d=dateOf(x);d.setDate(d.getDate()+n);return iso(d)};
const currentTime=()=>{let d=new Date;return pad(d.getHours())+':'+pad(d.getMinutes())};
const short=x=>Number(x.slice(5,7))+'/'+Number(x.slice(8)), md=x=>Number(x.slice(5,7))+'月'+Number(x.slice(8))+'日',week=x=>'星期'+'日一二三四五六'[dateOf(x).getDay()];
const isDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-01-01'&&iso(dateOf(d))===d;
const isTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const meals=[['b','早餐','breakfast'],['l','午餐','lunch'],['d','晚餐','dinner']], phases=['餐前','餐后1小时','餐后2小时'];
const slots=[['night','凌晨'],['fast','空腹'],...meals.flatMap(([id,l])=>phases.map((p,i)=>[id+i,l+p.slice(1)])),['bed','睡前'],['random','随机']].map(([id,label])=>({id,label}));
const names=Object.fromEntries(slots.map(s=>[s.id,s.label]));
const notes={food:'饮食',med:'用药',sport:'运动',symptom:'身体不适或特殊情况'};
const key=r=>r.date+'|'+r.slot, order=(a,b)=>(a.date+a.time+a.slot).localeCompare(b.date+b.time+b.slot);
const fmt=v=>v==null?'—':(Math.round(v*10+1e-8)/10).toFixed(1);
const val=v=>v==null?'—':Number(v.toFixed(2))===Number(v.toFixed(1))?v.toFixed(1):String(v);
const avg=rows=>rows.length?rows.reduce((sum,r)=>sum+r.value,0)/rows.length:null;
const goalStatus=(v,g)=>!g?'':v<g[0]?'below':v>g[1]?'above':'within';
const statusLabel={below:'低于目标',above:'高于目标',within:'目标内'};
const KEY='tangji.local.v1', blank=()=>({version:1,records:[],targets:{},large:false});
const isGlucose=n=>typeof n==='number'&&isFinite(n)&&n>0&&n<100&&Number(n.toFixed(2))===n;
function clean(obj) {
 if(obj?.version!==1||!Array.isArray(obj.records)||!obj.targets||typeof obj.targets!=='object'||Array.isArray(obj.targets)) throw Error('文件格式不符，请选择糖记导出的 JSON 备份。');
 let db=blank(),seen=new Set();
 for(let [s,g] of Object.entries(obj.targets)){
  if(!Object.hasOwn(names,s)||!Array.isArray(g)||g.length!==2||!g.every(isGlucose)||g[0]>=g[1])throw Error('备份中有无效的目标范围。');
  db.targets[s]=g;
 }
 for(let r of obj.records){
  if(!r||!isDate(r.date)||!isTime(r.time)||!Object.hasOwn(names,r.slot)||typeof r.slot!=='string'||!isGlucose(r.value)||seen.has(key(r)))throw Error('记录格式无效，或同一天有重复时段。');
  let row={date:r.date,time:r.time,slot:r.slot,value:r.value};
  for(let f in notes){if(typeof (r[f]??'')!=='string'||(r[f]||'').length>500)throw Error('附注格式有误。');row[f]=r[f]||''}
  seen.add(key(r));db.records.push(row);
 }
 db.records.sort(order);db.large=obj.large===true;return db;
}
let db=blank(),snapshot=null,storageError='',stale=false;
function read(){
 try{
  snapshot=localStorage.getItem(KEY);db=snapshot===null?blank():clean(JSON.parse(snapshot));
  storageError='';stale=false;
 }catch(e){storageError='暂时无法读取本机记录。请检查浏览器的存储权限，保留原有网站数据。'}
}
read();
function save(next){
 try{
  if(storageError)throw Error(storageError);
  if(stale||localStorage.getItem(KEY)!==snapshot)throw Error('另一页面已更新数据。请关闭此窗口后重新打开记录。');
  let normal=clean(next),json=JSON.stringify(normal);
  localStorage.setItem(KEY,json);snapshot=json;db=normal;return true;
 }catch(e){fail(e.name==='Error'?e.message:'未能保存。请检查浏览器存储空间和权限，然后重试。');return false}
}
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){if(dialog.open){stale=true;fail('其他页面已更新。关闭窗口即可刷新。')}else{read();render()}}});
let page='home',day=today(),month=day.slice(0,7),range=7,filter='all',post=2,selectedPoint='',timer,refresh=today();
let start,end,whichModal='',lastEntry=null,backup,installEvent,downloadURLs=[],reportBusy=false;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('on'),3400)}
function fail(s){let el=$('#problem');if(!dialog.open||!el)return toast(s);el.textContent=s;el.hidden=false;el.scrollIntoView({block:'nearest'})}
function show(type,title,content,style=''){
 whichModal=type;dialog.className=style;
 dialog.innerHTML=`<div class="sheethead"><h2 id="dialogTitle">${title}</h2>${btn('close',icon('close',25),'round','aria-label="关闭"')}</div><div class="sheetbody"><div role="alert" id="problem" hidden></div>${content}</div>`;
 if(!dialog.open)dialog.showModal();
 document.body.classList.add('locked');dialog.scrollTop=0;
}
function closeSheet(){
 if(reportBusy)return;
 dialog.close();document.body.classList.remove('locked');whichModal='';backup=null;
 if(stale){read();render()}
 for(let url of downloadURLs.splice(0))setTimeout(()=>URL.revokeObjectURL(url),60000);
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!['record','targets','delete'].includes(whichModal)){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSheet()}});
const nav=[['home','home','今日'],['history','calendar','历史'],['analysis','chart','趋势'],['settings','settings','设置']];
function header(){
 $('#top').innerHTML=`<div class="shell topinner">${btn('nav:home','<img src="icon.svg" width="40" height="40" alt="">糖记','brand','aria-label="糖记首页"')}<nav aria-label="首页导航">${nav.map(([p,i,l])=>btn('nav:'+p,icon(i,22)+l,p===page?'active':'',p===page?'aria-current="page"':'')).join('')}</nav>${btn('report',icon('export',20)+'导出报告','reportbtn')}</div>`;
 $('#notice').innerHTML=storageError?`<div class="shell error">${storageError}</div>`:'';
}
function render(){
 document.documentElement.classList.toggle('large',db.large);
 header();
 root.innerHTML='<div class="shell">'+({home,history:historyPage,analysis,settings})[page]()+'</div>';
}
const byDay=d=>db.records.filter(r=>r.date===d);
const recordsBetween=(a,b)=>db.records.filter(r=>r.date>=a&&r.date<=b);
const forGoal=r=>goalStatus(r.value,db.targets[r.slot]);
const badge=r=>forGoal(r)?`<span class="badge ${forGoal(r)}">${statusLabel[forGoal(r)]}</span>`:'';
function home(){
 const list=byDay(day),last=list.at(-1),isToday=day===today(),prefix=isToday?'今天':'当日';
 const label=(day.slice(0,4)!==today().slice(0,4)?day.slice(0,4)+'年':'')+md(day)+'　'+week(day);
 return `<div class="pagetitle"><div class="row datebar"><h1>${isToday?'今天':'补记'}</h1>${btn('pickday',label+icon('down',17),'pickdate')}</div>${isToday?btn('privacy',icon('shield',18)+'<span>仅保存在本机</span>','local','aria-label="本机存储与备份"'):btn('nav:home','回到今天','link')}</div>
 <div class="dashboard">
 <section class="hero panel">
 <svg class="ribbons" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 550 220"><path fill="#ffbdaf" opacity=".26" d="M0 197Q124 230 323 153T550 48V220H0Z"/><path fill="white" opacity=".38" d="M151 220Q265 148 393 173T550 125V220Z"/><path fill="#ffa8a2" opacity=".22" d="M221 220Q440 197 550 103V220Z"/></svg>
 <div class="friend" aria-hidden="true"><span></span><i></i><b></b><img src="friend.webp" alt=""></div>
 <div class="herotext"><h2>${icon('drop',23)}最新血糖</h2>
 <div class="latest"><strong>${last?val(last.value):'--'}</strong> mmol/L</div>
 <div class="latestmeta">${last?names[last.slot]+'　'+last.time+badge(last):prefix+'还没有记录'}</div>
 ${btn('new',icon('plus',23)+'记录血糖','primary')}</div></section>
 ${quick(list)}
 <section class="panel smalltrend"><div class="spread"><h2>${icon('chart',24)}近 7 天趋势</h2>${btn('moretrend','查看详情'+icon('right',17),'link')}</div>
 ${miniTrend(day)}</section>
 </div>`;
}
function quick(list){
 const filled=Object.fromEntries(list.map(r=>[r.slot,r]));
 function cell(id,extra=false){
  const r=filled[id],status=r?forGoal(r):'',hint=r?statusLabel[status]||r.time:'';
  return btn('slot:'+id,(extra?'<span>'+names[id]+'</span>':'')+(r?`<span class="cellval"><b>${val(r.value)}</b><small>${hint}</small></span>`:icon('plus',extra?20:25)),'cell '+status+(r?' filled':'')+(extra?' extra':''),`aria-label="${names[id]}，${r?val(r.value)+' mmol/L，'+hint+'，编辑':'添加记录'}"`);
 }
 return `<section class="panel quick"><div class="spread"><h2>${icon('book',23)}分时段记录</h2><span class="count">已记录 <b>${list.length}</b> 次</span></div>
 <div class="mealtable"><div class="mealrow labels"><span>mmol/L</span>${phases.map(p=>'<span>'+p+'</span>').join('')}</div>
 ${meals.map(([id,l,img])=>`<div class="mealrow"><div class="mealname"><img width="52" height="52" src="${img}.svg" alt="">${l}</div>${[0,1,2].map(i=>cell(id+i)).join('')}</div>`).join('')}</div>
 <h3>其他时段</h3><div class="extras">${['fast','bed','night','random'].map(id=>cell(id,true)).join('')}</div></section>`;
}

function miniTrend(to){
 const from=shift(to,-6),rows=recordsBetween(from,to);
 if(!rows.length)return `<div class="emptychart" aria-label="趋势示意图，暂无数据">
 <svg viewBox="0 0 420 136" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rose" x2="0" y2="1"><stop stop-color="#ffc2c9" stop-opacity=".75"/><stop offset="1" stop-color="#ffe8ec" stop-opacity=".1"/></linearGradient></defs>
 <path d="M0 24H420M0 69H420M0 114H420" stroke="#e6e6ea" stroke-dasharray="5 5" fill="none"/>
 <path d="M0 92Q30 98 65 71T130 58T198 72T270 36T345 46T420 28V136H0Z" fill="url(#rose)"/>
 <path d="M0 92Q30 98 65 71T130 58T198 72T270 36T345 46T420 28" fill="none" stroke="#f8a6af" stroke-width="3.5" stroke-dasharray="7 7" stroke-linecap="round"/></svg>
 <div>记录后显示趋势</div></div>${dayLabels(to)}`;
 return `<p class="chartmeta">每日均值 · mmol/L</p>${plot(rows,to,7,true)}`;
}
const dayLabels=to=>'<div class="daylabels">'+Array.from({length:7},(_,i)=>'<span>'+short(shift(to,i-6))+'</span>').join('')+'</div>';
function plot(rows,to,n,mini=false){
 let points=[],buckets={};
 for(let r of rows)(buckets[r.date]??=[]).push(r);
 for(let i=0;i<n;i++){let d=shift(to,i-n+1),rs=buckets[d]; if(rs)points.push({i,d,v:avg(rs),count:rs.length})}
 const goal=mini?null:db.targets[filter];
 const values=points.map(p=>p.v).concat(goal||[]);
 const top=Math.max(...values),bottom=Math.min(...values);
 const step=Math.max(1,Math.ceil((top-bottom+1)/4)),low=Math.max(0,Math.floor((bottom+top-4*step)/2)),high=low+4*step;
 const y=v=>100*(high-v)/(high-low),x=i=>100*i/(n-1);
 const chosen=points.find(p=>p.d===selectedPoint)||points.at(-1);
 const ticks=Array.from({length:n<=7?7:5},(_,i)=>Math.round(i*(n-1)/(n<=7?6:4)));
 const lines=points.map((p,i)=>{const prev=points[i-1];return !prev?'':`<line x1="${x(prev.i)}%" x2="${x(p.i)}%" y1="${y(prev.v)}%" y2="${y(p.v)}%" stroke="#f34b61" stroke-width="3" ${p.i-prev.i>1?'stroke-dasharray="4 6" stroke-opacity=".5"':''}/>`}).join('');
 const labels=points.map(p=>`${md(p.d)} ${fmt(p.v)}`).join('，');
 return `<div class="plot ${mini?'mini':''}" aria-label="${labels}">
 <div class="gridlines">${[0,1,2,3,4].map(i=>`<div style="top:${25*i}%"><span>${high-step*i}</span></div>`).join('')}</div>
 ${goal?`<div class="band" style="top:${y(goal[1])}%;height:${y(goal[0])-y(goal[1])}%"></div>`:''}
 <svg width="100%" height="100%" aria-hidden="true">${lines}</svg>
 ${points.map(p=>`<span class="point ${!mini&&p===chosen?'current':''} ${n>30?'dense':''}" style="left:${x(p.i)}%;top:${y(p.v)}%"></span>`).join('')}
 ${ticks.map((i,k)=>`<span class="tick ${k%2?'skip':''}" style="left:${x(i)}%">${short(shift(to,i-n+1))}</span>`).join('')}
 ${mini?'':'<div class="tapplot" data-act="plot" aria-label="点选日期"></div>'}</div>
 ${mini?'':`<div class="inspect">${btn('dot:'+points[Math.max(0,points.indexOf(chosen)-1)].d,icon('left',19),'round',`aria-label="上一个读数" ${chosen===points[0]?'disabled':''}`)}
 <div>${md(chosen.d)} · ${filter==='all'?chosen.count+' 次均值':names[filter]} <strong>${filter==='all'?fmt(chosen.v):val(chosen.v)}</strong></div>
 ${btn('dot:'+points[Math.min(points.length-1,points.indexOf(chosen)+1)].d,icon('right',19),'round',`aria-label="下一个读数" ${chosen===points.at(-1)?'disabled':''}`)}</div>`}`;
}
function historyPage(){
 const first=month+'-01',d=dateOf(first),offset=(d.getDay()+6)%7,num=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
 const monthRows=db.records.filter(r=>r.date.startsWith(month)),dates=new Set(monthRows.map(r=>r.date));
 const list=byDay(day);
 return `<div class="pagetitle"><h1>历史记录</h1>${btn('current','回到今天','link')}</div><div class="split">
 <section class="panel calendarbox"><div class="spread">${btn('month:-1',icon('left'),'round','aria-label="上个月" '+(month==='1900-01'?'disabled':''))}
 ${btn('pickday',month.slice(0,4)+'年'+Number(month.slice(5))+'月'+icon('down',18),'monthtitle')}
 ${btn('month:1',icon('right'),'round','aria-label="下个月" '+(month>=today().slice(0,7)?'disabled':''))}</div>
 <div class="calendargrid">${[...'一二三四五六日'].map(l=>'<span>'+l+'</span>').join('')}${'<i></i>'.repeat(offset)}
 ${Array.from({length:num},(_,i)=>{let s=month+'-'+pad(i+1);return btn('day:'+s,i+1,(s===day?'chosen ':'')+(dates.has(s)?'marked ':'')+(s===today()?'today':''),`aria-label="${md(s)}${dates.has(s)?' 有记录':''}" ${s>today()?'disabled':''}`)}).join('')}</div>
 <p class="hint">本月有 ${dates.size} 天记录，共 ${monthRows.length} 次。圆点表示有记录。</p></section>
 <section class="panel historylist"><div class="spread"><h2>${md(day)} <small>${week(day)}</small></h2>${btn('new',icon('plus',20)+(day===today()?'记录':'补记'),'soft')}</div>
 ${list.map(r=>`<button type="button" data-act="slot:${r.slot}" class="historyitem"><span class="spread"><span>${names[r.slot]} <small>${r.time}</small></span><span class="row">${badge(r)}<b>${val(r.value)}</b>${icon('right',18)}</span></span>${Object.entries(notes).filter(([f])=>r[f]).map(([f,label])=>`<span class="noteline">${label}　${escapeHTML(r[f])}</span>`).join('')}</button>`).join('')||'<div class="empty">这一天还没有记录</div>'}
 ${list.length?'<p class="hint">单位 mmol/L · 点击记录可编辑或删除</p>':''}</section></div>`;
}
function segments(items,selected,act){
 return '<div class="segments">'+items.map(([v,t])=>btn(act+':'+v,t,v===selected?'selected':'','aria-pressed="'+(v===selected)+'"')).join('')+'</div>';
}
function options(selected,all=false){
 return (all?'<option value="all">全部时段</option>':'')+slots.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${s.label}</option>`).join('');
}
function dataSet(){
 let from=shift(day,1-range),all=recordsBetween(from,day),rows=filter==='all'?all:all.filter(r=>r.slot===filter);
 return {from,all,rows};
}
function stats(rows){
 const values=rows.map(r=>r.value),eligible=rows.filter(forGoal),inside=eligible.filter(r=>forGoal(r)==='within').length;
 const count=eligible.length,days=new Set(rows.map(r=>r.date)).size;
 const pct=count?fmt(inside*100/count)+'%':'—';
 return `<div class="metrics">${[['平均血糖',fmt(avg(rows)),'mmol/L'],['最低 / 最高',rows.length?val(Math.min(...values))+' / '+val(Math.max(...values)):'—','mmol/L'],['记录次数',rows.length,days+' / '+range+' 天有记录'],['目标内占比',pct,count?inside+' / '+count+' 次':'无适用目标']].map(([name,value,u])=>`<div><span>${name}</span><strong>${value}</strong><small>${u}</small></div>`).join('')}</div>`;
}
function analysis(){
 const {from,all,rows}=dataSet(),goal=db.targets[filter],grouped=new Map(all.map(r=>[key(r),r]));
 return `<div class="pagetitle"><h1>趋势分析</h1>${btn('pickday','截至 '+md(day)+icon('down',16),'pickdate')}</div>
 <div class="spread filters">${segments([[7,'近 7 天'],[30,'近 30 天'],[90,'近 90 天']],range,'range')}<span class="selectwrap"><select id="periodSlot" aria-label="筛选测量时段">${options(filter,true)}</select>${icon('down',16)}</span></div>
 <div class="analysisgrid"><section class="panel graphcard"><div class="spread"><h2>${icon('chart')}${filter==='all'?'每日平均血糖':names[filter]}</h2><small>mmol/L</small></div>
 ${rows.length?plot(rows,day,range):'<div class="empty">所选时间内还没有'+(filter==='all'?'':names[filter])+'记录</div>'}
 <p class="hint">${goal?'绿色区域为目标范围 '+val(goal[0])+'–'+val(goal[1])+' mmol/L。':''}${rows.length?((new Set(rows.map(r=>r.date)).size<range?'虚线跨过未记录的日期。':'')+'点选图表可查看读数。'):''}</p>
 </section>
 <section class="panel summarycard"><div class="spread"><h2>${icon('bars')}${range===7?'近 7 天周报':range===30?'近 30 天月报':'近 90 天总结'}</h2><small>${short(from)} – ${short(day)}</small></div>
 ${stats(rows)}<p class="hint">按所选时段的每次读数统计。目标内占比只计算已设置目标的记录，含上下限。</p>${btn('targets',icon('target',18)+'设置个人目标','link')}</section>
 <section class="panel compare"><div class="spread"><h2>餐前餐后对比</h2><small>mmol/L</small></div>
 ${segments([[1,'餐后 1 小时'],[2,'餐后 2 小时']],post,'post')}
 <div class="compgrid headings"><span>餐次</span><span>餐前均值</span><span>餐后均值</span><span>平均差值</span></div>
 ${meals.map(([s,l])=>{
 let after=all.filter(r=>r.slot===s+post&&grouped.get(r.date+'|'+s+0)?.time<r.time),before=after.map(r=>grouped.get(r.date+'|'+s+0)),delta=avg(after)-avg(before);
 return `<div class="compgrid"><span>${l}<small>${after.length} 对</small></span><span>${fmt(avg(before))}</span><span>${fmt(avg(after))}</span><b>${after.length?(delta>=.05?'+':delta<=-.05?'−':'')+fmt(Math.abs(delta)):'—'}</b></div>`;
 }).join('')}<p class="hint">三餐均按本期同一天、同一餐配对，餐后时间须晚于餐前。差值为餐后减餐前。单记的空腹值不作早餐前配对。</p></section>
 <section class="panel slotsummary"><h2>分时段汇总</h2><div class="compgrid headings"><span>时段</span><span>次数</span><span>均值</span><span>目标内</span></div>
 ${slots.map(s=>{let list=all.filter(r=>r.slot===s.id);return !list.length?'':`<div class="compgrid"><span>${s.label}</span><span>${list.length}</span><span>${fmt(avg(list))}</span><span>${db.targets[s.id]?list.filter(r=>forGoal(r)==='within').length+' / '+list.length:'—'}</span></div>`}).join('')||'<div class="empty">记录后显示各时段的统计</div>'}
 <p class="hint">本期全部时段 · 均值单位为 mmol/L</p></section></div>`;
}

function openRecord(slot){
 lastEntry=slot?db.records.find(r=>r.date===day&&r.slot===slot):null;
 const row=lastEntry||{date:day,time:currentTime(),slot:slot||''};
 const added=Object.keys(notes).some(f=>row[f]);
 show('record',lastEntry?'编辑记录':row.date===today()?'记录血糖':'补记血糖',`
 <form id="entry">
 <label class="numberfield"><span>血糖值</span><span class="numberinput"><input name="value" id="value" type="text" inputmode="decimal" required autocomplete="off" aria-label="血糖值" placeholder="0.0" maxlength="6" value="${row.value??''}"><b>mmol/L</b></span></label>
 <div class="field"><label for="slot">测量时段</label><span class="selectwrap"><select name="slot" id="slot" required><option value="">请选择时段</option>${options(row.slot)}</select>${icon('down',18)}</span></div>
 <div class="datefields"><label>测量日期<input name="date" type="date" min="1900-01-01" max="${today()}" value="${row.date}" required></label><label>测量时间<input name="time" type="time" value="${row.time}" required></label></div>
 <div id="entryhint" role="status"></div>
 <details ${added?'open':''}><summary><span>饮食、用药、运动及身体情况 <small>选填</small></span>${icon('down',17)}</summary>
 ${Object.entries(notes).map(([f,l])=>`<label class="noteinput">${l}<textarea name="${f}" rows="2" maxlength="500" placeholder="${({food:'吃了什么，吃了多少',med:'药名、用量和服药时间',sport:'运动类型和时长',symptom:'不适感受或其他情况'})[f]}">${escapeHTML(row[f])}</textarea></label>`).join('')}</details>
 <div class="formactions">${lastEntry?btn('delete','删除','danger'):''}<button class="primary" type="submit">保存记录</button></div>
 <div id="confirmDelete" hidden><p>确定删除这条记录吗？删除后无法撤销。</p><div class="row">${btn('cancelDelete','取消','soft')}${btn('remove','确认删除','primary')}</div></div>
 </form>`);
 entryHint();$('#value').focus({preventScroll:true});$('#value').select();
}
function entryHint(){
 const f=$('#entry').elements,slot=f.slot.value,date=f.date.value;
 const existing=db.records.find(r=>r.date===date&&r.slot===slot&&key(r)!==(lastEntry&&key(lastEntry)));
 const goal=db.targets[slot];let h='';
 if(existing)h='<div class="error">此时段已记录 '+val(existing.value)+' mmol/L，请打开原记录修改。</div>';
 else if(goal)h='<p class="hint">目标范围 '+goal.map(val).join(' – ')+' mmol/L</p>';
 if(slot==='fast'||slot==='b0')h+='<p class="hint">同一次测量只录一次。与早餐后比较时请选择“早餐前”。</p>';
 $('#entryhint').innerHTML=h;
}
const numberInput=x=>{const raw=String(x).trim().replace(/[,，。．]/g,'.');return /^(?:\d{1,2})(?:\.\d{1,2})?$/.test(raw)?Number(raw):NaN};
function saveEntry(form){
 const f=Object.fromEntries(new FormData(form));
 f.value=numberInput(f.value);
 if(!isGlucose(f.value))return fail('请输入大于 0 的血糖值，整数和小数各最多两位，单位 mmol/L。');
 if(!isDate(f.date)||f.date>today()||!isTime(f.time)||f.date===today()&&f.time>currentTime())return fail('请填写实际测量日期和时间，不能晚于现在。');
 if(!Object.hasOwn(names,f.slot))return fail('请选择测量时段。');
 const rest=db.records.filter(r=>!lastEntry||key(r)!==key(lastEntry));
 if(rest.some(r=>key(r)===key(f)))return fail('同一天这个时段已有记录，请选择其他时段或打开原记录修改。');
 for(let k in notes)f[k]=f[k].trim();
 if(!save({...db,records:[...rest,f]}))return;
 day=f.date;month=day.slice(0,7);
 closeSheet();render();toast('已保存 · '+names[f.slot]+' '+val(f.value)+' mmol/L');
}
function pickday(){
 show('pickday','选择日期',`<form id="chooseDate"><label>日期<input name="date" type="date" required min="1900-01-01" max="${today()}" value="${day}"></label><div class="formactions">${btn('current','回到今天','soft')}<button class="primary">确定</button></div></form>`);
}
function setDay(d){
 if(!isDate(d)||d>today())return;
 day=d;month=d.slice(0,7);selectedPoint='';
 if(dialog.open)closeSheet();render();
}
function settingRow(action,i,label,detail,trail=''){
 return btn(action,`<span class="seticon">${icon(i,23)}</span><span>${label}${detail?'<small>'+detail+'</small>':''}</span>${trail||icon('right',19)}`,'setting');
}
function settings(){
 return `<div class="pagetitle"><h1>设置</h1></div><div class="split settings">
 <div><h3>个人偏好</h3><section class="panel">
 ${settingRow('targets','target','个人血糖目标',Object.keys(db.targets).length?'已设置 '+Object.keys(db.targets).length+' 个时段':'根据医生建议分时段设置')}
 ${settingRow('large','text','大字模式',db.large?'已开启':'放大文字，方便阅读','<span class="switch '+(db.large?'checked':'')+'"></span>')}
 ${settingRow('install','phone','添加到手机桌面','查看操作方法')}</section></div>
 <div><h3>我的数据</h3><section class="panel">
 ${settingRow('report','export','导出就医报告','Excel、PDF 或微信长图')}
 ${settingRow('backup','download','备份全部记录',db.records.length+' 条测量记录及个人设置')}
 ${settingRow('import','undo','恢复备份','从糖记 JSON 备份导入')}
 </section><p class="hint">记录只存在当前设备的此浏览器中。清除网站数据、更换设备或使用隐私浏览可能造成记录丢失。请定期备份并妥善保管。</p></div>
 </div><section class="panel about"><h2>${icon('info')}关于糖记</h2><p>本应用用于记录和回顾个人自测数据，单位为 mmol/L。统计结果仅反映已录入的读数。请与医生确认个人目标及治疗方案。</p></section>`;
}
function targetForm(){
 show('targets','个人血糖目标',`<form id="goals"><p class="intro">按医生建议填写上下限，单位 mmol/L。留空表示不判断该时段。修改后所有历史记录也会按新目标统计。</p>
 <div class="goalrow headings"><span>测量时段</span><span>下限</span><span>上限</span></div>
 ${slots.map(({id,label})=>`<div class="goalrow"><b>${label}</b>${[0,1].map(i=>`<input type="text" inputmode="decimal" maxlength="5" aria-label="${label}${i?'上限':'下限'}" name="${id}_${i}" value="${db.targets[id]?.[i]??''}" placeholder="—">`).join('')}</div>`).join('')}
 <div class="formactions"><button class="primary">保存目标</button></div></form>`);
}
function saveGoals(form){
 const data=new FormData(form),targets={};
 for(let {id,label} of slots){
  const v=[0,1].map(i=>data.get(id+'_'+i).trim());if(v.every(x=>!x))continue;
  const g=v.map(numberInput);
  if(!g.every(isGlucose)||g[0]>=g[1])return fail(label+'的上下限须同时填写，且下限应小于上限。请填写大于 0 的数值，整数和小数各最多两位。');
  targets[id]=g;
 }
 if(!save({...db,targets}))return;
 closeSheet();render();toast('个人目标已保存');
}
function installHelp(){
 const local=location.protocol==='file:',installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 show('install','添加到手机桌面',`<div class="guide">
 ${local?'<p>当前为本地文件。要安装到桌面，请通过手机浏览器打开在线版。转移记录前先导出备份。</p>':''}
 ${installed?'<p>当前已从主屏幕独立打开。</p>':installEvent?btn('installNow',icon('phone')+'安装糖记','primary full'):''}
 <h3>华为手机</h3><p>在华为浏览器打开在线版，点菜单，选择“添加至桌面”，确认名称后保存。部分版本会创建网页快捷方式。</p>
 <h3>iPhone</h3><p>在 Safari 打开在线版，点“共享”，选择“添加到主屏幕”。如有“作为网页 App 打开”，请开启它。</p>
 <h3>其他安卓手机</h3><p>打开浏览器菜单，选择“安装应用”或“添加到主屏幕”。选项以手机实际显示为准。</p>
 <p class="hint">建议从桌面图标打开后再开始记录。浏览器和桌面应用可能使用不同的本机存储空间。</p></div>`);
}
function privacy(){
 show('privacy','本机存储与备份',`<div class="guide"><p>现有 ${db.records.length} 条记录。糖记将血糖值、备注和目标保存在当前浏览器，无云端同步。</p><p>手机丢失、清理浏览器数据或退出隐私模式都可能使记录丢失。请定期导出 JSON 文件，并保存在私密位置。</p><p>备份文件包含全部健康信息，未加密。更换设备后，可在“设置”中选择“恢复备份”。</p>${btn('backup',icon('download')+'备份全部记录','primary full')}${btn('import','恢复备份','link full')}</div>`);
}
function download(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
}
function backupAll(){
 if(storageError)return fail(storageError);
 const url=URL.createObjectURL(new Blob([JSON.stringify({...db,createdAt:new Date().toISOString()},null,2)],{type:'application/json'}));
 download(url,'糖记_全部备份_'+today()+'.json');setTimeout(()=>URL.revokeObjectURL(url),60000);toast('请在下载中确认并妥善保管备份文件');
}
async function importFile(file){
 if(!file)return;
 try{
  if(file.size>24*1024*1024)throw Error('文件过大，请选择糖记导出的备份。');
  const data=clean(JSON.parse(await file.text()));
  if(data.records.some(r=>r.date>today()))throw Error('备份中含未来日期，请核对设备时间。');
  const keys=new Set(db.records.map(key)),fresh=data.records.filter(r=>!keys.has(key(r))),skip=data.records.length-fresh.length;
  show('merge','确认恢复备份',`<div class="guide"><p>备份包含 ${data.records.length} 条记录和 ${Object.keys(data.targets).length} 个目标。</p><p>将新增 <b>${fresh.length}</b> 条记录。重复的 ${skip} 条保留本机版本。已有的目标设置优先保留。</p>
  ${btn('merge','确认合并','primary full')}${btn('close','取消','link full')}</div>`);
  backup={...db,records:db.records.concat(fresh),targets:{...data.targets,...db.targets},large:db.records.length||db.large?db.large:data.large};
 }catch(e){const msg=e instanceof SyntaxError?'文件无法识别，请选择糖记导出的 JSON 备份。':e.message;show('import','无法导入备份','<p>'+escapeHTML(msg)+'</p>'+btn('import','重新选择','soft full'))}
}
$('#restore').onchange=e=>{const f=e.target.files[0];e.target.value='';importFile(f)};

let reportFiles=[],preset=30,notesIncluded=true;
function openReport(){
 preset=page==='analysis'?range:30;end=page==='settings'?today():day;start=shift(end,1-preset);
 reportForm();
}
function reportForm(){
 reportFiles=[];
 show('report','导出就医报告',`
 ${segments([[7,'近 7 天'],[30,'近 30 天'],[90,'近 90 天']],preset,'preset')}
 <div class="datefields reportdates"><label>开始日期<input id="from" type="date" min="1900-01-01" max="${today()}" value="${start}"></label><label>结束日期<input id="to" type="date" min="1900-01-01" max="${today()}" value="${end}"></label></div>
 <div id="reportinfo" class="intro"></div>
 <label class="checkline"><input id="withNotes" type="checkbox" ${notesIncluded?'checked':''}>包含饮食、用药、运动和身体情况</label>
 <div id="formats">
 ${settingRow('format:xlsx','grid','Excel 表格','汇总、每日统计和测量明细')}
 ${settingRow('format:pdf','file','PDF 报告','适合 A4 打印或发送给医生')}
 ${settingRow('format:png','image','微信长图','保存图片后可通过微信发送')}</div>
 <p class="hint">导出日期范围内的全部时段。报告含个人健康信息，请仅分享给信任的人。</p>
 `);reportInfo();
}
function reportInfo(){
 let valid=isDate(start)&&isDate(end)&&start<=end&&end<=today(),rows=valid?recordsBetween(start,end):[];
 $('#reportinfo').textContent=!valid?'请核对日期，结束日期不能晚于今天。':rows.length?'全部时段 · '+new Set(rows.map(r=>r.date)).size+' 天有记录，共 '+rows.length+' 次测量':'此期间没有记录，请调整日期。';
 for(let b of document.querySelectorAll('#formats button'))b.disabled=!rows.length;
}
async function exportReport(type){
 if(reportBusy)return;
 const includeNotes=$('#withNotes').checked,rows=recordsBetween(start,end).map(r=>includeNotes?{...r}:{...r,food:'',med:'',sport:'',symptom:''});
 reportBusy=true;
 try{
  $('#reportinfo').textContent='正在本机生成报告…';
  for(let b of dialog.querySelectorAll('button,input'))b.disabled=true;
  await new Promise(r=>setTimeout(r,60));
  const result=await window.makeReport(type,{start,end,records:rows,slots,targets:db.targets,demo:false});
  const blobs=Array.isArray(result)?result:[result];
  let links='';
  reportFiles=blobs.map((b,i)=>{
    const name='糖记_'+start+'_'+end+(blobs.length>1?'_'+pad(i+1):'')+'.'+type,url=URL.createObjectURL(b);downloadURLs.push(url);
    links+=`<a href="${url}" download="${name}" class="soft full">${icon('download',19)}${blobs.length>1?'保存第 '+(i+1)+' 张':type==='png'?'保存图片':'重新下载'}</a>${type==='png'?'<img class="reportpreview" src="'+url+'" alt="血糖报告预览，可长按保存">':''}`;
    try{return new File([b],name,{type:b.type})}catch{return {name}}
  });
  let share=false;try{share=!!navigator.canShare?.({files:reportFiles})}catch{}
  show('done','报告已生成',`<p class="intro">${start} 至 ${end} · ${rows.length} 次测量</p><p>${type==='png'?blobs.length>1?'长图已分为 '+blobs.length+' 张，请逐张保存或一起分享。':'已发起下载。也可以长按下方图片保存后发送给医生。':'已发起下载，请查看浏览器的下载列表。'}</p>
  ${share?btn('share',icon('export',20)+'分享报告','primary full'):''}${btn('again','选择其他格式','link full')}${links}`);
  if(blobs.length===1)download(downloadURLs.at(-1),reportFiles[0].name);
 }catch(e){
   reportForm();fail('报告生成失败，请缩短日期范围后重试。'+e.message);
 }finally{reportBusy=false}
}
function go(p){
 page=p;if(p==='home'||p==='analysis'){day=today();month=day.slice(0,7)}
 selectedPoint='';render();window.scrollTo(0,0);
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-act]');if(!button||button.disabled||reportBusy)return;
 let [a,v]=button.dataset.act.split(':');
 switch(a){
 case 'nav':return go(v);
 case 'slot':return openRecord(v);
 case 'new':return openRecord();
 case 'close':return closeSheet();
 case 'delete':$('#confirmDelete').hidden=false;$('#confirmDelete').scrollIntoView({block:'nearest'});return;
 case 'cancelDelete':$('#confirmDelete').hidden=true;return;
 case 'remove':if(lastEntry&&save({...db,records:db.records.filter(r=>key(r)!==key(lastEntry))})){closeSheet();render();toast('记录已删除')}return;
 case 'current':return setDay(today());
 case 'day':return setDay(v);
 case 'pickday':return pickday();
 case 'month':{const d=dateOf(month+'-01');d.setMonth(d.getMonth()+Number(v));return setDay(iso(d).slice(0,7)===today().slice(0,7)?today():iso(d))}
 case 'moretrend':page='analysis';range=7;filter='all';selectedPoint='';window.scrollTo(0,0);break;
 case 'range':range=Number(v);selectedPoint='';break;
 case 'post':post=Number(v);break;
 case 'dot':selectedPoint=v;break;
 case 'plot':{
  const {rows,from}=dataSet(),rect=button.getBoundingClientRect(),ratio=(e.clientX-rect.left)/rect.width,index=Math.round(ratio*(range-1)),want=shift(from,index);
  selectedPoint=rows.reduce((best,r)=>Math.abs(dateOf(want)-dateOf(r.date))<Math.abs(dateOf(want)-dateOf(best))?r.date:best,rows[0].date);break;
 }
 case 'large':if(!save({...db,large:!db.large}))return;break;
 case 'targets':return targetForm();
 case 'privacy':return privacy();
 case 'report':return openReport();
 case 'preset':preset=Number(v);if(!isDate(end)||end>today())end=today();start=shift(end,1-preset);return reportForm();
 case 'format':return exportReport(v);
 case 'again':return reportForm();
 case 'share':try{await navigator.share({files:reportFiles})}catch(err){if(err.name!=='AbortError')fail('当前浏览器无法直接分享，请下载后发送。')}return;
 case 'backup':return backupAll();
 case 'install':return installHelp();
 case 'installNow':if(installEvent){await installEvent.prompt();installEvent=null;closeSheet()}return;
 case 'import':return $('#restore').click();
 case 'merge':if(backup&&save(backup)){closeSheet();render();toast('已合并备份')}return;
 }
 render();
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;
 if(f.id==='entry')saveEntry(f);
 if(f.id==='goals')saveGoals(f);
 if(f.id==='chooseDate')setDay(f.elements.date.value);
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='withNotes')notesIncluded=e.target.checked;
 if(id==='periodSlot'){filter=e.target.value;selectedPoint='';render()}
 if(id==='from'||id==='to'){
  start=$('#from').value;end=$('#to').value;preset=0;
  for(let b of dialog.querySelectorAll('.segments button')){b.classList.remove('selected');b.setAttribute('aria-pressed','false')}
  reportInfo();
 }
 if(whichModal==='record'&&e.target.closest('#entry'))entryHint();
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
addEventListener('appinstalled',()=>{installEvent=null;toast('糖记已添加到桌面')});
function rollover(){
 if(dialog.open||refresh===today())return;
 if(day===refresh&&page!=='history')setDay(today());
 refresh=today();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});
setInterval(rollover,30000);
render();
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
