'use strict';
// A portable snapshot. The original tangji.local.v1 data and legacy JSON remain compatible.
const vault = (() => {
 const META='tangji.backup.status.v1', FORMAT='tangji.encrypted.v1';
 const canEncrypt=!!(window.isSecureContext && window.crypto?.subtle);
 let hasIDB=false;
 try{hasIDB=!!window.indexedDB}catch{}
 const canFolder=typeof window.showDirectoryPicker==='function' && hasIDB;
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
 const displayDate=t=>{let d=new Date(t);return isNaN(d.getTime())?'时间未知':iso(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())};
 const stamp=()=>today()+'_'+currentTime().replace(':','')+pad(new Date().getSeconds());
 let candidate=null,unopened=null,viewData=null,restoreInfo=null,sequence=Promise.resolve(),busy=false;
 function state(){
  try{
   const v=JSON.parse(localStorage.getItem(META));
   return v&&typeof v==='object'?v:{};
  }catch{return {}}
 }
 function update(props){
  try{ localStorage.setItem(META,JSON.stringify({...state(),...props})); }
  catch{ if(props.mode)throw Error('浏览器未能保存设置，请用手动备份。'); }
  paint();
 }
 function setBusy(b){
  busy=b;
  if(dialog.open)for(const el of dialog.querySelectorAll('button,input'))el.disabled=b;
 }
 function release(){candidate=null;unopened=null;viewData=null;restoreInfo=null}
 const errorMessage='未能打开文件。请核对备份密码，或选择另一份完整的糖记备份。';
 async function derive(pass,salt){
  const source=await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},source,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(data,cfg){
  const iv=random(12), bytes=enc.encode(JSON.stringify({...data,createdAt:now()}));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(FORMAT)},cfg.key,bytes);
  return JSON.stringify({format:FORMAT,salt:cfg.salt,iv:b64(iv),data:b64(new Uint8Array(ciphertext))});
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
 // Save only a non-exportable CryptoKey, never the password. The key is optional,
 // persisted only on this browser after explicit setup, and never needed to restore.
 async function config(op='read',value){
  const store=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('tangji.backup.local',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('options');
   req.onblocked=req.onerror=()=>reject(Error('无法打开备份设置，请先手动导出。'));
   req.onsuccess=()=>resolve(req.result);
  });
  try{
   return await new Promise((resolve,reject)=>{
    const tx=store.transaction('options',op==='read'?'readonly':'readwrite'),obj=tx.objectStore('options');
    const req=op==='write'?obj.put(value,'active'):op==='clear'?obj.delete('active'):obj.get('active');
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=tx.onerror=()=>reject(Error('无法保存自动备份设置。'));
   });
  }finally{store.close()}
 }
 const modeLabel=mode=>mode==='folder'?'自动写入文件夹':mode==='download'?'每次保存后下载':'未开启自动备份';
 function status(){
  const s=state();
  if(storageError)return '无法读取本机数据';
  if(s.result==='failed')return '备份未完成，请重试';
  if(s.result==='pending')return '备份尚未完成';
  if(s.result==='requested')return '已请求下载，请检查文件';
  if(s.result==='verified')return '已核验 · '+displayDate(s.checked);
  if(s.result==='changed'&&s.checked)return '有新改动未核验';
  return db.records.length?'还没有核验过备份':'本机暂无记录';
 }
 function reminder(){
  if(storageError)return '';
  const s=state();
  const trouble=['failed','pending'].includes(s.result);
  if(!db.records.length&&!trouble&&s.result!=='requested')return btn('import',icon('undo',19)+'换了浏览器？从备份恢复','link full recoverLink');
  const label=trouble?status():s.result==='requested'?'请确认备份文件已下载':s.result==='verified'?'最近核验于 '+displayDate(s.checked):'把记录另存到浏览器外';
  const title=trouble?'检查备份':s.result==='verified'?'备份与换机':'备份记录';
  return btn('vault',icon('shield',22)+'<span><b>'+title+'</b><small>'+label+'</small></span>'+icon('right',18),'vaultline '+(trouble?'attention':''));
 }
 function paint(){
  const r=$('#backupReminder'),l=$('#backupLabel');
  if(r)r.innerHTML=reminder();
  if(l)l.textContent=status();
 }
 function guard(){
  if(storageError||stale||snapshot!==localStorage.getItem(KEY))throw Error('本机记录已变化或暂时无法读取。请关闭窗口后重试。');
 }
 function hub(){
  const s=state(),enabled=!!s.mode;
  release();
  show('vault','备份与换机',`<div class="vaultGuide">
  <section class="vaultstatus"><strong>${status()}</strong>
  <p>本机 ${db.records.length} 条记录 · ${modeLabel(s.mode)}</p>
  ${s.checked&&s.result!=='verified'?'<p>上次核验 '+displayDate(s.checked)+'</p>':''}
  ${s.attempt&&s.result==='requested'?'<p>上次请求 '+displayDate(s.attempt)+'</p>':''}
  </section>
  ${enabled&&s.mode==='folder'?'<p>修改记录后会更新专用文件夹中的加密文件。每天轮换两份。浏览器收回权限后请重新授权。</p>':''}
  ${enabled&&s.mode==='download'?'<p>修改记录后会请求下载新文件。浏览器可能拦截或要求确认，请在“文件管理”中查看。</p>':''}
  ${!canEncrypt?'<p class="error">当前环境不支持加密。可用下方明文备份，请单独妥善保管。</p>':''}
  ${canEncrypt?btn(enabled?'vaultNow':'vaultSetup',icon('download',20)+(enabled?'立即备份':'设置加密备份'),'primary full'):''}
  ${enabled&&s.mode==='folder'?btn('vaultPermit','重新授权文件夹并补存','soft full')+btn('vaultCopy','单独下载一份加密备份','soft full'):''}
  ${enabled?btn('vaultSetup','重新设置方式或密码','link full')+btn('vaultOff','停用自动备份','link full'):''}
  ${btn('import',icon('undo',19)+'打开、核验或恢复备份','soft full')}
  <p>清理网站数据或换浏览器前，先打开最新备份核对内容。新设备需要备份文件和密码。丢失手机后，只有另存到其他设备的副本可用。</p>
  <p>本机记录仍在当前浏览器，未额外加密。备份不上传。仅在私人设备上开启自动备份。</p>
  <details><summary>旧版备份与存储选项${icon('down',18)}</summary>
  <p>旧版 JSON 包含明文的血糖值和备注，请勿公开分享。</p>
  ${btn('backup','下载旧版明文备份','soft full')}
  ${navigator.storage?.persist?btn('vaultPersist','申请浏览器保留数据','link full')+'<p id="persistInfo">仅减少浏览器自动清理的风险，无法抵抗手动清除。</p>':''}
  </details></div>`);
 }
 function setup(single=false){
  if(!canEncrypt)return fail('此浏览器不支持加密备份。');
  release();
  const modes=[
   ...(!single&&canFolder?[['folder','自动更新专用文件夹','首次选择一个专用空文件夹。写入后自动核验，授权失效时需要再次确认。']]:[]),
   ...(!single&&hasIDB?[['download','每次保存后下载','每次生成一个新文件。可能弹出提示或被浏览器拦截，首次需要选回文件核验。']]:[]),
   ['once','只下载这一份','仅导出当前记录，不保存密码或更改现有自动备份。']
  ];
  show('vaultSetup','加密备份',`<form id="protect" class="vaultGuide">
  <p>选择保存方式</p>
  ${modes.map(([v,l,d],i)=>`<label class="mode"><input type="radio" name="mode" value="${v}" ${i===0?'checked':''}><span>${l}<small>${d}</small></span></label>`).join('')}
  ${!canFolder?'<p>当前浏览器未提供文件夹写入功能。</p>':''}
  <label>设置备份密码（至少 10 个字符）<input type="password" name="newpass" required autocomplete="new-password" maxlength="128"></label>
  <label>再次输入密码<input type="password" name="again" required maxlength="128" autocomplete="new-password"></label>
  <p>请在其他安全位置记下密码，忘记后无法找回。${modes.length>1?'自动备份会在此浏览器保留加密密钥，日常记录无需再输密码。':''}</p>
  <button type="submit" class="primary full">开始备份</button></form>`);
 }
 function assertEqual(data,expected){
  if(JSON.stringify(clean(data))!==JSON.stringify(expected))throw Error('备份内容和本机记录不一致，请重新备份。');
 }
 function nameFile(){return '糖记_'+stamp()+'_'+hex(random(3))+'.json'}
 function sendFile(body,filename){
  const url=URL.createObjectURL(new Blob([body],{type:'application/json'}));
  download(url,filename);setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 async function writeFolder(cfg,body,data){
  const dir=cfg.dir;
  if(!dir||await dir.queryPermission({mode:'readwrite'})!=='granted')throw Error('请重新授权文件夹或改用文件下载。');
  const label='糖记_'+today()+'_'+cfg.id+'_';
  const choices=await Promise.all(['A','B'].map(async slot=>{
   const name=label+slot+'.json';
   let handle;
   try{handle=await dir.getFileHandle(name)}catch(e){if(e.name==='NotFoundError')return {name,mtime:-1};throw e}
   const file=await handle.getFile();
   if(file.size>limit)throw Error('文件夹里存在同名文件。请换一个空文件夹。');
   if(file.size){
    const existing=JSON.parse(await file.text());
    if(existing.salt!==cfg.salt)throw Error('请选择专用空文件夹。');
    await decrypt(existing,cfg.key);
   }
   return {name,handle,mtime:file.lastModified};
  }));
  const out=choices.sort((a,b)=>a.mtime-b.mtime)[0];
  const handle=out.handle||await dir.getFileHandle(out.name,{create:true});
  const writer=await handle.createWritable();
  try{await writer.write(body);await writer.close()}catch(err){try{await writer.abort()}catch{}throw err}
  const saved=await (await handle.getFile()).text();
  if(saved!==body)throw Error('未能核对写入文件，请检查存储空间。');
  assertEqual(await decrypt(JSON.parse(saved),cfg.key),data);
  return out.name;
 }
 async function enable(cfg){
  guard();
  await config('write',cfg);
  const stored=await config();
  if(!stored?.key||stored.id!==cfg.id)throw Error('该浏览器无法保存自动备份设置。');
  guard();update({mode:cfg.mode,id:cfg.id,result:'verified',checked:now()});
  if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
 }
 async function prepare(form){
  guard();
  const mode=form.elements.mode.value,pass=form.elements.newpass.value;
  if(pass.trim().length<10||pass!==form.elements.again.value)return fail('两次密码须相同，且至少 10 个字符。');
  const data=db;
  setBusy(true);
  try{
   const dir=mode==='folder'?await window.showDirectoryPicker({mode:'readwrite',id:'tangji-backups'}):null;
   const salt=random(16);
   const cfg={mode,id:hex(random(6)),dir,salt:b64(salt),key:await derive(pass,salt)};
   const body=await seal(data,cfg);
   assertEqual(await decrypt(JSON.parse(body),cfg.key),data);
   guard();
   if(mode==='folder'){
    const file=await writeFolder(cfg,body,data);
    await enable(cfg);
    show('vaultResult','自动备份已开启',`<div class="vaultGuide"><p>已从文件夹读回并核验 ${data.records.length} 条记录。</p>
     <p class="vaultstatus">${file}</p><p>请另存备份密码。换机时按文件修改时间选最新一份。每天最多保留两份，请定期将最新文件复制到其他设备。</p>${btn('close','完成','primary full')}</div>`);
   }else{
    const filename=nameFile();
    candidate={body,filename,cfg,data};
    show('vaultTest',mode==='download'?'核验后开启自动备份':'保存并核验',`<div class="vaultGuide">
    <p>已请求下载，请在手机的“文件管理”中找到下列文件。</p><p class="vaultstatus">${filename}</p>
    <p>请选回刚下载的文件。核验只在本机进行，不会导入或更改记录。${mode==='download'?'核验通过后才会启用自动下载。':''}</p>
    ${btn('vaultChoose','选择刚下载的文件','primary full')+btn('vaultAgain','未下载？再次下载','soft full')+btn('close','稍后再设置','link full')}</div>`);
    sendFile(body,filename);
   }
  }finally{setBusy(false)}
 }
 async function verifyTrial(file){
  const c=candidate;
  if(!c||file.size>limit||await file.text()!==c.body)throw Error('请选择上面列出的同一份加密文件。');
  guard();assertEqual(c.data,db);
  if(c.cfg.mode==='download')await enable(c.cfg);
  else update({result:'verified',checked:now()});
  release();
  show('vaultResult',c.cfg.mode==='download'?'自动下载已开启':'文件核验通过',`<div class="vaultGuide">
  <p>已核对 ${db.records.length} 条记录及个人设置。请将密码和文件分开保管。</p>
  ${c.cfg.mode==='download'?'<p>今后每次修改记录都会请求下载。请先试记一次，检查新文件是否出现。浏览器如有提示，请确认保存。</p>':''}
  ${btn('close','完成','primary full')}</div>`);
 }


 function markFailure(){
  update({result:'failed'});
  if(!dialog.open)toast('本机记录已保存，外部备份未完成，请到设置中重试。');
 }
 function current(data,id){
  return state().id===id && data===db && snapshot===localStorage.getItem(KEY);
 }
 // Serialize writes and drop superseded snapshots. Backup failures never roll back local saves.
 function enqueue(manual=false){
  const data=db,s=state();
  if(!s.mode){if(s.checked)update({result:'changed'});return Promise.resolve()}
  update({result:'pending'});
  const run=async()=>{
   if(!current(data,s.id))return;
   try{
    const cfg=await config();
    if(!cfg||cfg.id!==s.id||cfg.mode!==s.mode)throw Error('本机备份设置已失效，请重新设置。');
    const body=await seal(data,cfg);
    if(!current(data,s.id))return;
    if(cfg.mode==='folder'){
     await writeFolder(cfg,body,data);
     if(current(data,s.id))update({result:'verified',checked:now()});
    }else{
     sendFile(body,nameFile());
     if(current(data,s.id))update({result:'requested',attempt:now()});
    }
    if(manual)hub();
   }catch(e){
    if(current(data,s.id))markFailure();
    if(manual)throw e;
   }
  };
  const job=sequence.then(()=>navigator.locks?.request?navigator.locks.request('tangji-file-write',run):run());
  sequence=job.catch(()=>{});
  return job;
 }
 function changed(){
  try{enqueue().catch(markFailure)}catch{paint()}
 }
 function preview(data,encrypted){
  const incoming=clean(data);
  const ahead=incoming.records.some(r=>r.date>today());
  viewData=incoming;
  const currentMap=new Map(db.records.map(r=>[key(r),r])),fresh=[],diff=[];
  let same=0;
  for(const r of incoming.records){
   const old=currentMap.get(key(r));
   if(!old)fresh.push(r);
   else if(JSON.stringify(old)===JSON.stringify(r))same++;
   else diff.push([old,r]);
  }
  restoreInfo={incoming,fresh,diff};
  const sameAll=JSON.stringify(incoming)===JSON.stringify(db);
  const a=incoming.records[0],b=incoming.records.at(-1);
  const result=sameAll?'内容与当前记录及设置一致':`新增 ${fresh.length} 条，完全相同 ${same} 条，有差异 ${diff.length} 条`;
  const summary=`<div class="vaultstatus"><strong>${encrypted?'已解密':'旧版明文文件'} · ${incoming.records.length} 条记录</strong>
   <p>生成于 ${displayDate(data.createdAt)}</p>${a?'<p>'+a.date+' 至 '+b.date+'</p>':''}</div>`;
  const conflicts=diff.length?`<details><summary>核对 ${diff.length} 条差异${icon('down',16)}</summary>
   <p>默认保留本机值。请核对测量时间、数值及备注，仅勾选要替换的记录。单位 mmol/L。</p>
   ${diff.map(([l,r],i)=>`<div class="conflict"><b>${r.date}　${names[r.slot]}</b>
    <div>本机　${describe(l)}</div><div>文件　${describe(r)}</div>
    <label class="checkline"><input type="checkbox" data-take="${i}">改用这条文件记录</label></div>`).join('')}</details>`:'';
  const applicable=!sameAll&&!storageError&&!ahead;
  show('vaultPreview','备份内容',`<div class="vaultGuide">${summary}
   <p>${result}。${applicable?'合并时已有目标优先，文件中缺少的记录不会从本机删除。':''}</p>
   ${ahead?'<p>文件中有记录晚于本机日期，暂时只能查看。请核对时区和日期后再合并。</p>':''}
   ${applicable?conflicts:''}
   <p>仅查看不会写入本机记录。请只合并同一人的备份。</p>
   ${a?btn('vaultView','仅查看文件中的记录','soft full'):''}
   ${applicable?btn('vaultReview','核对合并内容','primary full'):''}
   ${sameAll&&!ahead&&!storageError?btn('vaultConfirm','确认已核验','primary full'):''}
   ${btn('close','关闭','link full')}</div>`);
 }
 function describe(r){
  return r.time+'　'+val(r.value)+Object.entries(notes).filter(([f])=>r[f]).map(([f,l])=>`<small>${l}　${escapeHTML(r[f])}</small>`).join('');
 }
 function view(offset){
  const list=viewData.records,n=list.length;
  const rows=list.slice(Math.max(0,n-offset-20),n-offset).reverse();
  show('vaultView','只读查看',`<div class="vaultGuide">
   <p>文件共 ${n} 条 · mmol/L · 未导入本机</p>
   ${rows.map(r=>`<div class="conflict"><b>${r.date}　${names[r.slot]}</b><div>${describe(r)}</div></div>`).join('')}
   ${offset+20<n?btn('vaultView:'+(offset+20),'更早的记录','soft full'):''}
   ${offset>0?btn('vaultView:'+(offset-20),'更新的记录','soft full'):''}
   ${btn('close','退出查看','primary full')}</div>`);
 }
 function confirmMerge(){
  guard();
  const {incoming,fresh,diff}=restoreInfo;
  if(incoming.records.some(r=>r.date>today()))throw Error('有记录晚于本机日期，暂时只能查看。');
  const replace=new Map();
  for(const choice of document.querySelectorAll('[data-take]:checked')){
   const r=diff[Number(choice.dataset.take)][1];replace.set(key(r),r);
  }
  const merged=db.records.map(r=>replace.get(key(r))||r).concat(fresh);
  const targets={...incoming.targets,...db.targets},count=Object.keys(targets).length-Object.keys(db.targets).length;
  backup={...db,records:merged,targets,large:db.records.length||db.large?db.large:incoming.large};
  show('merge','确认合并',`<div class="vaultGuide">
   <p>新增 <b>${fresh.length}</b> 条，替换 <b>${replace.size}</b> 条。新增目标 ${count} 个。</p>
   <p>合并后共 ${merged.length} 条。${replace.size?'被替换的原数值和备注将被覆盖，请先确认已有备份。':''}</p>
   ${btn('merge','确认合并','primary full')+btn('close','取消','link full')}</div>`);
 }
 async function openFile(file){
  if(!file||busy)return;
  setBusy(true);
  try{
   if(whichModal==='vaultTest'&&candidate)return await verifyTrial(file);
   if(file.size>limit)throw Error('文件过大，请选择糖记导出的 JSON 文件。');
   const data=JSON.parse(await file.text());
   if(data?.format!==undefined){
    if(data.format!==FORMAT)throw Error('暂不支持此备份版本。');
    if(!canEncrypt)throw Error('请在支持加密的浏览器里打开糖记的 HTTPS 网址。');
    unopened=data;
    show('unlock','打开加密备份',`<form id="unlockBackup" class="vaultGuide"><p>密码仅在本机用于解密，打开文件不会自动导入。</p>
     <label>备份密码<input type="password" name="secret" required autocomplete="off" maxlength="128"></label>
     <button class="primary full" type="submit">解密并预览</button></form>`);
   }else preview(data,false);
  }catch(e){
   const msg=e instanceof SyntaxError?'文件无法识别，请选择糖记 JSON 备份。':e.message;
   if(whichModal==='vaultTest')fail(msg);
   else show('vaultError','无法打开文件','<p>'+escapeHTML(msg)+'</p>'+btn('import','重新选择文件','soft full'));
  }finally{setBusy(false)}
 }
 async function submit(form){
  if(busy)return;
  try{
   if(form.id==='protect')await prepare(form);
   if(form.id==='unlockBackup'){
    setBusy(true);
    const data=await decrypt(unopened,form.elements.secret.value);
    unopened=null;preview(data,true);
   }
  }catch(e){if(e.name!=='AbortError')fail(e.name==='Error'?e.message:'未能完成操作。请检查文件权限，或改用手动下载。')}
  finally{setBusy(false)}
 }
 async function action(a,v){
  if(busy)return;
  try{
   switch(a){
    case 'vault':return hub();
    case 'vaultSetup':return setup();
    case 'vaultCopy':return setup(true);
    case 'vaultView':return view(Number(v)||0);
    case 'vaultChoose':return $('#restore').click();
    case 'vaultAgain':return sendFile(candidate.body,candidate.filename);
    case 'vaultReview':return confirmMerge();
    case 'vaultConfirm':
     guard();assertEqual(viewData,db);update({result:'verified',checked:now()});closeSheet();toast('文件已核验，未改动本机记录');return;
    case 'vaultOff':
     return show('vaultOff','停用自动备份',`<p>将移除此浏览器保存的备份密钥和设置。已有记录和文件仍会保留，旧备份需要原密码才能打开。</p>${btn('vaultStop','确认停用','primary full')+btn('vault','取消','link full')}`);
    case 'vaultStop':
     setBusy(true);await sequence;update({mode:null,id:null});
     try{await config('clear')}catch{throw Error('已停用，但无法确认密钥移除。请检查浏览器的存储权限。')}
     return hub();
    case 'vaultPermit':
     setBusy(true);
     {const cfg=await config();
      if(!cfg?.dir||await cfg.dir.requestPermission({mode:'readwrite'})!=='granted')throw Error('未获得文件夹权限，请重新设置或改用文件下载。');}
     // Continue with an immediate catch-up write.
    case 'vaultNow':
     guard();setBusy(true);await enqueue(true);return;
    case 'vaultPersist':
     {const allowed=await navigator.storage.persist();
      $('#persistInfo').textContent=allowed?'已获得保留权限。手动清除网站数据仍会删除记录。':'未获权限，请保留浏览器外的备份。';}return;
   }
  }catch(e){fail(e.name==='Error'?e.message:'未完成备份，请检查文件夹权限或改用下载。')}
  finally{setBusy(false)}
 }
 addEventListener('storage',e=>{if(e.key===META)paint()});
 return {get busy(){return busy},action,submit,hub,openFile,release,changed,status,reminder};
})();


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
  localStorage.setItem(KEY,json);snapshot=json;db=normal;vault.changed();return true;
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
 if(reportBusy||vault.busy)return;
 vault.release();dialog.close();dialog.innerHTML='';document.body.classList.remove('locked');whichModal='';backup=null;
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
 </div><div id="backupReminder" aria-live="polite">${vault.reminder()}</div>`;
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
function settings(){
 return `<div class="pagetitle"><h1>设置</h1></div><div class="split settings">
 <div><h3>个人偏好</h3><section class="panel">
 ${settingRow('targets','target','个人血糖目标',Object.keys(db.targets).length?'已设置 '+Object.keys(db.targets).length+' 个时段':'根据医生建议分时段设置')}
 ${settingRow('large','text','大字模式',db.large?'已开启':'放大文字，方便阅读','<span class="switch '+(db.large?'checked':'')+'"></span>')}
 ${settingRow('install','phone','添加到手机桌面','查看操作方法')}</section></div>
 <div><h3>我的数据</h3><section class="panel">
 ${settingRow('report','export','导出就医报告','Excel、PDF 或微信长图')}
 ${settingRow('vault','shield','备份与换机','<span id="backupLabel">'+vault.status()+'</span>')}
 ${settingRow('backup','download','备份全部记录','旧版明文 JSON，含个人健康信息')}
 ${settingRow('import','undo','恢复备份','查看或合并加密及旧版 JSON 文件')}
 </section><p class="hint">日常记录保存在当前浏览器。清除网站数据或换机前，先在“备份与换机”中核验备份。请在另一台设备保留副本，密码分开存放。</p></div>
 </div><section class="panel about"><h2>${icon('info')}关于糖记 <small>v1.1</small></h2><p>本应用用于记录和回顾个人自测数据，单位为 mmol/L。统计结果仅反映已录入的读数。请与医生确认个人目标及治疗方案。</p></section>`;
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
function download(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
}
function backupAll(){
 if(storageError)return fail(storageError);
 const url=URL.createObjectURL(new Blob([JSON.stringify({...db,createdAt:new Date().toISOString()},null,2)],{type:'application/json'}));
 download(url,'糖记_全部备份_'+today()+'.json');setTimeout(()=>URL.revokeObjectURL(url),60000);toast('请在下载中确认并妥善保管备份文件');
}
$('#restore').onchange=e=>{const f=e.target.files[0];e.target.value='';vault.openFile(f)};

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
 const button=e.target.closest('[data-act]');if(!button||button.disabled||reportBusy||vault.busy)return;
 let [a,v]=button.dataset.act.split(':');
 if(a.startsWith('vault'))return vault.action(a,v);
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
 case 'privacy':return vault.hub();
 case 'report':return openReport();
 case 'preset':preset=Number(v);if(!isDate(end)||end>today())end=today();start=shift(end,1-preset);return reportForm();
 case 'format':return exportReport(v);
 case 'again':return reportForm();
 case 'share':try{await navigator.share({files:reportFiles})}catch(err){if(err.name!=='AbortError')fail('当前浏览器无法直接分享，请下载后发送。')}return;
 case 'backup':if(dialog.open)closeSheet();return backupAll();
 case 'install':return installHelp();
 case 'installNow':if(installEvent){await installEvent.prompt();installEvent=null;closeSheet()}return;
 case 'import':return $('#restore').click();
 case 'merge':if(backup&&save(backup)){closeSheet();render();toast('已合并备份')}return;
 }
 render();
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;
 if(f.id==='protect'||f.id==='unlockBackup')return vault.submit(f);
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
