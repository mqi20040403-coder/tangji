
'use strict';
if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){return this[i<0?this.length+i:i]}});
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
const KEY='tangji.local.v1', blank=()=>({version:1,records:[],exams:[],targets:{},large:false});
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
 db.exams=cleanExams(obj.exams===undefined?[]:obj.exams);db.records.sort(order);db.large=obj.large===true;db.xlarge=db.large&&obj.xlarge===true;return db;
}
let page='home',day=today(),month=day.slice(0,7),range=7,filter='all',post=2,selectedPoint='',timer,refresh=today();
let start,end,whichModal='',lastEntry=null,backup,installEvent,downloadURLs=[],reportBusy=false;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('on'),3400)}
function fail(s){let el=$('#problem');if(!dialog.open||!el)return toast(s);el.textContent=s;el.hidden=false;el.scrollIntoView({block:'nearest'})}
function show(type,title,content,style=''){
 whichModal=type;dialog.className=style;
 dialog.innerHTML=`<div class="sheethead"><h2 id="dialogTitle">${title}</h2>${btn('close',icon('close',25),'round','aria-label="关闭"')}</div><div class="sheetbody"><div role="alert" id="problem" hidden></div>${content}</div>`;
 if(!dialog.open)dialog.showModal();
 document.body.classList.add('locked');dialog.scrollTop=0; if(mobile)nativeUI.secure(type==='password');
}
function closeSheet(){
 if(reportBusy||ioBusy)return;
 session=null;pendingFile=null;if(mobile)nativeUI.discard();if(mobile)nativeUI.secure(false);dialog.close();dialog.innerHTML='';document.body.classList.remove('locked');whichModal='';backup=null;
 if(stale){read();render()}
 for(let url of downloadURLs.splice(0))setTimeout(()=>URL.revokeObjectURL(url),60000);
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!['exam','record','targets','delete'].includes(whichModal)){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSheet()}});
const nav=[['home','home','今日'],['history','calendar','历史'],['analysis','chart','趋势'],['settings','settings','设置']];
function header(){
 $('#top').innerHTML=`<div class="shell topinner">${btn('nav:home','<img src="../icon.svg" width="40" height="40" alt="">糖记','brand','aria-label="糖记首页"')}<nav aria-label="首页导航">${nav.map(([p,i,l])=>btn('nav:'+p,icon(i,22)+l,(p===page||p==='history'&&page==='exams')?'active':'',(p===page||p==='history'&&page==='exams')?'aria-current="page"':'')).join('')}</nav>${btn('report',icon('export',20)+(page==='exams'?'体检长图':'导出报告'),'reportbtn')}</div>`;
 $('#notice').innerHTML=storageError?`<div class="shell error">${storageError}${btn("retry","重试","soft")}</div>`:viewer&&started?`<div class="shell readBanner">只读查看 · ${db.records.length} 条自测 · ${db.exams.length} 年体检${btn("exit","关闭文件","link")}</div>`:'';
}
function render(){
 document.documentElement.classList.toggle('large',db.large);document.documentElement.classList.toggle('xlarge',!!db.xlarge);
 header();
 if(viewer&&!started)return readerHome(); root.innerHTML='<div class="shell">'+({home,history:historyPage,analysis,settings,exams:examPage})[page]()+'</div>';if(page==='exams')for(const chart of root.querySelectorAll('.labScroll'))chart.scrollLeft=chart.scrollWidth;
}
const byDay=d=>db.records.filter(r=>r.date===d);
const recordsBetween=(a,b)=>db.records.filter(r=>r.date>=a&&r.date<=b);
const forGoal=r=>goalStatus(r.value,db.targets[r.slot]);
const badge=r=>forGoal(r)?`<span class="badge ${forGoal(r)}">${statusLabel[forGoal(r)]}</span>`:'';
function home(){
 const list=byDay(day),last=list.at(-1),isToday=day===today(),prefix=isToday?'今天':'当日';
 const label=(day.slice(0,4)!==today().slice(0,4)?day.slice(0,4)+'年':'')+md(day)+'　'+week(day);
 return `<div class="pagetitle"><div class="row datebar"><h1>${viewer?'只读':isToday?'今天':'补记'}</h1>${btn('pickday',label+icon('down',17),'pickdate')}</div>${isToday?btn('privacy',icon('shield',18)+'<span>'+(viewer?'只读查看':'仅保存在本机')+'</span>','local','aria-label="本机存储与备份"'):btn('nav:home','回到今天','link')}</div>
 <div class="dashboard">
 <section class="hero panel">
 <svg class="ribbons" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 550 220"><path fill="#ffbdaf" opacity=".26" d="M0 197Q124 230 323 153T550 48V220H0Z"/><path fill="white" opacity=".38" d="M151 220Q265 148 393 173T550 125V220Z"/><path fill="#ffa8a2" opacity=".22" d="M221 220Q440 197 550 103V220Z"/></svg>
 <div class="friend" aria-hidden="true"><span></span><i></i><b></b><img src="../friend.webp" alt=""></div>
 <div class="herotext"><h2>${icon('drop',23)}最新血糖</h2>
 <div class="latest"><strong>${last?val(last.value):'--'}</strong> mmol/L</div>
 <div class="latestmeta">${last?names[last.slot]+'　'+last.time+badge(last):prefix+'还没有记录'}</div>
 ${viewer?btn('nav:history','查看历史','primary'):btn('new',icon('plus',23)+'记录血糖','primary')}</div></section>
 ${quick(list)}
 <section class="panel smalltrend"><div class="spread"><h2>${icon('chart',24)}近 7 天趋势</h2>${btn('moretrend','查看详情'+icon('right',17),'link')}</div>
 ${miniTrend(day)}</section>
 </div><div id="backupReminder" aria-live="polite">${reminder()}</div>`;
}
function quick(list){
 const filled=Object.fromEntries(list.map(r=>[r.slot,r]));
 function cell(id,extra=false){
  const r=filled[id],status=r?forGoal(r):'',hint=r?statusLabel[status]||r.time:'';
  return btn('slot:'+id,(extra?'<span>'+names[id]+'</span>':'')+(r?`<span class="cellval"><b>${val(r.value)}</b><small>${hint}</small></span>`:icon('plus',extra?20:25)),'cell '+status+(r?' filled':'')+(extra?' extra':''),`aria-label="${names[id]}，${r?val(r.value)+' mmol/L，'+hint+'，编辑':'添加记录'}"`);
 }
 return `<section class="panel quick"><div class="spread"><h2>${icon('book',23)}分时段记录</h2><span class="count">已记录 <b>${list.length}</b> 次</span></div>
 <div class="mealtable"><div class="mealrow labels"><span>mmol/L</span>${phases.map(p=>'<span>'+p+'</span>').join('')}</div>
 ${meals.map(([id,l,img])=>`<div class="mealrow"><div class="mealname"><img width="52" height="52" src="../${img}.svg" alt="">${l}</div>${[0,1,2].map(i=>cell(id+i)).join('')}</div>`).join('')}</div>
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

function cleanExams(list){
 if(!Array.isArray(list)||list.length>8100)throw Error('体检列表格式有误。');
 const years=new Set();
 return list.map(e=>{
  const year=e?.year,date=e?.date??'',note=e?.note??'';
  if(typeof year!=='string'||!/^\d{4}$/.test(year)||year<'1900'||years.has(year))throw Error('请检查体检年份，每年只保存一份体检。');
  if(typeof date!=='string'||date&&(!isDate(date)||!date.startsWith(year+'-')))throw Error('体检日期与年份不符。');
  if(typeof note!=='string'||note.length>500)throw Error('体检备注最多可写 500 字。');
  const r={year,date,note};
  for(const k of ['fasting','a1c'])if(e[k]!=null){
   if(!isGlucose(e[k]))throw Error('体检数值需大于 0、小于 100，最多两位小数。');
   r[k]=e[k];
  }
  if(r.fasting==null&&r.a1c==null)throw Error('请至少填写一项体检数值。');
  years.add(year);return r;
 }).sort((a,b)=>a.year.localeCompare(b.year));
}
function examAhead(r){return r.year>today().slice(0,4)||r.date>today()}
function examInfo(r){
 return (r.date||r.year+' 年')+' · 空腹 '+val(r.fasting)+' mmol/L · 糖化 '+val(r.a1c)+'%'+(r.note?'<small>'+escapeHTML(r.note)+'</small>':'');
}
function examEntry(){
 const n=db.exams.length;
 return btn('toExams',`<span class="examMark">${icon('chart',25)}</span><span><b>历年体检</b><small>空腹血糖与糖化血红蛋白</small></span><span>${n?n+' 年':''}${icon('right',18)}</span>`,'examEntry');
}
function examPlot(k,label,unit,col){
 const rows=db.exams,points=rows.filter(e=>e[k]!=null);
 const newest=points.at(-1);
 if(!newest)return `<section class="panel labPlot"><h2>${label}</h2><p class="hint">暂无此项结果</p></section>`;
 const years=rows.map(r=>Number(r.year)),minY=years[0],maxY=years.at(-1);
 const vals=points.map(r=>r[k]),lo=Math.min(...vals),hi=Math.max(...vals),span=Math.max(hi-lo,1),mid=(hi+lo)/2;
 const w=Math.max(292,(maxY-minY)*48+52),x=y=>maxY===minY?w/2:27+(y-minY)*(w-54)/(maxY-minY),y=v=>75-(v-mid)*76/span;
 let paths='',dots='';
 rows.forEach((r,i)=>{
  const px=x(Number(r.year)),v=r[k],p=rows[i-1];
  dots+=`<text x="${px}" y="149" fill="#565b69" font-size="15">${r.year}</text>`;
  if(v==null){dots+=`<text x="${px}" y="78" fill="#727381">—</text>`;return}
  const py=y(v);
  if(p&&p[k]!=null&&+p.year===+r.year-1)paths+=`<path d="M${x(+p.year)} ${y(p[k])}L${px} ${py}" stroke="${col}" stroke-width="3" fill="none"/>`;
  dots+=`<circle cx="${px}" cy="${py}" r="5" fill="${col}" stroke="white" stroke-width="1.6"/><text x="${px}" y="${py-13}" fill="#242734" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round" font-size="17" font-weight="600">${val(v)}</text>`;
 });
 return `<section class="panel labPlot"><h2>${label}</h2><p><strong style="color:${col}">${val(newest[k])}</strong> ${unit}　${newest.year} 年</p><div class="labScroll" tabindex="0"><svg width="${maxY-minY<=5?'100%':w}" viewBox="0 0 ${w} 158" text-anchor="middle" role="img" aria-label="${label}历年趋势，详见下方逐年记录">${[36,75,114].map(t=>`<path d="M0 ${t}H${w}" stroke="#e9e9ed" stroke-dasharray="4 4"/>`).join('')}${paths}${dots}</svg></div></section>`;
}
function examPage(){
 const rows=db.exams, n=rows.length;
 const head=`<div class="examBar">${btn('nav:history',icon('left',17)+'返回历史','link')}${!viewer?btn('examEdit',icon('plus',20)+'新增体检','primary'):''}</div><div class="pagetitle"><h1>历年体检</h1>${n?'<span>共 '+n+' 年</span>':''}</div><p class="examIntro">每年一份，不计入日常自测统计。</p>`;
 if(!n)return head+`<section class="panel examEmpty">${icon('chart',44)}<h2>还没有体检记录</h2><p>有年份就可以记录，空腹血糖和糖化血红蛋白可只填一项。</p>${viewer?'':btn('examEdit','手动录入','primary full')+btn('import','导入体检备份','soft full')}</section>`;
 return head+`<div class="labGrid">${examPlot('fasting','空腹血糖','mmol/L','#007c75')}${examPlot('a1c','糖化血红蛋白','%','#be354f')}</div><div class="examBar"><h2>逐年记录</h2>${btn('examImage',icon('export',19)+'导出长图','link')}</div>
 <section class="panel labList"><div class="labRow labLabels"><span>年份</span><span>空腹<small>mmol/L</small></span><span>糖化<small>HbA1c %</small></span>${viewer?'':'<span></span>'}</div>
 ${rows.slice().reverse().map(e=>`<div class="labItem"><div class="labRow"><span>${e.year}${e.date?'<small>'+md(e.date)+'</small>':''}</span><b>${val(e.fasting)}</b><b>${val(e.a1c)}</b>${viewer?'':btn('examEdit:'+e.year,'编辑','link','aria-label="编辑 '+e.year+' 年体检"')}</div>${e.note?'<p>'+escapeHTML(e.note)+'</p>':''}</div>`).join('')}</section>
 <p class="hint">${+rows.at(-1).year-rows[0].year>5?'横向滑动可查看更多年份。':''}缺项用「—」表示。导出的长图只含年份、日期和数值。</p>${viewer?'':btn('import','导入体检备份','soft full')}`;
}
function editExam(year){
 if(viewer)return;
 const e=db.exams.find(r=>r.year===year)||{};
 show('exam',(year?'编辑体检':'新增体检'),`<form id="examForm" data-before="${year||''}" novalidate>
 <label>体检年份<input inputmode="numeric" maxlength="4" name="year" placeholder="四位年份" value="${e.year||(!db.exams.some(r=>r.year===today().slice(0,4))?today().slice(0,4):'')}"></label>
 <p class="hint">按体检单填写，以下两项至少填一项。</p>
 <label>空腹血糖（mmol/L）<input name="fasting" inputmode="decimal" maxlength="12" value="${e.fasting??''}" placeholder="未测可留空"></label>
 <label>糖化血红蛋白（%）<input name="a1c" inputmode="decimal" maxlength="12" value="${e.a1c??''}" placeholder="未测可留空"></label>
 <label>体检日期（选填）<input type="date" name="examDate" max="${today()}" value="${e.date||''}"></label>
 <label>备注（选填）<textarea maxlength="500" rows="2" name="examNote">${escapeHTML(e.note)}</textarea></label>
 <button class="primary full" type="submit">保存体检</button>${year?btn('examRemove:'+year,'删除这年体检','link full'):''}</form>`);
}
function saveExam(f){
 if(viewer)return;
 const values=new FormData(f), before=f.dataset.before;
 const r={year:values.get('year').trim(),date:values.get('examDate'),note:values.get('examNote').trim()};
 if(!/^\d{4}$/.test(r.year)||r.year<'1900'||examAhead(r))return fail('请填写 1900 年至今年的年份，日期不能晚于今天。');
 if(r.year!==before&&db.exams.some(e=>e.year===r.year))return fail('该年份已有体检，请回到逐年记录中点「编辑」。');
 for(const k of ['fasting','a1c'])if(values.get(k).trim())r[k]=numberInput(values.get(k));
 if(save({...db,exams:db.exams.filter(e=>e.year!==before).concat(r)})){closeSheet();go('exams');toast(r.year+' 年体检已保存')}
}
async function examImage(){
 if(!db.exams.length||reportBusy)return;
 reportBusy=true;
 try{
  const rows=db.exams,images=[];
  for(let j=0;j<rows.length;j+=18){
   const list=rows.slice(j,j+18),c=document.createElement('canvas');c.width=1080;c.height=395+list.length*100;
   const ctx=c.getContext('2d');ctx.fillStyle='#f6f6f9';ctx.fillRect(0,0,c.width,c.height);
   const line=(s,x,y,size,color='#242734',bold=false)=>{ctx.font=(bold?'bold ':'')+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(s,x,y)};
   line('糖记  /  历年体检',56,92,54,'#c32743',true);
   line('体检报告摘录    ·    共 '+rows.length+' 年',58,162,34,'#555965');
   ctx.fillStyle='#fff';ctx.fillRect(36,204,1008,93+100*list.length);
   line('体检时间',62,265,33);line('空腹血糖 (mmol/L)',375,265,32,'#007c75');line('糖化血红蛋白 (%)',742,265,32,'#be354f');
   list.forEach((r,i)=>{const t=364+100*i;ctx.fillStyle='#ededf2';ctx.fillRect(60,t-68,960,2);line(r.date||r.year+' 年',62,t,39);line(val(r.fasting),450,t,47,'#007c75',true);line(val(r.a1c),830,t,47,'#be354f',true)});
   line('—  表示未填      ·      数值请以原始体检单为准',58,c.height-36,30,'#555965');
   images.push(await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error()),'image/png')));
  }
  await deliver(images,'png',rows,true);
 }catch(e){toast('未能生成体检长图，请检查手机空间并重试。')}finally{reportBusy=false}
}

function historyPage(){
 const first=month+'-01',d=dateOf(first),offset=(d.getDay()+6)%7,num=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
 const monthRows=db.records.filter(r=>r.date.startsWith(month)&&(historySlot==="all"||r.slot===historySlot)),dates=new Set(monthRows.map(r=>r.date));
 const list=byDay(day).filter(r=>historySlot==='all'||r.slot===historySlot);
 return `<div class="pagetitle"><h1>历史记录</h1>${btn('current','回到今天','link')}</div>${examEntry()}<div class="historyFilter"><span class="selectwrap"><select id="historySlot" aria-label="按时段查询历史记录">${options(historySlot,true)}</select>${icon('down',16)}</span>${historySlot!=='all'?'<span>最近记录在前</span>':''}</div>${historySlot!=='all'?historyRows():''}<div class="split">
 <section class="panel calendarbox"><div class="spread">${btn('month:-1',icon('left'),'round','aria-label="上个月" '+(month==='1900-01'?'disabled':''))}
 ${btn('pickday',month.slice(0,4)+'年'+Number(month.slice(5))+'月'+icon('down',18),'monthtitle')}
 ${btn('month:1',icon('right'),'round','aria-label="下个月" '+(month>=today().slice(0,7)?'disabled':''))}</div>
 <div class="calendargrid">${[...'一二三四五六日'].map(l=>'<span>'+l+'</span>').join('')}${'<i></i>'.repeat(offset)}
 ${Array.from({length:num},(_,i)=>{let s=month+'-'+pad(i+1);return btn('day:'+s,i+1,(s===day?'chosen ':'')+(dates.has(s)?'marked ':'')+(s===today()?'today':''),`aria-label="${md(s)}${dates.has(s)?' 有记录':''}" ${s>today()?'disabled':''}`)}).join('')}</div>
 <p class="hint">本月有 ${dates.size} 天记录，共 ${monthRows.length} 次。圆点表示有记录。</p></section>
 <section class="panel historylist"><div class="spread"><h2>${md(day)} <small>${week(day)}</small></h2>${viewer?'':btn('new',icon('plus',20)+(day===today()?'记录':'补记'),'soft')}</div>
 ${list.map(r=>`<button type="button" data-act="slot:${r.slot}" class="historyitem"><span class="spread"><span>${names[r.slot]} <small>${r.time}</small></span><span class="row">${badge(r)}<b>${val(r.value)}</b>${icon('right',18)}</span></span>${Object.entries(notes).filter(([f])=>r[f]).map(([f,label])=>`<span class="noteline">${label}　${escapeHTML(r[f])}</span>`).join('')}</button>`).join('')||'<div class="empty">这一天还没有记录</div>'}
 ${list.length?'<p class="hint">单位 mmol/L · 点击记录可查看详情</p>':''}</section></div>`;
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
 closeSheet();render();toast('已存本机 · '+names[f.slot]+' '+val(f.value)+' mmol/L');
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
let historySlot='all',recentN=12,pendingFile=null;
function historyRows(){
 const matches=db.records.filter(r=>r.slot===historySlot).reverse();
 return `<section class="panel historylist recent"><h2>${names[historySlot]}　<small>共 ${matches.length} 条</small></h2>${matches.slice(0,recentN).map((r,i)=>btn('selectRow:'+r.date,'<span>'+r.date+'　'+r.time+'</span><b>'+val(r.value)+'</b>','historyitem searchrow')).join('')||'<p class="hint">该时段还没有记录</p>'}
 ${matches.length>recentN?btn('recentMore','查看更多','soft full'):''}</section>`
}
function settings(){
 const c=statusInfo();
 return `<div class="pagetitle"><h1>设置</h1></div><div class="split">
 <div><h3>个人偏好</h3><section class="panel">
 ${settingRow('targets','target','个人血糖目标',Object.keys(db.targets).length?'已设置 '+Object.keys(db.targets).length+' 个时段':'根据医生建议分时段设置')}
 ${settingRow('font','text','大字模式',db.xlarge?'特大字':db.large?'大字':'标准字')}</section>
 ${viewer?settingRow('exit','undo','关闭文件','清除本次只读内容'):''}</div>
 <div><h3>我的数据</h3><section class="panel">
 ${settingRow('toExams','chart','历年体检','空腹血糖与糖化血红蛋白')}
 ${settingRow('report','export','导出就医报告','Excel、PDF 或微信长图')}
 ${viewer?'':settingRow('vault','shield','备份与换机','<span id="backupLabel">'+statusText(c)+'</span>')+settingRow('webIn','phone','从糖记网页版迁移','导入全部历史记录和设置')+settingRow('import','undo','恢复备份','查看或合并加密及旧版 JSON')+settingRow('check','check','本机检查','查看记录数与备份状态')}
 </section><p class="hint">${viewer?'本次内容仅在此页查看，不会写入浏览器记录。':'记录只在本机。换手机、清除应用数据或卸载前，请在另一台设备保存并核验加密备份。'}</p></div></div>
 <section class="panel about"><h2>${icon('info')}关于糖记 <small>2.1.0</small></h2><p>用于记录和回顾个人自测血糖和历年体检。血糖单位 mmol/L，糖化血红蛋白单位 %。统计仅反映已录入的读数，请与医生确认个人目标和治疗方案。</p></section>`;
}
function fontPanel(){
 show('font','选择字号',['标准字','大字','特大字'].map((s,i)=>btn('size:'+i,s+(i===(db.xlarge?2:db.large?1:0)?'　✓':''),'soft full','style="font-size:'+(18+2*i)+'px"')).join(''));
}
function showRecord(slot){
 if(!viewer)return openRecord(slot);
 const r=db.records.find(r=>r.slot===slot&&r.date===day);if(!r)return toast('该时段未记录');
 show('detail',day,'<div class="conflict">'+describe(r)+'</div>');
}
function checkup(){
 const s=statusInfo();show('check','本机检查',`<div class="vaultstatus"><strong>糖记 2.1.0</strong><p>本机共 ${db.records.length} 条自测 · ${db.exams.length} 年体检</p><p>个人目标 ${Object.keys(db.targets).length} 项</p><p>自动备份　${statusText(s)}</p><p>上次手动核验　${escapeHTML(s.manual||'暂无')}</p></div><p>请在「历史」检查最早和最近的记录，并用「恢复备份」预览一次最近的文件。仅预览不会重复导入。</p>${btn('import','打开备份文件','soft full')}`);
}

'use strict';
const mobile=false, viewer=!mobile;
const nativeUI=window.Tangji;
let db,revision=0,storageError='',stale=false,started=false,session=null,ioBusy=false;
function read(){
 try{
  if(viewer){db=blank();return}
  const r=JSON.parse(nativeUI.snapshot()); if(!r)throw Error();
  db=clean(r.data);revision=r.rev;started=r.ready;storageError='';
 }catch{db=blank();storageError='无法读取本机记录。请保留应用和数据，检查手机空间后重试。'}
}
function save(next,migrating=false){
 if(viewer)return false;
 try{
  if(storageError)throw Error(storageError);
  const normal=clean(next);
  const res=JSON.parse(nativeUI.write(JSON.stringify(normal),revision,migrating));
  if(!res.ok)throw Error(res.error||'保存失败，旧记录已保留');
  revision=res.rev;db=normal;started=true;
  return true;
 }catch(e){fail(e.message||'保存失败，请核对输入和本机空间');return false}
}
function welcome(){
 show('welcome','欢迎使用糖记',`<div class="welcome"><img src="../friend.webp" alt=""><b>把以前的记录带过来</b><p>如果一直在网页上记血糖，请先用原浏览器导出加密备份。验证版的示例不会带入。</p></div>
 ${btn('webIn','从糖记网页版迁移','primary full')}${btn('import','从其他设备恢复备份','soft full')}${btn('start','首次使用，直接开始','link full')}
 <p class="hint">只在本机处理，无需登录。以后也可以在「设置」中迁移。</p>`);
}
function guide(){
 show('guide','从网页版迁移',`<div class="how"><p>1　用原来记血糖的浏览器打开糖记，确认最新一条记录和总数。</p><p>2　打开「设置」→「备份与换机」→「设置加密备份」→「只下载这一份」。已经开启备份时可用「立即备份」或「单独下载一份加密备份」。</p><p>3　记好密码，选回刚下载的文件核验。再回到这里，选择同一份 .json 文件。</p></div>${btn('import','选择网页版备份','primary full')}<p class="hint">请勿选择 Tangji_Test 文件、就医报告或他人的记录。暂时保留原浏览器和原始备份。</p>`);
}
function describe(r){
 return escapeHTML(names[r.slot]+'　'+r.time+'　'+val(r.value))+' mmol/L'+Object.entries(notes).filter(([f])=>r[f]).map(([f,l])=>'<small>'+l+'　'+escapeHTML(r[f])+'</small>').join('');
}
function incoming(raw){
 if(raw.testData||raw.source==='tangji-android-pilot')throw Error('这是验证版的测试文件，请选择正式记录。');
 const data=clean(raw), rows=data.records,first=rows[0],last=rows.at(-1);
 if(!rows.length&&!data.exams.length&&!Object.keys(data.targets).length)throw Error('这份备份没有记录或目标，请回到原浏览器核对。');
 const summary=`<div class="vaultstatus"><strong>${data.exams.length?'自测 '+rows.length+' 条 · 体检 '+data.exams.length+' 年':'共 '+rows.length+' 条记录'}</strong>
 <p>${first?first.date+' 至 '+last.date:data.exams.length?'体检结果单独保存，不计入自测。':'仅含个人设置'}</p>
 <p>含备注 ${rows.filter(r=>Object.keys(notes).some(f=>r[f])).length} 条 · 目标 ${Object.keys(data.targets).length} 项 · ${data.xlarge?'特大字':data.large?'大字':'标准字'}</p>
 ${last?'<p>最近一条　'+last.date+' '+escapeHTML(names[last.slot])+' '+last.time+'　'+val(last.value)+' mmol/L</p>':''}${data.exams.map(e=>'<p class="labPreview">'+examInfo(e)+'</p>').join('')}</div>`;
 if(viewer){session={data};show('verify','请核对记录',summary+btn('readOnly','只读打开记录','primary full')+'<p class="hint">退出或刷新即关闭，不写入网页版的本机记录。</p>');return}
 const mine=new Map(db.records.map(r=>[key(r),r])),diff=[],extra=[];
 for(const r of rows){const m=mine.get(key(r));if(!m)extra.push(r);else if(JSON.stringify(m)!==JSON.stringify(r))diff.push([m,r])}
 const oldYears=new Map(db.exams.map(e=>[e.year,e])),addedLabs=[],labDiff=[];
 for(const r of data.exams){
  const m=oldYears.get(r.year);
  if(!m)addedLabs.push(r);else if(JSON.stringify(m)!==JSON.stringify(r))labDiff.push([m,r]);
 }
 session={data,extra,diff,addedLabs,labDiff};
 const ahead=last&&last.date>today()||data.exams.some(examAhead);
 const goals=Object.keys(data.targets).filter(k=>!db.targets[k]).length;
 const conflicts=diff.map(([a,b],i)=>`<div class="conflict"><b>${a.date} · ${names[a.slot]}</b><div>手机　${describe(a)}</div><div>文件　${describe(b)}</div><label class="checkline"><input type="checkbox" data-take="${i}">改用这条文件记录</label></div>`).join('');
 const same=rows.length-extra.length-diff.length;
 const allow=!ahead&&(extra.length||goals||diff.length||addedLabs.length||labDiff.length||!revision);
 show('preview','核对历史记录',summary+`<p>自测新增 ${extra.length} 条，相同 ${same} 条，差异 ${diff.length} 条。新增目标 ${goals} 项。</p>
 ${data.exams.length?'<p>体检新增 '+addedLabs.length+' 年，相同 '+(data.exams.length-addedLabs.length-labDiff.length)+' 年，差异 '+labDiff.length+' 年。</p>':''}
 ${labDiff.map(([m,r],i)=>'<div class="conflict"><b>'+r.year+' 年体检 · 默认保留手机记录</b><div>手机　'+examInfo(m)+'</div><div>文件　'+examInfo(r)+'</div><label class="checkline"><input type="checkbox" data-exam-take="'+i+'">改用文件中的该年体检</label></div>').join('')}
 ${diff.length?'<p class="caution">默认保留手机记录。逐条勾选需要替换的内容，建议先导出本机备份。</p>'+conflicts:''}
 ${rows.some(r=>r.food==='模拟记录')?'<p class="caution">发现备注为“模拟记录”的条目，请先确认原文件中没有误录的示例。</p>':''}
 ${ahead?'<p class="caution">含未来日期，仅可查看，请先核对手机日期。</p>':''}
 ${allow?btn('review','核对导入结果','primary full'):!ahead?'<p>没有需要新增的内容。</p>':''}
 ${rows.length?btn('peek:0','仅查看文件中的记录','soft full'):''}
 <p class="hint">已有目标和字号优先。文件中缺少的记录不会从手机删除。</p>`);
}
function peek(offset){
 const list=session.data.records.slice().reverse();
 show('peek','只读查看',list.slice(offset,offset+20).map(r=>'<div class="conflict"><b>'+r.date+'</b><div>'+describe(r)+'</div></div>').join('')+
 (offset>0?btn('peek:'+(offset-20),'更新的记录','soft full'):'')+(list.length>offset+20?btn('peek:'+(offset+20),'更早的记录','soft full'):'')+btn('close','退出查看','primary full'));
}
function review(){
 if(!session)return;
 const {data,extra,diff,addedLabs,labDiff}=session;
 const switched=new Map(Array.from(dialog.querySelectorAll('[data-exam-take]:checked'),el=>{const r=labDiff[+el.dataset.examTake][1];return [r.year,r]}));
 const exams=db.exams.map(r=>switched.get(r.year)||r).concat(addedLabs);
 const replace=new Map(Array.from(dialog.querySelectorAll('[data-take]:checked'),el=>{const r=diff[+el.dataset.take][1];return [key(r),r]}));
 const rows=db.records.map(r=>replace.get(key(r))||r).concat(extra);
 const useOld=revision>0&&(db.records.length>0||Object.keys(db.targets).length>0||db.large||!data.records.length);
 session.result={...data,exams,targets:{...data.targets,...db.targets},records:rows,large:useOld?db.large:data.large,xlarge:useOld?db.xlarge:data.xlarge};
 show('confirm','确认导入',`<div class="vaultstatus"><strong>导入后共 ${rows.length} 条自测</strong><p>新增 ${extra.length} 条 · 替换 ${replace.size} 条 · 保留本机 ${db.records.length-replace.size} 条</p>${exams.length?'<p>体检共 '+exams.length+' 年 · 新增 '+addedLabs.length+' 年 · 替换 '+switched.size+' 年</p>':''}</div>
 <p>请确认文件属于本人，记录总数与预期相符。保存前会逐条核验。</p>${btn('commit','确认导入','primary full')}${btn('close','取消','link full')}`);
}
function commit(){
 if(!session||!session.result||!save(session.result,true))return;
 const n=db.records.length,hasLabs=session.data.exams.length>0;session=null;go('home');
 show('success','迁移完成',`<div class="vaultstatus"><strong>${hasLabs?'已核对 '+db.exams.length+' 年体检 · '+n+' 条自测':'已写入并核对 '+n+' 条记录'}</strong><p>体检记录与日常血糖分开保存。</p></div><p>请到「历史」核对记录，并保留原始备份。</p>`+
 (statusInfo().auto?btn('vault','查看备份状态','primary full'):btn('tree','开启自动备份','primary full'))+(hasLabs?btn('afterExams','查看历年体检','soft full'):btn('goHistory','核对历史记录','soft full')));
}

function plot(rows,to,n,mini=false){
 let points=[],buckets={};
 for(let r of rows)(buckets[r.date]||(buckets[r.date]=[])).push(r);
 const first=shift(to,1-n);
 for(const d of Object.keys(buckets).sort()){const rs=buckets[d],i=diffDays(first,d);points.push({i,d,v:avg(rs),count:rs.length})}
 const goal=mini?null:db.targets[filter];
 const values=points.map(p=>p.v).concat(goal||[]);
 const top=Math.max(...values),bottom=Math.min(...values);
 const step=Math.max(1,Math.ceil((top-bottom+1)/4)),low=Math.max(0,Math.floor((bottom+top-4*step)/2)),high=low+4*step;
 const y=v=>100*(high-v)/(high-low),x=i=>n===1?50:100*i/(n-1);
 const chosen=points.find(p=>p.d===selectedPoint)||points.at(-1);
 const ticks=Array.from({length:n<=7?n:5},(_,i)=>Math.round(i*(n-1)/(n<=7?Math.max(1,n-1):4)));
 const lines=points.map((p,i)=>{const prev=points[i-1];return !prev?'':`<line x1="${x(prev.i)}%" x2="${x(p.i)}%" y1="${y(prev.v)}%" y2="${y(p.v)}%" stroke="#f34b61" stroke-width="3" ${p.i-prev.i>1?'stroke-dasharray="4 6" stroke-opacity=".5"':''}/>`}).join('');
 const labels=points.slice(-90).map(p=>`${md(p.d)} ${fmt(p.v)}`).join('，');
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
function stats(rows){

 const values=rows.map(r=>r.value),eligible=rows.filter(forGoal),inside=eligible.filter(r=>forGoal(r)==='within').length;

 const count=eligible.length,days=new Set(rows.map(r=>r.date)).size;
 const pct=count?fmt(inside*100/count)+'%':'—';
 return `<div class="metrics">${[['平均血糖',fmt(avg(rows)),'mmol/L'],['最低 / 最高',rows.length?val(Math.min(...values))+' / '+val(Math.max(...values)):'—','mmol/L'],['记录次数',rows.length,days+' / '+range+' 天有记录'],['目标内占比',pct,count?inside+' / '+count+' 次':'无适用目标']].map(([name,value,u])=>`<div><span>${name}</span><strong>${value}</strong><small>${u}</small></div>`).join('')}</div>`;
}
function analysis(){
 const extrema=f=>{const v=f(...rows.map(r=>r.value)),r=rows.find(r=>r.value===v);return r.date+' '+names[r.slot]+' '+r.time};
 const {from,all,rows}=dataSet(),goal=db.targets[filter],grouped=new Map(all.map(r=>[key(r),r]));
 return `<div class="pagetitle"><h1>趋势分析</h1>${btn('interval','截至 '+md(day)+icon('down',16),'pickdate')}</div>
 <div class="spread filters">${segments([[7,'近 7 天'],[30,'近 30 天'],[90,'近 90 天']],range,'range')}<span class="selectwrap"><select id="periodSlot" aria-label="筛选测量时段">${options(filter,true)}</select>${icon('down',16)}</span></div>
 <div class="rangeLine">${btn("interval",icon("calendar",18)+" 自定义日期　"+short(from)+" – "+short(day),"link")}</div><div class="analysisgrid"><section class="panel graphcard"><div class="spread"><h2>${icon('chart')}${filter==='all'?'每日平均血糖':names[filter]}</h2><small>mmol/L</small></div>
 ${rows.length?plot(rows,day,range):'<div class="empty">所选时间内还没有'+(filter==='all'?'':names[filter])+'记录</div>'}
 <p class="hint">${goal?'绿色区域为目标范围 '+val(goal[0])+'–'+val(goal[1])+' mmol/L。':''}${rows.length?((new Set(rows.map(r=>r.date)).size<range?'虚线跨过未记录的日期。':'')+'点选图表可查看读数。'):''}</p>
 </section>
 <section class="panel summarycard"><div class="spread"><h2>${icon('bars')}${range===7?'近 7 天周报':range===30?'近 30 天月报':range===90?'近 90 天总结':range+' 天总结'}</h2><small>${short(from)} – ${short(day)}</small></div>
 ${stats(rows)}<p class="hint">${rows.length?`最低值　${extrema(Math.min)}<br>最高值　${extrema(Math.max)}<br>`:''}按所选时段的每次读数统计。目标内占比只计算已设置目标的记录，含上下限。</p>${btn('targets',icon('target',18)+'设置个人目标','link')}</section>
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


function diffDays(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000)}
function interval(){
 show('interval','自定义日期',`<form id="interval"><label>开始日期<input type="date" required name="a" min="1900-01-01" max="${today()}" value="${shift(day,1-range)}"></label><label>结束日期<input type="date" required name="b" min="1900-01-01" max="${today()}" value="${day}"></label><button class="primary full">查看趋势</button></form>`);
}
function useInterval(f){
 const a=f.elements.a.value,b=f.elements.b.value;
 if(!isDate(a)||!isDate(b)||b<a||b>today())return fail('请核对起止日期');
 range=1+diffDays(a,b);setDay(b);
}
function download(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
}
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
async function deliver(result,type,rows,annual=false){
 const prefix=annual?'糖记体检_'+rows[0].year+'_'+rows.at(-1).year:'糖记_'+start+'_'+end;
 const caption=annual?'历年体检 · '+rows.length+' 年':start+' 至 '+end+' · '+rows.length+' 次测量';
  const blobs=Array.isArray(result)?result:[result];
  if(mobile){
   nativeUI.resetReports();let list='';
   for(let i=0;i<blobs.length;i++){
    const name=prefix+(blobs.length>1?'_'+pad(i+1):'')+'.'+type;
    if(!nativeUI.beginReport(name))throw Error('无法创建文件，请检查手机空间');
    const blob=blobs[i];
    for(let k=0;k<blob.size;k+=98304){
      const data=new Uint8Array(await blob.slice(k,k+98304).arrayBuffer());
      let text='';for(let z=0;z<data.length;z+=8192)text+=String.fromCharCode(...data.subarray(z,z+8192));
      if(!nativeUI.chunk(btoa(text)))throw Error('请检查可用空间');
    }
    if(!nativeUI.endReport())throw Error('文件生成失败');
    list+=btn('savePart:'+i,icon('download')+(blobs.length>1?'保存第 '+(i+1)+' 张':'保存到手机'),'soft full');
    if(type==='png'){const url=URL.createObjectURL(blob);downloadURLs.push(url);list+='<img class="reportpreview" alt="报告预览" src="'+url+'">'}
   }
   show('done','报告已生成','<p>'+caption+(blobs.length>1?' · '+blobs.length+' 张图片':'')+'</p><p class="hint">报告含个人健康信息，仅发送给信任的人。分享面板没有微信时，请先保存，再从微信发送。</p>'+btn('sendReport',icon('export')+'分享报告','primary full')+(annual?'':btn('again','选择其他格式','link full'))+'<p class="vaultstatus" role="status" id="saveResult" hidden></p>'+list);
   return;
  }
  let links='';
  reportFiles=blobs.map((b,i)=>{
    const name=prefix+(blobs.length>1?'_'+pad(i+1):'')+'.'+type,url=URL.createObjectURL(b);downloadURLs.push(url);
    links+=`<a href="${url}" download="${name}" class="soft full">${icon('download',19)}${blobs.length>1?'保存第 '+(i+1)+' 张':type==='png'?'保存图片':'重新下载'}</a>${type==='png'?'<img class="reportpreview" src="'+url+'" alt="血糖报告预览，可长按保存">':''}`;
    try{return new File([b],name,{type:b.type})}catch{return {name}}
  });
  let share=false;try{share=!!navigator.canShare?.({files:reportFiles})}catch{}
  show('done','报告已生成',`<p class="intro">${caption}</p><p>${type==='png'?blobs.length>1?'长图已分为 '+blobs.length+' 张，请逐张保存或一起分享。':'已发起下载。也可以长按下方图片保存后发送给医生。':'已发起下载，请查看浏览器的下载列表。'}</p>
  ${share?btn('share',icon('export',20)+'分享报告','primary full'):''}${(annual?'':btn('again','选择其他格式','link full'))}${links}`);
  if(blobs.length===1)download(downloadURLs.at(-1),reportFiles[0].name);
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
  await deliver(result,type,rows);
 }catch(e){
   reportForm();fail('报告生成失败，请缩短日期范围后重试。'+e.message);
 }finally{reportBusy=false}
}

 const META='tangji.backup.status.v1', FORMAT='tangji.encrypted.v1';
 const enc=new TextEncoder(), utf8=new TextDecoder('utf-8',{fatal:true});
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
 const limit=24*1024*1024;
 const b64=bytes=>{
  let s='';
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
 };
 function un64(s,length){
  if(typeof s!=='string'||s.length>limit||(length&&s.length!==4*Math.ceil(length/3)))throw Error();
  const raw=atob(s);
  if(length&&raw.length!==length)throw Error();
  const out=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
  return out;
 }
 const now=()=>new Date().toISOString();
 const errorMessage='未能打开文件。请核对备份密码，或选择另一份完整的糖记备份。';
 async function derive(pass,salt){
  const source=await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},source,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function decrypt(doc,secret){
  try{
   if(doc.format!==FORMAT)throw Error();
   const salt=un64(doc.salt,16),iv=un64(doc.iv,12),cipher=un64(doc.data);
   const k=typeof secret==='string'?await derive(secret,salt):secret;
   const result=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(FORMAT)},k,cipher);
   return JSON.parse(utf8.decode(result));
  }catch{throw Error(errorMessage)}
 }

function statusInfo(){try{return mobile?JSON.parse(nativeUI.status()):{}}catch{return {}}}
function statusText(s){
 if(!s.auto)return '未开启自动备份';
 if(s.pending)return '正在备份…';
 return s.ok?'已核验 · '+escapeHTML(s.at):'本机已保存，备份待重试';
}
function reminder(){
 if(viewer)return '';
 const s=statusInfo();
 if(!s.auto&&!db.records.length&&!db.exams.length)return '';
 return btn('vault',icon('shield')+'<span>'+statusText(s)+'<small>'+(s.auto?(s.ok?'记录与备份一致':'查看备份状态'):'选择本机文件夹，保存后自动备份')+'</small></span>'+icon('right'),'vaultline '+(s.ok?'ok':s.auto&&!s.pending?'attention':''));
}
function refreshStatus(){
 if(!mobile)return;
 if($('#backupReminder'))$('#backupReminder').innerHTML=reminder();
 for(let sel of ['#backupLabel','#autoLabel'])if($(sel))$(sel).textContent=statusText(statusInfo());
}
function hub(){
 const s=statusInfo();
 show('hub','备份与换机',`<div class="vaultGuide">
 <div class="vaultstatus"><strong id="autoLabel">${statusText(s)}</strong><p>本机 ${db.records.length} 条自测 · ${db.exams.length} 年体检 · 手动核验 ${escapeHTML(s.manual||'暂无')}</p></div>
 ${s.auto?btn('retryAuto','立即备份并核验','primary full'):btn('tree','开启自动备份','primary full')}
 ${btn('exportFile','导出加密文件','soft full')}
 ${btn('import','打开、核验或恢复备份','soft full')}
 <p>自动备份只写入你选择的本机专用文件夹。每次修改后写入并读回核验，保留最近两份、最近 30 个有更新日的末份及每月末份。同一份文件可以同时满足多项。</p>
 ${s.auto?btn('stopAuto','停用或更改自动备份','link full'):'<p>第一次使用，请先新建一个专用空文件夹，例如「糖记备份」。权限不可用时请手动导出。</p>'}
 <details><summary>旧版明文备份</summary><p>仅用于旧设备兼容。文件含全部血糖、体检、备注及设置，任何拿到文件的人都能阅读。</p>${btn('legacy','导出旧版明文 JSON','link full')}</details>
 <p>换机请先把已核验的加密文件另存到其他设备。请单独保管密码，遗失后无法找回。手动导出文件由你管理。</p></div>`);
}
function busy(on,msg){
 ioBusy=on;
 let x=$('#wait');
 if(!on){if(x)x.remove();return}
 if(!x){x=document.createElement('div');x.id='wait';x.setAttribute('role','status');(dialog.open?$('.sheetbody'):document.body).appendChild(x)}
 x.textContent=msg||'正在核验，请稍候…';
}
function pick(type,index=0){
 if(type==='open'&&viewer)return $('#restore').click();
 busy(true,'请在文件管理中选择本机位置…');
 nativeUI.pick(type,index);
}
function password(mode){
 const open=mode==='open';
 show('password',open?'打开加密备份':'设置备份密码',`<form id="password" class="vaultGuide" autocomplete="off" data-mode="${mode}">
 <p>${open?'输入导出这份文件时设置的密码，先核对内容。':'请设置至少 10 个字符的密码，并单独记好。遗失后无法找回。'}</p>
 ${mode==='tree'?'<p>请只授权本机专用文件夹。以后保存记录时无需再输密码。</p>':''}
 <label>备份密码<input type="password" name="secret" maxlength="128" required autocomplete="off"></label>
 ${open?'':'<label>再次输入密码<input name="again" type="password" maxlength="128" required autocomplete="new-password"></label>'}
 <button class="primary full">${open?'解密并预览':mode==='tree'?'开启并核验':'保存并核验'}</button>
 ${mode==='export'?'<p>请等待核验成功。取消可能留下空文件。</p>':''}</form>`);
}
async function submitPassword(f){
 if(ioBusy)return;
 const m=f.dataset.mode,pass=f.elements.secret.value;
 if(!pass||m!=='open'&&(pass.trim().length<10||pass!==f.elements.again.value))return fail('密码须至少 10 个字符，两次输入须一致。');
 f.reset();busy(true);
 if(mobile)return nativeUI.unlock(m,pass);
 try{const r=await decrypt(pendingFile,pass);busy(false);incoming(r)}catch(e){busy(false);fail(e.message)}
}
window.receive=(type,detail)=>{
 if(type==='status'){refreshStatus();return}
 busy(false);
 try{
  if(type==='error'||type==='retryPassword')return fail(detail);
  if(type==='cancel')return;
  if(type==='password')return password(detail);
  if(type==='preview')return incoming(JSON.parse(nativeUI.opened()));
  if(type==='off'){hub();refreshStatus();return}
  if(type==='saved'){const ok=$('#saveResult');if(ok){ok.textContent="已保存到手机。可继续选择其他图片或关闭。";ok.hidden=false;ok.scrollIntoView({block:'nearest'})}else toast(detail);return}
  if(type==='verified'){
    refreshStatus();
    show('verified','核验通过','<p>'+escapeHTML(detail)+'</p><p>请再次打开备份文件预览。加密备份的密码请单独保管。</p>'+btn('import','打开文件预览','soft full')+btn('close','完成','primary full'));
  }
 }catch(e){fail('无法读取备份，请重新选择完整的糖记文件。')}
};
function moreAction(a,v){
 switch(a){
 case 'tree':return show('tree','开启自动备份','<p>请在手机内部存储新建一个空文件夹，例如「糖记备份」，再授权访问这个文件夹。不要选择云盘、原网站目录或验证版文件夹。</p>'+btn('chooseTree','选择专用文件夹','primary full')+btn('exportFile','改为手动导出','soft full'));
 case 'legacy':return show('plain','确认导出未加密文件？','<p class="caution">文件不受密码保护。建议优先使用加密备份。</p>'+btn('exportFile','改用加密文件','primary full')+btn('acceptPlain','确认保存明文文件','link full'));
 case 'acceptPlain':return pick('plain');
 case 'chooseTree':return pick('tree');
 case 'exportFile':return pick('export');
 case 'retryAuto':busy(true);return nativeUI.retry();
 case 'stopAuto':return show('stop','停用自动备份？','<p>停用后可重新设置文件夹和密码。之前的文件会保留，仍需原密码打开。</p>'+btn('off','确认停用','primary full')+btn('close','取消','soft full'));
 case 'off':busy(true);return nativeUI.off();
 case 'savePart':return pick('report',+v);
 case 'sendReport':return nativeUI.share();
 case 'exit':return location.reload();
 case 'readOnly':if(viewer&&session){
   db=session.data;started=true;closeSheet();day=db.records.length?db.records.at(-1).date:today();month=day.slice(0,7);page=!db.records.length&&db.exams.length?'exams':'history';render();return
 }
 }
}
function readerHome(){
 $('#top').innerHTML='<div class="shell topinner"><div class="brand"><img width="40" height="40" src="../icon.svg" alt="">糖记</div>只读查看</div>';
 root.innerHTML='<div class="panel readerHome"><div class="welcome"><img src="../friend.webp" alt=""><h1>打开糖记备份</h1></div><p>选择手机导出的糖记 JSON 文件。在本页查看历史、分析趋势或导出就医报告。</p>'+btn('import','选择备份文件','primary full')+'<p class="hint">只在当前页面解密，不上传，不写入网页版记录。请使用私人设备，查看后点「关闭文件」。</p></div>';
}
if(viewer){
 window.addEventListener('pagehide',()=>{db=blank();started=false;session=null;pendingFile=null;dialog.innerHTML='';root.innerHTML='';$('#notice').innerHTML=''});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 $('#restore').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>limit)throw Error('文件超过 24 MB');
   const o=JSON.parse(await f.text());
   if(o.format===FORMAT){pendingFile=o;password('open')}else incoming(o);
  }catch(err){toast('请使用糖记正式备份文件，检查文件是否完整。')}
 };
}

function go(p){
 page=p;if(p==='home'||p==='analysis'){day=viewer&&db.records.length?db.records.at(-1).date:today();month=day.slice(0,7)}
 selectedPoint='';render();window.scrollTo(0,0);
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-act]');if(!button||button.disabled||reportBusy||ioBusy)return;
 let [a,v]=button.dataset.act.split(':');
 if(viewer&&['targets','new','privacy'].includes(a)){if(a==='targets')show('readTargets','个人目标',Object.entries(db.targets).map(([s,g])=>'<p>'+names[s]+'　'+g.join(' – ')+' mmol/L</p>').join('')||'未设置目标');else toast('正在只读查看备份');return}
 if(storageError&&a!=='close'&&a!=='retry')return toast('请保留应用，重试读取');
 switch(a){
 case 'nav':return go(v);
 case 'slot':return showRecord(v);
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
 case 'interval':return interval();
 case 'targets':return targetForm();
 case 'privacy':case 'vault':return hub();
 case 'report':return page==='exams'?examImage():openReport();
 case 'toExams':return go('exams');
 case 'afterExams':closeSheet();return go('exams');
 case 'examImage':return examImage();
 case 'examEdit':return editExam(v);
 case 'examRemove':if(!viewer&&db.exams.some(r=>r.year===v))show('labDelete','删除 '+v+' 年体检？','<p>这只会删除该年的体检结果和体检备注。</p>'+btn('close','保留','soft full')+btn('examDelete:'+v,'确认删除','link full'));return;
 case 'examDelete':if(!viewer&&save({...db,exams:db.exams.filter(r=>r.year!==v)})){closeSheet();go('exams');toast('体检已删除')}return;
 case 'preset':preset=Number(v);if(!isDate(end)||end>today())end=today();start=shift(end,1-preset);return reportForm();
 case 'format':return exportReport(v);
 case 'again':return reportForm();
 case 'share':try{await navigator.share({files:reportFiles})}catch(err){if(err.name!=='AbortError')fail('当前浏览器无法直接分享，请下载后发送。')}return;
 case 'start':started=true;nativeUI.ready();closeSheet();return;
 case 'webIn':return guide();
 case 'goHistory':closeSheet();if(db.records.length){day=db.records.at(-1).date;month=day.slice(0,7)}historySlot='all';return go('history');
 case 'import':if(viewer)return $('#restore').click();return pick('open');
 case 'review':return review();
 case 'peek':return peek(+v);
 case 'commit':return commit();
 case 'check':return checkup();
 case 'retry':read();render();if(!storageError&&!started)welcome();return;
 case 'font':return fontPanel();
 case 'size':{
   const d={...db,large:+v>0,xlarge:+v===2};
   if(viewer)db=d;else if(!save(d))return;
   closeSheet();render();return;
 }
 case 'selectRow':setDay(v);return showRecord(historySlot);
 case 'recentMore':recentN+=24;break;
 default:return moreAction(a,v);

 }
 render();
});
document.addEventListener('submit',e=>{
 e.preventDefault();if(reportBusy||ioBusy||storageError)return;const f=e.target;
 if(f.id==='password')return submitPassword(f); if(f.id==='interval')return useInterval(f);
 if(f.id==='examForm')return saveExam(f);if(f.id==='entry')saveEntry(f);
 if(f.id==='goals')saveGoals(f);
 if(f.id==='chooseDate')setDay(f.elements.date.value);
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='historySlot'){historySlot=e.target.value;recentN=12;render()}
 if(id==='withNotes')notesIncluded=e.target.checked;
 if(id==='periodSlot'){filter=e.target.value;selectedPoint='';render()}
 if(id==='from'||id==='to'){
  start=$('#from').value;end=$('#to').value;preset=0;
  for(let b of dialog.querySelectorAll('.segments button')){b.classList.remove('selected');b.setAttribute('aria-pressed','false')}
  reportInfo();
 }
 if(whichModal==='record'&&e.target.closest('#entry'))entryHint();
});
function rollover(){
 if(viewer||dialog.open||refresh===today())return;
 if(day===refresh&&page!=='history')setDay(today());
 refresh=today();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});
setInterval(rollover,30000);

window.handleBack=()=>{if(dialog.open)closeSheet();else if(page==='exams')go('history');else if(page!=='home')go('home');else if(mobile)nativeUI.minimise()};
read();render();if(mobile&&!started&&!storageError)welcome();

if(mobile&&nativeUI.loaded)nativeUI.loaded();
