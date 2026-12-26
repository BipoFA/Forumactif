/* FdF V2027 / notifications de modération, pilote Bipo uniquement. */
(function(){
'use strict';
const allowed=()=>location.origin==='https://forum.forumactif.com'&&window.top===window&&Number(window._userdata?.user_id)===112158&&[1,2].includes(Number(window._userdata?.user_level));
if(!allowed()||window.FDFModNotifications)return;
const seenKey='fdf-signals-seen-v2:112158',cacheKey='fdf-mod-alerts-v3:112158';
const kinds=['reports','signalements','vitrine'],defaults={reports:null,signalements:null,vitrine:null,pm:null,ids:[],pulseUntil:0};
const safeJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
try{localStorage.removeItem('fdf-mod-alerts-simulation-v1:112158');}catch{}
let busy=false,last=0,data={...defaults},timer=0;
const icons={reports:'M5 21V3m0 1h14l-3 5 3 5H5',signalements:'M12 3 2 20h20L12 3zM12 9v4m0 3h.01',vitrine:'M3 9l2-5h14l2 5M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 15v6h14v-6M10 21v-6h4v6'};
const labels={reports:'Rapports de modération',signalements:'Signalements',vitrine:'Signalements de la Vitrine (outil à venir)',pm:'Messagerie privée'};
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

function pmCount(d){
 const link=d.querySelector('#page-header a.mainmenu[href*="/privmsg"],a.mainmenu[href*="/privmsg"]')||d.querySelector('#fdf-pm-link');if(!link)return null;
 const im=link.querySelector('img'),t=[link.textContent,link.getAttribute('aria-label'),im?.alt,im?.title].filter(Boolean).join(' '),m=t.match(/(\d+)\s+(?:nouveaux?\s+)?messages?(?:\s+privés?)?(?:\s+non\s+lus?)?/i)||t.match(/\((\d+)\)/);if(m)return Number(m[1]);
 const badge=link.querySelector('#fdf-pm-badge');if(badge&&!badge.hidden&&/^\d+$/.test(badge.textContent.trim()))return Number(badge.textContent.trim());return im?.id==='i_icon_mini_new_message'||link.classList.contains('has-unread')||/non\s+lu|nouveau\s+message/i.test(t)?'?':0;
}
const isCount=v=>Number.isSafeInteger(v)&&v>=0||typeof v==='string'&&(/^[1-9]\d*\+$/.test(v)||v==='?');
const positive=v=>isCount(v)&&v!==0;
const numeric=v=>v==='?'?1:Number.parseInt(v,10)||0;
function unread(ids=data.ids){const seen=new Set(safeJSON(seenKey,[]));return ids.filter(id=>!seen.has(id)).length;}
function updateBadge(el,count,kind){
 if(!el)return;const b=el.querySelector('.fdf-notice-count,.staff-counter'),active=positive(count);el.hidden=false;el.classList.toggle('has-unread',active);if(b){b.hidden=!active;b.textContent=active?(count==='?'?'•':numeric(count)>99?'99+':String(count)):'';}const label=labels[kind]||(el.dataset.noticeLabel||'Notification');el.title=label+(active?' ('+(count==='?'?'nouveau message':count+' à consulter')+')':count===null&&kind!=='vitrine'?' — compteur indisponible':'');el.setAttribute('aria-label',el.title);
}
function make(kind,workspace){const a=document.createElement(kind==='vitrine'?'button':'a');a.className=(workspace?'icon-button staff-shortcut':'op')+' fdf-notice';a.dataset.kind=kind;if(kind==='vitrine'){a.type='button';a.disabled=true;a.setAttribute('aria-disabled','true');}else a.href=links[kind];a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[kind]+'"/></svg><span class="'+(workspace?'staff-counter':'fdf-notice-count')+'" hidden></span>';return a;}
const palette='.fdf-notice{position:relative;text-decoration:none!important;flex:none}.fdf-notice-count[hidden],.staff-counter[hidden]{display:none!important}.fdf-notice[data-kind="reports"],#staffReports.fdf-notice{color:#b34e36!important;--fdf-color:#bb523a}.fdf-notice[data-kind="signalements"]{color:#ad610c!important;--fdf-color:#c46b11}.fdf-notice[data-kind="vitrine"]{color:#8253b4!important;--fdf-color:#8253b4}.fdf-notice[data-kind="vitrine"]:disabled{opacity:1!important;cursor:default!important}.fdf-notice[data-kind] .staff-counter,.fdf-notice[data-kind] .fdf-notice-count{background:var(--fdf-color)!important}:host([data-theme=dark]) .fdf-notice[data-kind="reports"],:host([data-theme=dark]) #staffReports.fdf-notice{color:#ffa08c!important}:host([data-theme=dark]) .fdf-notice[data-kind="signalements"]{color:#ffc079!important}:host([data-theme=dark]) .fdf-notice[data-kind="vitrine"]{color:#d2a8ff!important}.fdf-notice-count{position:absolute;top:-5px;right:-5px;border-radius:20px;padding:1px 4px;font-size:10px;font-weight:700;color:white;min-width:15px;text-align:center;line-height:1.2}.fdf-notice[data-kind="vitrine"]:disabled svg{opacity:1}';
function ensureStyle(root,launcher){if(root.getElementById('fdf-notice-css'))return;const style=document.createElement('style');style.id='fdf-notice-css';style.textContent=palette+(launcher?' header{gap:5px!important}header strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.launcher.fdf-new{animation:fdfPulse 1.8s ease-in-out infinite}@keyframes fdfPulse{0%,100%{box-shadow:0 0 0 0 #e99537aa}50%{box-shadow:0 0 0 7px #e9953700}}@media(prefers-reduced-motion:reduce){.launcher.fdf-new{animation:none;outline:2px solid #e99537;outline-offset:3px}}':'');root.append(style);}
function hideRegistryPayload(){if(!/^\/t414318(?:p\d+)?(?:-|$)/.test(location.pathname))return;for(const el of document.querySelectorAll('.post .content span')){if(/^FDFSIG(?:STATE)?[12]:[a-f0-9]+$/i.test(el.textContent.trim())){el.hidden=true;el.style.setProperty('display','none','important');}}}

function navigateSignalements(e,hub){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const nav=hub.querySelector('[data-page="signalements"]');if(!nav)return;e.preventDefault();nav.click();const panel=hub.getElementById('signalementsContent');if(data.signalements>0&&panel?.dataset.initialized&&!panel.querySelector('textarea:not(:disabled)')?.value&&!Array.from(panel.querySelectorAll('textarea')).some(t=>t.value.trim())){const refresh=panel.querySelector('[data-refresh]');if(refresh&&!refresh.disabled)refresh.click();}}
function paint(){
 if(!allowed())return;hideRegistryPayload();const root=document.querySelector('#fdf-intervention-launcher')?.shadowRoot,hub=document.querySelector('#faTeamWorkspace')?.shadowRoot;
 if(root){const settings=root.getElementById('settings'),toggle=root.getElementById('toggle');ensureStyle(root,true);if(settings)for(const k of kinds){let el=root.querySelector('[data-kind="'+k+'"]');if(!el){el=make(k,false);settings.before(el);}updateBadge(el,data[k],k);}const pulse=data.pulseUntil>Date.now();toggle?.classList.toggle('fdf-new',pulse);if(toggle)toggle.title='Interventions';clearTimeout(timer);if(pulse)timer=setTimeout(paint,Math.max(1,data.pulseUntil-Date.now()));}
 if(hub){ensureStyle(hub,false);const report=hub.getElementById('staffReports');if(report){report.classList.add('fdf-notice');report.dataset.kind='reports';updateBadge(report,data.reports,'reports');for(const k of ['signalements','vitrine']){let el=hub.querySelector('.top [data-kind="'+k+'"]');if(!el){el=make(k,true);report.before(el);if(k==='signalements')el.addEventListener('click',e=>navigateSignalements(e,hub));}updateBadge(el,data[k],k);}}const pm=hub.getElementById('staffPm');if(pm)updateBadge(pm,data.pm,'pm');}
}
function setData(v){if(!v||typeof v!=='object')return;for(const k of ['reports','pm'])if(v[k]===null||isCount(v[k]))data[k]=v[k];if(Array.isArray(v.ids)){data.ids=v.ids.filter(Number.isSafeInteger);if(v.signalements===null)data.signalements=null;else data.signalements=unread();}if(Number.isFinite(v.pulseUntil))data.pulseUntil=Math.min(v.pulseUntil,Date.now()+10000);paint();}
function markSeen(ids){if(!allowed()||!Array.isArray(ids))return;const all=new Set([...safeJSON(seenKey,[]),...ids.filter(Number.isSafeInteger)]);try{localStorage.setItem(seenKey,JSON.stringify([...all].slice(-10000)));}catch{}if(data.signalements!==null)data.signalements=unread();paint();}
async function poll(force){
 const cached=safeJSON(cacheKey,null),now=Date.now();if(cached&&Number.isFinite(cached.at)&&cached.at<=now&&now-cached.at<(force?10000:45000)){last=cached.at;setData(cached.data);return;}
 const results=await Promise.allSettled([doc('/report').then(reportCount),signalIds(),doc('/').then(pmCount)]);
 const previous=cached?.data||data, next={...data};let alert=false;
 for(const [k,i] of [['reports',0],['pm',2]]){const r=results[i];if(r.status==='fulfilled'&&isCount(r.value)){if(k==='reports'&&numeric(r.value)>numeric(previous[k]))alert=true;next[k]=r.value;}}
 if(results[1].status==='fulfilled'){const ids=results[1].value;next.ids=ids;next.signalements=unread(ids);const old=new Set(previous.ids||[]),seen=new Set(safeJSON(seenKey,[]));if(ids.some(id=>!old.has(id)&&!seen.has(id)))alert=true;}
 next.pulseUntil=alert?Date.now()+7200:Math.max(data.pulseUntil||0,previous.pulseUntil||0);last=Date.now();setData(next);try{localStorage.setItem(cacheKey,JSON.stringify({at:last,data}));}catch{}
}
async function refresh(force=false){if(!allowed()||busy||document.hidden||Date.now()-last<(force?10000:45000))return;busy=true;try{if(navigator.locks?.request)await navigator.locks.request('fdf-mod-alerts-refresh:112158',{ifAvailable:true},async lock=>{if(lock)await poll(force);else{const cached=safeJSON(cacheKey,null);if(cached?.data)setData(cached.data);}});else await poll(force);}catch{}finally{busy=false;}}
window.FDFModNotifications=Object.freeze({refresh,markSeen});
window.addEventListener('storage',e=>{if(e.key===cacheKey){const value=safeJSON(cacheKey,null);if(value){last=value.at||last;setData(value.data);}}else if(e.key===seenKey){if(data.signalements!==null)data.signalements=unread();paint();}});
window.addEventListener('focus',()=>{paint();refresh(true);});document.addEventListener('visibilitychange',()=>{if(!document.hidden){paint();refresh(true);}});setInterval(()=>{paint();refresh();},60000);new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&['faTeamWorkspace','fdf-intervention-launcher'].includes(n.id))))paint();}).observe(document.body,{childList:true});const cached=safeJSON(cacheKey,null);if(cached?.data&&Date.now()-cached.at<60000){setData(cached.data);last=cached.at;}paint();refresh();
})();
