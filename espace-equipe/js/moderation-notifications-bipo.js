/* FdF V2027 / notifications de modération, pilote Bipo uniquement. */
(function(){
'use strict';
const allowed=()=>location.origin==='https://forum.forumactif.com'&&window.top===window&&Number(window._userdata?.user_id)===112158&&[1,2].includes(Number(window._userdata?.user_level));
if(!allowed()||window.FDFModNotifications)return;
const seenKey='fdf-signals-seen-v2:112158',cacheKey='fdf-mod-alerts-v2:112158';
const safeJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
let busy=false,last=0,data={reports:null,signalements:null,vitrine:null,ids:[]};
const icons={reports:'M5 21V3m0 1h14l-3 5 3 5H5',signalements:'M12 3 2 20h20L12 3zM12 9v4m0 3h.01',vitrine:'M3 9l2-5h14l2 5M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 15v6h14v-6M10 21v-6h4v6'};
const labels={reports:'Rapports de modération',signalements:'Signalements',vitrine:'Signalements de la Vitrine'};
const links={reports:'/report',signalements:'/h16-espace-equipe-forumactif#signalements'};
const doc=async path=>{const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Lecture indisponible');return new DOMParser().parseFromString(await r.text(),'text/html');};
function reportCount(d){
 const table=[...d.querySelectorAll('table')].find(t=>{const h=[...t.querySelectorAll('th')].map(e=>e.textContent.trim().toLowerCase());return h.includes('rapport')&&h.some(x=>x==='etat'||x==='état');});
 const cells=[...(table||d).querySelectorAll('td.posts')];if(!table&&!cells.length)return /aucun\s+rapport/i.test(d.body?.textContent||'')?0:null;
 const n=cells.filter(e=>/^non\s+lu$/i.test(e.textContent.trim())).length;const more=[...d.querySelectorAll('.pagination a[href]')].some(a=>/start=\d+/.test(a.getAttribute('href')||''));return n&&more?String(n)+'+':n;
}
async function signalIds(){
 let queue=['/t414318-'],visited=new Set(),ids=new Set(),total=1;
 while(queue.length){const path=queue.shift(),offset=path.match(/^\/t414318p(\d+)-/)?.[1]||'0';if(visited.has(offset))continue;if(visited.size>=100)throw Error('Registre trop long');visited.add(offset);const page=await doc(path);
 if(!page.querySelector('p a[href^="/f110-"]')||!page.querySelector('.post a[href*="mode=editpost"]'))throw Error('Registre privé inaccessible');
 if(offset==='0'&&!page.querySelector('#p3445526 .content')?.textContent.includes('Registre technique expérimental V2027'))throw Error('Registre non reconnu');
 for(const p of page.querySelectorAll('.post[id^="p"]')){const author=p.querySelector('.postprofile a[href^="/u"]');if(author?.getAttribute('href')!=='/u112158')continue;const text=p.querySelector('.content')?.textContent||'';const m=[...text.matchAll(/FDFSIG[12]:([a-f0-9]+)/g)];if(m.length===1){const id=Number(p.id.slice(1));if(Number.isSafeInteger(id))ids.add(id);}}
 for(const pag of page.querySelectorAll('.pagination')){const m=pag.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(m)total=Math.max(total,Number(m[1]));for(const a of pag.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),location.origin);if(u.origin===location.origin&&/^\/t414318(?:p\d+)?-/.test(u.pathname))queue.push(u.pathname);}}
 }if(visited.size<total)throw Error('Registre incomplet');return [...ids];
}
function unread(){const seen=new Set(safeJSON(seenKey,[]));return data.ids.filter(id=>!seen.has(id)).length;}
function updateBadge(el,count,hide=true){
 if(!el)return;const b=el.querySelector('.fdf-notice-count,.staff-counter');const active=count!==null&&count!==0;
 if(hide)el.hidden=!active;el.classList.toggle('has-unread',active);if(b){b.hidden=!active;b.textContent=active?(Number(count)>99?'99+':String(count)):'';}const label=el.dataset.noticeLabel||labels[el.dataset.kind]||'Rapports de modération';el.title=label+(active?' ('+count+' à consulter)':'');el.setAttribute('aria-label',el.title);
}
function make(kind,workspace){const a=document.createElement('a');a.className=workspace?'icon-button staff-shortcut fdf-notice':'op fdf-notice';a.dataset.kind=kind;a.dataset.noticeLabel=labels[kind];a.hidden=true;a.href=links[kind]||'#';if(kind==='vitrine')a.addEventListener('click',e=>e.preventDefault());a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[kind]+'"/></svg><span class="'+(workspace?'staff-counter':'fdf-notice-count')+'" hidden></span>';return a;}
function hideRegistryPayload(){if(!/^\/t414318(?:p\d+)?(?:-|$)/.test(location.pathname))return;for(const el of document.querySelectorAll('.post .content span')){if(!el.children.length&&/^FDFSIG(?:STATE)?[12]:[a-f0-9]+$/i.test(el.textContent.trim())){el.hidden=true;el.style.setProperty('display','none','important');}}}
function paint(){
 if(!allowed())return;hideRegistryPayload();
 const root=document.querySelector('#fdf-intervention-launcher')?.shadowRoot,hub=document.querySelector('#faTeamWorkspace')?.shadowRoot;
 if(root){const settings=root.getElementById('settings'),toggle=root.getElementById('toggle');
 if(settings&&!root.querySelector('[data-kind="reports"]')){const style=document.createElement('style');style.textContent='.fdf-notice{position:relative;text-decoration:none}.fdf-notice[hidden],.fdf-notice-count[hidden]{display:none!important}.fdf-notice-count{position:absolute;top:-5px;right:-5px;border-radius:20px;padding:1px 4px;font-size:10px;font-weight:700;color:white;background:#bb523a;min-width:15px;text-align:center}.launcher.fdf-new{animation:fdfPulse 1.8s ease-in-out infinite}@keyframes fdfPulse{0%,100%{box-shadow:0 0 0 0 #e99537aa}50%{box-shadow:0 0 0 7px #e9953700}}@media(prefers-reduced-motion:reduce){.launcher.fdf-new{animation:none;outline:2px solid #e99537;outline-offset:3px}}';root.append(style);for(const k of ['reports','signalements','vitrine'])settings.before(make(k,false));}
 for(const k of ['reports','signalements','vitrine'])updateBadge(root.querySelector('[data-kind="'+k+'"]'),data[k]);toggle?.classList.toggle('fdf-new',['reports','signalements','vitrine'].some(k=>data[k]!==null&&data[k]!==0));}
 if(hub){const report=hub.getElementById('staffReports');if(report&&!hub.querySelector('[data-kind="signalements"]')){for(const k of ['signalements','vitrine'])report.before(make(k,true));}
 if(report&&data.reports!==null)updateBadge(report,data.reports,false);for(const k of ['signalements','vitrine'])updateBadge(hub.querySelector('[data-kind="'+k+'"]'),data[k]);}
}
function setData(v){data={...data,...v};if(Array.isArray(data.ids)&&data.signalements!==null)data.signalements=unread();paint();}
function markSeen(ids){if(!allowed()||!Array.isArray(ids))return;const all=new Set([...safeJSON(seenKey,[]),...ids.filter(Number.isSafeInteger)]);try{localStorage.setItem(seenKey,JSON.stringify([...all].slice(-10000)));}catch{}if(data.signalements!==null)data.signalements=unread();paint();}
async function refresh(force=false){if(!allowed()||busy||document.hidden||!force&&Date.now()-last<45000)return;const local=safeJSON(cacheKey,null);if(!force&&local&&Date.now()-local.at<45000){last=local.at;setData(local.data);return;}busy=true;last=Date.now();try{const results=await Promise.allSettled([doc('/report').then(reportCount),signalIds()]);const result={reports:results[0].status==='fulfilled'?results[0].value:null,signalements:results[1].status==='fulfilled'?0:null,ids:results[1].status==='fulfilled'?results[1].value:[]};setData(result);try{localStorage.setItem(cacheKey,JSON.stringify({at:last,data}));}catch{}}finally{busy=false;}}
window.FDFModNotifications=Object.freeze({refresh,markSeen});
window.addEventListener('storage',e=>{if(e.key===cacheKey){const value=safeJSON(cacheKey,null);if(value)setData(value.data);}else if(e.key===seenKey){if(data.signalements!==null)data.signalements=unread();paint();}});
window.addEventListener('focus',()=>refresh());document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>refresh(),60000);paint();refresh();
})();
