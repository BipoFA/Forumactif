/* FdF V2027 / notifications de modération, équipe FdF uniquement. */
(function(){
'use strict';
const uid=Number(window._userdata?.user_id);const allowed=()=>location.origin==='https://forum.forumactif.com'&&window.top===window&&Number.isSafeInteger(uid)&&uid>0&&Number(window._userdata?.user_id)===uid&&[1,2].includes(Number(window._userdata?.user_level));
if(!allowed()||window.FDFModNotifications)return;
const seenKey='fdf-signals-seen-v3:'+uid,cacheKey='fdf-mod-alerts-v5:'+uid,vitrineSeenKey='fdf-vitrine-seen-v1:'+uid;
// Dernier message présent lors de la mise en service des alertes V2027 (29/12/2026).
const vitrineBaseline=3445761,vitrineAccess=[1,2,3,50306,110116,36001,166230,175350,61324,108944,176422,174625,141293,14848,14845,27624,47725,176088,33362,146757,112158].includes(uid),vitrineHub='/h16-espace-equipe-forumactif';
const kinds=['reports','signalements','vitrine'],defaults={reports:null,signalements:null,vitrine:null,pm:null,ids:[],vitrineIds:[],vitrineKinds:{},signalDetails:{},vitrineDetails:{}};
const safeJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
try{localStorage.removeItem('fdf-mod-alerts-simulation-v1:'+uid);}catch{}
let busy=false,last=0,data={...defaults},pendingSignals=new Set();
const icons={reports:'M5 21V3m0 1h14l-3 5 3 5H5',signalements:'M12 3 2 20h20L12 3zM12 9v4m0 3h.01',vitrine:'M3 9l2-5h14l2 5M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 15v6h14v-6M10 21v-6h4v6'};
const labels={reports:'Rapports de modération',signalements:'Signalements',vitrine:'Gestion de la vitrine',pm:'Messagerie privée'};
const links={reports:'/report',signalements:'/h16-espace-equipe-forumactif#signalements',vitrine:vitrineAccess?vitrineHub+'#vitrine':'/t401522-'};
const doc=async path=>{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);try{const r=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:controller.signal});if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Lecture indisponible');return new DOMParser().parseFromString(await r.text(),'text/html');}finally{clearTimeout(timeout);}};
function reportCount(d){
 const table=[...d.querySelectorAll('table')].find(t=>{const h=[...t.querySelectorAll('th')].map(e=>e.textContent.trim().toLowerCase());return h.includes('rapport')&&h.some(x=>x==='etat'||x==='état');});
 if(!table)return /aucun\s+rapport/i.test(d.body?.textContent||'')?0:null;const index=[...table.querySelectorAll('th')].findIndex(e=>/^é?etat$|^état$/i.test(e.textContent.trim()));const cells=[...table.querySelectorAll('tr')].filter(r=>r.querySelector('td')).map(r=>r.cells[index]).filter(Boolean);
 const n=cells.filter(e=>/^non\s+lu$/i.test(e.textContent.trim())).length;const more=[...d.querySelectorAll('.pagination a[href]')].some(a=>/start=\d+/.test(a.getAttribute('href')||''));return n&&n===cells.length&&more?String(n)+'+':n;
}
async function signalIds(){
 let queue=['/t390845-'],visited=new Set(),ids=new Set(),details={},total=1;
 while(queue.length){const path=queue.shift(),offset=path.match(/^\/t390845p(\d+)-/)?.[1]||'0';if(visited.has(offset))continue;if(visited.size>=100)throw Error('Registre trop long');visited.add(offset);const page=await doc(path);
 if(!page.querySelector('p a[href^="/f110-"]')||!page.querySelector('.post a[href*="mode=editpost"]'))throw Error('Registre privé inaccessible');
 if(offset==='0'&&!page.querySelector('#p3279077 .content')?.textContent.includes('FDFSIGCONFIG1:'))throw Error('Registre non reconnu');
 for(const p of page.querySelectorAll('.post[id^="p"]')){const author=p.querySelector('.postprofile a[href^="/u"]');if(!/^\/u[1-9]\d*$/.test(author?.getAttribute('href')||''))continue;const text=p.querySelector('.content')?.textContent||'';const m=[...text.matchAll(/FDFSIG[12]:([a-f0-9]+)/g)];if(m.length===1){try{const hex=m[0][1];if(hex.length%2||hex.length>24000)continue;const record=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(hex.match(/../g),v=>parseInt(v,16))));const id=Number(p.id.slice(1));if(Number.isSafeInteger(id)&&id>0&&[1,2].includes(record.v)&&/^[a-f0-9-]{36}$/.test(record.id)&&Number.isSafeInteger(record.topic)&&record.topic>0&&record.topic!==390845){ids.add(id);details[id]=postIdentity(p,author);}}catch{}}}
 for(const pag of page.querySelectorAll('.pagination')){const m=pag.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(m)total=Math.max(total,Number(m[1]));for(const a of pag.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),location.origin);if(u.origin===location.origin&&/^\/t390845(?:p\d+)?-/.test(u.pathname))queue.push(u.pathname);}}
 }if(visited.size<total)throw Error('Registre incomplet');return {ids:[...ids],details};
}

function postDate(p){
 const time=p.querySelector('time[datetime]'),raw=time?.getAttribute('datetime');
 if(raw&&/T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)){const date=new Date(raw);if(Number.isFinite(date.getTime()))return new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(date);}
 const header=p.querySelector('.author, .post-date, time');if(!header)return '';
 const copy=header.cloneNode(true);for(const node of copy.querySelectorAll('a[href^="/u"],img,svg'))node.remove();
 const text=(copy.textContent||'').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/\s+/g,' ').replace(/^par\s*[-–—·:,]?\s*/i,'').replace(/^[-–—·:,]\s*/,'').trim();
 return /\b\d{1,2}[:h]\d{2}\b/i.test(text)?text.slice(0,120):'';
}
function postIdentity(p,author){
 const a=p.querySelector('.author a[href^="/u"]')||author;
 const href=a?.getAttribute('href')||'',name=(a?.textContent||a?.querySelector('img')?.alt||'').trim().slice(0,100);
 const color=a?.querySelector('[style*="color"]')?.style.color||a?.style.color||'';
 const avatar=p.querySelector('.postprofile img[alt="avatar" i],.postprofile dt a[href^="/u"] img')?.getAttribute('src')||'';
 return {href:/^\/u[1-9]\d*$/.test(href)?href:'',name,color,avatar,date:postDate(p)};
}
function vitrineNotificationPost(p){
 const id=Number(p.id?.match(/^p(\d+)$/)?.[1]);if(!Number.isSafeInteger(id)||id<=vitrineBaseline)return null;
 const author=p.querySelector('.author a[href^="/u"]')||p.querySelector('.postprofile dt strong a[href^="/u"]');
 if(!/^\/u[1-9]\d*$/.test(author?.getAttribute('href')||''))return null;
 const body=p.querySelector('.content')?.textContent||'';
 const records=[...body.matchAll(/VITRINE-V1:([A-Za-z0-9_-]{1,45000}?)\s*FIN-VITRINE-V1\b/g)];
 if(records.length===0&&!/VITRINE-V1:/.test(body)){
  // Ancien formulaire encore accessible avant le basculement de la vitrine.
  return /^\s*Signalement pour le forum\s*:/i.test(body)&&/Modification\(s\) demandée\(s\)/i.test(body)?{id,kind:'legacy',key:'legacy:'+id,member:postIdentity(p,author)}:null;
 }
 if(records.length!==1)return null;
 try{
  const e=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(records[0][1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  const q=e.payload,nonempty=x=>typeof x==='string'&&!!x.trim();
  if(![1,2].includes(e.version)||!['VIT-SUG','VIT-SIG'].includes(e.type)||e.version===2&&e.type!=='VIT-SUG'||typeof e.id!=='string'||!new RegExp('^'+e.type+'-[a-f0-9-]{36}$','i').test(e.id)||!q||!nonempty(q.title))return null;
  if(e.type==='VIT-SUG'){
   if(q.source==='import'||!nonempty(q.reason))return null;
   const u=new URL(q.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
  }else if(!nonempty(q.motif)||!nonempty(q.comment))return null;
  return {id,kind:e.type==='VIT-SUG'?'suggestion':'report',key:e.id,member:postIdentity(p,author),title:q.title.slice(0,120)};
 }catch{return null;}
}
function vitrineRecords(d){return [...d.querySelectorAll('.post[id^="p"]')].map(vitrineNotificationPost).filter(Boolean);}
function vitrinePosts(d){return vitrineRecords(d).map(r=>r.id);}
async function vitrineIds(){
 const queue=['/t401522-'],visited=new Set(),records=new Map();let total=1;
 while(queue.length){const path=queue.shift(),offset=path.match(/^\/t401522p(\d+)-/)?.[1]||'0';if(visited.has(offset))continue;if(visited.size>=100)throw Error('Registre Vitrine trop long');visited.add(offset);const page=await doc(path);
 if(!page.querySelector('a[href^="/f110-"]')||!page.querySelector('.post a[href*="mode=editpost"]'))throw Error('Registre Vitrine inaccessible');
 if(offset==='0'&&!/Registre de gestion de la vitrine|Réception des signalements/i.test(page.querySelector('#p3350459 .content')?.textContent||''))throw Error('Registre Vitrine non reconnu');
 for(const rec of vitrineRecords(page)){const old=records.get(rec.key);if(!old||rec.id<old.id)records.set(rec.key,rec);}
 for(const pag of page.querySelectorAll('.pagination')){const m=pag.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(m)total=Math.max(total,Number(m[1]));for(const a of pag.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),location.origin);if(u.origin===location.origin&&/^\/t401522(?:p\d+)?-/.test(u.pathname))queue.push(u.pathname);}}
 }if(visited.size<total)throw Error('Registre Vitrine incomplet');return [...records.values()];
}
async function nativeReports(){const results=await Promise.allSettled([doc('/report.php?mode=list&sort_mode=status&sort_order=').then(reportCount),doc('/report.php?mode=list&sort_mode=status&sort_order=DESC').then(reportCount)]);const valid=results.filter(r=>r.status==='fulfilled'&&isCount(r.value)).map(r=>r.value);if(!valid.length||valid.length<2&&!valid.some(positive))throw Error('Rapports indisponibles');return valid.sort((a,b)=>numeric(b)-numeric(a)||(String(b).endsWith('+')?1:0)-(String(a).endsWith('+')?1:0))[0];}
function pmCount(d){
 const link=d.querySelector('#page-header a.mainmenu[href*="/privmsg"],a.mainmenu[href*="/privmsg"]')||d.querySelector('#fdf-pm-link');if(!link)return null;
 const im=link.querySelector('img'),t=[link.textContent,link.getAttribute('aria-label'),im?.alt,im?.title].filter(Boolean).join(' '),m=t.match(/(\d+)\s+(?:nouveaux?\s+)?messages?(?:\s+privés?)?(?:\s+non\s+lus?)?/i)||t.match(/\((\d+)\)/);if(m)return Number(m[1]);
 const badge=link.querySelector('#fdf-pm-badge');if(badge&&!badge.hidden&&/^\d+$/.test(badge.textContent.trim()))return Number(badge.textContent.trim());return im?.id==='i_icon_mini_new_message'||link.classList.contains('has-unread')||/non\s+lu|nouveau\s+message/i.test(t)?'?':0;
}
const isCount=v=>Number.isSafeInteger(v)&&v>=0||typeof v==='string'&&(/^[1-9]\d*\+$/.test(v)||v==='?');
const positive=v=>isCount(v)&&v!==0;
const numeric=v=>v==='?'?1:Number.parseInt(v,10)||0;
const readIds=key=>{const v=safeJSON(key,[]);return Array.isArray(v)?v.filter(Number.isSafeInteger):[];};
function unseen(ids,key){const seen=new Set(readIds(key));return ids.filter(id=>!seen.has(id));}
function unread(ids=data.ids){return unseen(ids,seenKey).length;}
function saveSeen(key,ids){const all=new Set([...readIds(key),...ids.filter(Number.isSafeInteger)]);try{localStorage.setItem(key,JSON.stringify([...all].slice(-10000)));}catch{}}
function markVitrineSeen(ids){if(!allowed()||!Array.isArray(ids))return;saveSeen(vitrineSeenKey,ids.filter(id=>Number.isSafeInteger(id)&&id>vitrineBaseline));if(data.vitrine!==null)data.vitrine=unseen(data.vitrineIds,vitrineSeenKey).length;paint();}
function markVitrinePage(){if(!/^\/t401522(?:p\d+)?(?:-|$)/.test(location.pathname)||!document.querySelector('.post a[href*="mode=editpost"]') )return;saveSeen(vitrineSeenKey,vitrinePosts(document));if(data.vitrine!==null)data.vitrine=unseen(data.vitrineIds,vitrineSeenKey).length;}
function updateBadge(el,count,kind){
 if(!el)return;const b=el.querySelector('.fdf-notice-count,.staff-counter'),active=positive(count);el.hidden=false;if(kind==='vitrine'){const latest=Math.max(0,...unseen(data.vitrineIds,vitrineSeenKey));el.href=latest?(vitrineAccess&&data.vitrineKinds[latest]!=='legacy'?vitrineHub+'?vitrinePost='+latest+'#vitrine':'/viewtopic?p='+latest+'#'+latest):links.vitrine;}el.classList.toggle('has-unread',active);if(b){b.hidden=!active;b.textContent=active?(count==='?'?'•':numeric(count)>99?'99+':String(count)):'';}const label=labels[kind]||(el.dataset.noticeLabel||'Notification');el.title=label+(active?' ('+(count==='?'?'nouveau message':count+' à consulter')+')':count===null?' — compteur indisponible':'');el.setAttribute('aria-label',el.title);
}
function make(kind,workspace){const a=document.createElement('a');a.className=(workspace?'icon-button staff-shortcut':'op')+' fdf-notice';a.dataset.kind=kind;a.href=links[kind];a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[kind]+'"/></svg><span class="'+(workspace?'staff-counter':'fdf-notice-count')+'" hidden></span>';return a;}
const palette='.fdf-notice{position:relative;text-decoration:none!important;flex:none}.fdf-notice-count[hidden],.staff-counter[hidden]{display:none!important}.fdf-notice[data-kind="reports"],#staffReports.fdf-notice{color:#b34e36!important;--fdf-color:#bb523a}.fdf-notice[data-kind="signalements"]{color:#ad610c!important;--fdf-color:#c46b11}.fdf-notice[data-kind="vitrine"]{color:#8253b4!important;--fdf-color:#8253b4}.fdf-notice[data-kind="vitrine"]:disabled{opacity:1!important;cursor:default!important}.fdf-notice[data-kind] .staff-counter,.fdf-notice[data-kind] .fdf-notice-count{background:var(--fdf-color)!important}:host([data-theme=dark]) .fdf-notice[data-kind="reports"],:host([data-theme=dark]) #staffReports.fdf-notice{color:#ffa08c!important}:host([data-theme=dark]) .fdf-notice[data-kind="signalements"]{color:#ffc079!important}:host([data-theme=dark]) .fdf-notice[data-kind="vitrine"]{color:#d2a8ff!important}.fdf-notice-count{position:absolute;top:-5px;right:-5px;border-radius:20px;padding:1px 4px;font-size:10px;font-weight:700;color:white;min-width:15px;text-align:center;line-height:1.2}.fdf-notice[data-kind="vitrine"]:disabled svg{opacity:1}';
function ensureStyle(root,launcher){if(root.getElementById('fdf-notice-css'))return;const style=document.createElement('style');style.id='fdf-notice-css';style.textContent=palette+(launcher?' header{gap:5px!important}header strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.launcher.fdf-new{animation:fdfPulse 1.8s ease-in-out infinite}@keyframes fdfPulse{0%,100%{box-shadow:0 0 0 0 #e99537aa}50%{box-shadow:0 0 0 7px #e9953700}}@media(prefers-reduced-motion:reduce){.launcher.fdf-new{animation:none;outline:2px solid #e99537;outline-offset:3px}}':'');root.append(style);}
function hideRegistryPayload(){if(!/^\/t390845(?:p\d+)?(?:-|$)/.test(location.pathname))return;for(const el of document.querySelectorAll('.post .content span')){if(/^FDFSIG(?:STATE)?[12]:[a-f0-9]+$/i.test(el.textContent.trim())){el.hidden=true;el.style.setProperty('display','none','important');}}}

function navigateSignalements(e,hub){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const nav=hub.querySelector('[data-page="signalements"]');if(!nav)return;e.preventDefault();nav.click();const panel=hub.getElementById('signalementsContent');if(data.signalements>0&&panel?.dataset.initialized&&!panel.querySelector('textarea:not(:disabled)')?.value&&!Array.from(panel.querySelectorAll('textarea')).some(t=>t.value.trim())){const refresh=panel.querySelector('[data-refresh]');if(refresh&&!refresh.disabled)refresh.click();}}
function paintNativeReport(){
 const links=document.querySelectorAll('a.mainmenu[href="/report"]');
 if(!links.length)return;
 if(!document.getElementById('fdf-native-report-css')){
  const style=document.createElement('style');style.id='fdf-native-report-css';
  // Même couleur que la règle native a.mainmenu.new-message du FdF.
  style.textContent='a.mainmenu[href="/report"].fdf-report-unread{color:#eebb33!important}';
  (document.head||document.documentElement).append(style);
 }
 for(const link of links)link.classList.toggle('fdf-report-unread',positive(data.reports));
}
function paint(){
 if(!allowed())return;paintNativeReport();hideRegistryPayload();const root=document.querySelector('#fdf-intervention-launcher')?.shadowRoot,hub=document.querySelector('#faTeamWorkspace')?.shadowRoot;
 if(root){const settings=root.getElementById('settings'),toggle=root.getElementById('toggle');ensureStyle(root,true);if(settings)for(const k of kinds){let el=root.querySelector('[data-kind="'+k+'"]');if(!el){el=make(k,false);settings.before(el);}updateBadge(el,data[k],k);}const active=kinds.filter(k=>positive(data[k]));toggle?.classList.toggle('fdf-new',active.length>0);if(toggle){const title='Interventions'+(active.length?' — '+active.map(k=>labels[k]+' : '+data[k]).join(' · '):'');toggle.title=title;toggle.setAttribute('aria-label',title);}}
 if(hub){ensureStyle(hub,false);const report=hub.getElementById('staffReports');if(report){report.classList.add('fdf-notice');report.dataset.kind='reports';updateBadge(report,data.reports,'reports');for(const k of ['signalements','vitrine']){let el=hub.querySelector('.top [data-kind="'+k+'"]');if(!el){el=make(k,true);report.before(el);if(k==='signalements')el.addEventListener('click',e=>navigateSignalements(e,hub));}updateBadge(el,data[k],k);}}const pm=hub.getElementById('staffPm');if(pm)updateBadge(pm,data.pm,'pm');}window.dispatchEvent(new Event('fdf:notifications-update'));
}
function setData(v){if(!v||typeof v!=='object')return;for(const k of ['reports','pm'])if(v[k]===null||isCount(v[k]))data[k]=v[k];if(Array.isArray(v.ids)){data.ids=[...new Set([...v.ids.filter(Number.isSafeInteger),...pendingSignals])];data.signalDetails=v.signalDetails&&typeof v.signalDetails==='object'?v.signalDetails:data.signalDetails;data.signalements=v.signalements===null&&!pendingSignals.size?null:unread();}if(Array.isArray(v.vitrineIds)){data.vitrineIds=v.vitrineIds.filter(id=>Number.isSafeInteger(id)&&id>vitrineBaseline);data.vitrineKinds=v.vitrineKinds&&typeof v.vitrineKinds==='object'?v.vitrineKinds:{};data.vitrineDetails=v.vitrineDetails&&typeof v.vitrineDetails==='object'?v.vitrineDetails:data.vitrineDetails;data.vitrine=v.vitrine===null?null:unseen(data.vitrineIds,vitrineSeenKey).length;}markVitrinePage();paint();}
function markSeen(ids){if(!allowed()||!Array.isArray(ids))return;saveSeen(seenKey,ids);if(data.signalements!==null)data.signalements=unread();paint();}
function publish(){try{localStorage.setItem(cacheKey,JSON.stringify({at:last,data}));}catch{}}
function notifySignal(id){id=Number(id);if(!allowed()||!Number.isSafeInteger(id)||id<=0)return;pendingSignals.add(id);const cached=safeJSON(cacheKey,null);if(cached?.data)setData(cached.data);data.ids=[...new Set([...data.ids,id])];data.signalements=unread();paint();publish();}
async function poll(force){
 const cached=safeJSON(cacheKey,null),now=Date.now();if(cached&&Number.isFinite(cached.at)&&cached.at<=now&&now-cached.at<(force?5000:25000)){last=cached.at;setData(cached.data);return;}
 if(cached?.data)setData(cached.data);
 const jobs=[
 ['reports',nativeReports],['signalements',signalIds],['vitrine',vitrineIds],['pm',()=>doc('/').then(pmCount)]
 ];
 await Promise.allSettled(jobs.map(async ([kind,run])=>{const value=await run();if(kind==='signalements'){for(const id of value.ids)pendingSignals.delete(id);data.ids=[...new Set([...value.ids,...pendingSignals])];data.signalDetails=value.details;data.signalements=unread();}else if(kind==='vitrine'){data.vitrineIds=value.map(r=>r.id);data.vitrineKinds=Object.fromEntries(value.map(r=>[r.id,r.kind]));data.vitrineDetails=Object.fromEntries(value.map(r=>[r.id,{member:r.member,title:r.title}]));data.vitrine=unseen(data.vitrineIds,vitrineSeenKey).length;markVitrinePage();}else if(isCount(value)){data[kind]=value;}else return;paint();publish();}));last=Date.now();publish();
}
async function refresh(force=false){if(!allowed()||busy||document.hidden||Date.now()-last<(force?5000:25000))return;busy=true;try{if(navigator.locks?.request)await navigator.locks.request('fdf-mod-alerts-refresh:'+uid,{ifAvailable:true},async lock=>{if(lock)await poll(force);else{const cached=safeJSON(cacheKey,null);if(cached?.data)setData(cached.data);}});else await poll(force);}catch{}finally{busy=false;}}
function snapshot(){
 if(!allowed())return null;
 const signalUnread=new Set(unseen(data.ids,seenKey)),vitrineUnread=new Set(unseen(data.vitrineIds,vitrineSeenKey));
 const entries=[...data.ids.map(id=>({id,kind:'signalements',unread:signalUnread.has(id),member:data.signalDetails[id]||null,date:data.signalDetails[id]?.date||''})),...data.vitrineIds.map(id=>({id,kind:'vitrine',unread:vitrineUnread.has(id),type:data.vitrineKinds[id],member:data.vitrineDetails[id]?.member||null,title:data.vitrineDetails[id]?.title||'',date:data.vitrineDetails[id]?.member?.date||''}))].sort((a,b)=>b.id-a.id);
 return {counts:Object.fromEntries(['pm',...kinds].map(k=>[k,data[k]])),entries,vitrineAccess};
}
window.FDFModNotifications=Object.freeze({refresh,markSeen,notifySignal,markVitrineSeen,snapshot});
window.addEventListener('storage',e=>{if(e.key===cacheKey){const value=safeJSON(cacheKey,null);if(value){last=value.at||last;setData(value.data);}}else if(e.key===seenKey||e.key===vitrineSeenKey){if(data.signalements!==null)data.signalements=unread();if(data.vitrine!==null)data.vitrine=unseen(data.vitrineIds,vitrineSeenKey).length;paint();}});
window.addEventListener('focus',()=>{paint();refresh(true);});document.addEventListener('visibilitychange',()=>{if(!document.hidden){paint();refresh(true);}});setInterval(()=>{paint();refresh();},30000);new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&['faTeamWorkspace','fdf-intervention-launcher'].includes(n.id))))paint();}).observe(document.body,{childList:true});const cached=safeJSON(cacheKey,null);if(cached?.data){setData(cached.data);last=cached.at;}paint();refresh();
})();



