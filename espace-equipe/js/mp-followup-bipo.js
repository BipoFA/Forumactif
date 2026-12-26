/* Suivi personnel des MP V2027 — équipe FdF, données locales, migration non destructive d'Ea. */
(function(){
'use strict';
const uid=Number(window._userdata?.user_id);
if(location.origin!=='https://forum.forumactif.com'||window.top!==window||!Number.isSafeInteger(uid)||uid<1||![1,2].includes(Number(window._userdata?.user_level))||location.pathname!=='/privmsg')return;
const query=new URLSearchParams(location.search),folder=query.get('folder')||'inbox',mode=query.get('mode')||'';
if(!['inbox','outbox','sentbox','savebox'].includes(folder)||!['','read'].includes(mode))return;
if(window.__fdfMpFollowupStarted)return;
window.__fdfMpFollowupStarted=true;
function init(root){
if(root.querySelector('[data-fdf-mp-followup]'))return;
// Les favoris et le suivi peuvent être activés indépendamment.
let flags=[];try{const v=JSON.parse(localStorage.getItem('fdf-trames-personal-order-v1:'+uid)||'{}')?.[JSON.stringify(['global','options',''])];if(Array.isArray(v))flags=v;}catch{}
const followupEnabled=!flags.includes('disable-mp-followup');
let favoritesEnabled=!flags.includes('disable-mp-favorites');
if(!followupEnabled){const st=document.createElement('style');st.textContent='#main-content img.slvd{display:none!important}';document.head.append(st);}
if(!followupEnabled&&!favoritesEnabled)return;
const favoriteKey='fdf-mp-favorites-v1:'+uid;
const validPM=v=>typeof v==='string'&&/^[1-9]\d*$/.test(v);
function readFavorites(){const raw=localStorage.getItem(favoriteKey);if(raw===null)return new Set();const list=JSON.parse(raw);if(!Array.isArray(list)||!list.every(validPM))throw Error('Favoris invalides');return new Set(list);}
let favorites=new Set();if(favoritesEnabled){try{favorites=readFavorites();}catch(e){favoritesEnabled=false;console.warn('[Favoris MP V2027] Données conservées.',e.message);}}
if(!followupEnabled&&!favoritesEnabled)return;
const key='fdf-mp-followup-v1:'+uid, labels={pending:'A traiter',progress:'En cours',done:'Traiter'};
const stateIds=Object.keys(labels);
const legacyHash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(31*h+s.charCodeAt(i))|0;return String(h);};
function groupKey(subject,profile){
 const name=subject.trim().replace(/^(?:re:\s*)+/i,'').trim();const value=JSON.stringify([name,profile]);
 let h=2166136261,j=0;for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);h=Math.imul(h^c,16777619);j=(31*j+c)|0;}
 return (h>>>0).toString(16).padStart(8,'0')+(j>>>0).toString(16).padStart(8,'0');
}
const validHash=v=>typeof v==='string'&&/^-?\d{1,10}$/.test(v)&&Number(v)>=-2147483648&&Number(v)<=2147483647;
const validKey=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v);
function legacyCookie(cookie){
 const found=[];
 for(const rawPart of cookie.split(';')){const part=rawPart.trim();if(!part.startsWith('slvdmp='))continue;let raw=part.slice(7);try{raw=decodeURIComponent(raw);}catch{}const tokens=raw.split(',');for(const token of tokens.slice(1,-1))if(validHash(token))found.push(token);}
 return [...new Set(found)];
}
function read(){
 const raw=localStorage.getItem(key);if(raw===null)return {v:1,legacy:[],resolved:[],statuses:{},messages:{}};
 const x=JSON.parse(raw);
 if(x?.v!==1||!Array.isArray(x.legacy)||!Array.isArray(x.resolved)||!x.statuses||typeof x.statuses!=='object'||Array.isArray(x.statuses)||!x.legacy.every(validHash)||!x.resolved.every(validKey)||!Object.entries(x.statuses).every(([k,v])=>validKey(k)&&stateIds.includes(v)))throw Error('Sauvegarde du suivi invalide ; conservation des données existantes.');
 if(x.messages===undefined)x.messages={};else if(!x.messages||typeof x.messages!=='object'||Array.isArray(x.messages)||!Object.entries(x.messages).every(([k,v])=>/^(?:inbox|outbox|sentbox|savebox):\d+$/.test(k)&&validKey(v)))throw Error('Correspondances du suivi invalides.');
 return x;
}
function migrate(state,hashes,items){
 const legacy=new Set([...state.legacy,...hashes]);const resolved=new Set(state.resolved);
 for(const item of items)if(item.aliases.some(alias=>legacy.has(alias)))resolved.add(item.id);
 const messages={...state.messages};for(const item of items)if(item.messageKey)messages[item.messageKey]=item.id;
 return {v:1,legacy:[...legacy],resolved:[...resolved],statuses:{...state.statuses},messages};
}
function statusOf(state,id){return Object.hasOwn(state.statuses,id)?state.statuses[id]:state.resolved.includes(id)?'done':'pending';}
function persist(state){const value=JSON.stringify(state);if(localStorage.getItem(key)!==value)localStorage.setItem(key,value);return state;}
function identity(subject,legacyProfile,profile){
 if(typeof subject!=='string'||!subject.trim()||!profile)return null;
 let u;try{u=new URL(profile,location.origin);}catch{return null;}
 if(u.origin!==location.origin||!/^\/u\d+$/.test(u.pathname))return null;
 const canonical=subject.trim().replace(/^(?:re:\s*)+/i,'').trim();
 return {id:groupKey(subject,u.pathname),aliases:[...new Set([legacyHash(subject.replace('Re: ','')+legacyProfile),legacyHash(canonical+legacyProfile),legacyHash(canonical+u.pathname)])]};
}
const items=[],seen=new WeakSet();
const messageKey=p=>/^\d+$/.test(p||'')?folder+':'+p:null;
function collect(final){
 const fresh=[];
 if(mode==='read'){
  if(items.length)return fresh;
  const title=root.querySelector('.postbody div.h3'),legacyAuthor=root.querySelector('.postprofile dt a[href]');
  const profile=legacyAuthor||title?.closest('.postbody')?.querySelector(':scope > div:not(.content) a[href^="/u"] > img#i_icon_profile')?.closest('a');
  const anchor=root.querySelector('.buttons')||title,k=messageKey(query.get('p'));
  let known;try{known=followupEnabled&&k&&read().messages[k];}catch(e){if(!favoritesEnabled)return fresh;}
  if(title&&anchor&&(final||profile||known)){const href=profile?.getAttribute('href');const derived=folder==='inbox'&&href?identity(title.textContent,legacyAuthor?.getAttribute('href')??'undefined',href):null;const item=known?{id:known,aliases:derived?.id===known?derived.aliases:[]}:derived;const pmId=query.get('p');if(item||(favoritesEnabled&&validPM(pmId)))fresh.push({...item,anchor,read:true,row:null,messageKey:k,pmId});}
 }else{
  for(const link of root.querySelectorAll('dl.icon a.topictitle')){
   const row=link.closest('li.row'),p=link.parentElement,oldProfile=p.querySelector('span a'),profile=p.querySelector('span a[href^="/u"]');
   // La case native est le dernier élément de la ligne : ne pas traiter une ligne encore incomplète.
   if(!row||seen.has(row)||(!final&&!row.querySelector('dl.icon dd.mark input'))||(!profile&&!favoritesEnabled))continue;
   const item=profile?identity(link.textContent,oldProfile?.getAttribute('href')??'undefined',profile.getAttribute('href')):null;let pmId;try{pmId=new URL(link.getAttribute('href'),location.href).searchParams.get('p');}catch{continue;}
   if(item||(favoritesEnabled&&validPM(pmId))){seen.add(row);fresh.push({...item,anchor:link,row,read:false,messageKey:messageKey(pmId),pmId});}
  }
 }
 items.push(...fresh);return fresh;
}
let state,filter='all',filterControl=null,count=null,feedback=null;
function refreshState(){
 const current=read(),legacy=legacyCookie(document.cookie);
 // La coche native est un second témoin de l'état historique, jamais une écriture dans le cookie.
 const old=[...root.querySelectorAll('img.slvd:not(.not)')].map(e=>e.getAttribute('title')).filter(validHash);
 return persist(migrate(current,[...legacy,...old],items.filter(item=>item.id)));
}
let showStatus=followupEnabled;
const style=document.createElement('style');style.textContent=
'.fdf-mp-managed img.slvd,.fdf-mp-reading img.slvd{display:none!important}.fdf-mp-filtered{display:none!important}'+
'.fdf-mp-control{display:inline-flex!important;align-items:center;gap:6px;margin:2px 6px;vertical-align:middle;max-width:100%;font-size:12px;line-height:1.3}.fdf-mp-control select,.fdf-mp-toolbar select{border:1px solid #c7d4da!important;border-radius:6px!important;padding:4px 8px!important;font:600 12px/1.3 system-ui,sans-serif!important;max-width:100%;cursor:pointer;min-height:27px;color:#42505b;background:white}.fdf-mp-control select[data-status=pending]{background:#fff5df!important;border-color:#efcf90!important;color:#865913!important}.fdf-mp-control select[data-status=progress]{background:#e8f4fa!important;border-color:#a5d5e8!important;color:#176582!important}.fdf-mp-control select[data-status=done]{background:#e9f6e8!important;border-color:#afd8ab!important;color:#366b26!important}.fdf-mp-control select:focus-visible,.fdf-mp-toolbar select:focus-visible{outline:2px solid #2788ba!important;outline-offset:2px}.fdf-mp-reading .fdf-mp-control{margin:8px 10px 8px 0}.fdf-mp-reading .fdf-mp-control select{min-height:34px}.fdf-mp-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid #d5e0e5;border-radius:7px;background:#f4f8fa;color:#354750;padding:9px 12px;margin:10px 0;font:13px/1.4 system-ui,sans-serif}.fdf-mp-toolbar label{font-weight:600}.fdf-mp-count{margin-left:auto;font-size:12px}.fdf-mp-feedback{font-size:12px;color:#ac3333;display:block;margin:4px 0}.fdf-mp-feedback:empty{display:none}.fdf-mp-reading .fdf-mp-feedback{clear:both}@media(max-width:600px){.fdf-mp-control{display:flex!important;margin:4px 0}.fdf-mp-count{margin-left:0}.fdf-mp-toolbar{gap:7px}}';
style.textContent+='.fdf-mp-grid dl.icon{display:grid!important;grid-template-columns:minmax(0,1fr) max-content 25px;align-items:center;column-gap:8px}.fdf-mp-grid dl.icon>dt{width:auto!important;min-width:0!important;float:none!important;overflow-wrap:anywhere;box-sizing:border-box}.fdf-mp-grid dl.icon>dd.fdf-mp-status-cell{display:flex!important;align-items:center;justify-content:flex-end;float:none!important;border:0!important;padding:0!important;width:auto!important;margin:0!important}.fdf-mp-grid .fdf-mp-control{margin:0!important;display:flex!important;white-space:nowrap}.fdf-mp-grid .fdf-mp-control select{width:105px;min-width:0}.fdf-mp-grid dl.icon>dd.mark{width:25px!important;float:none!important;margin:0!important;padding:0!important;align-self:center;justify-self:center;text-align:center}@media(max-width:600px){.fdf-mp-grid dl.icon{column-gap:4px;grid-template-columns:minmax(0,1fr) max-content 22px}.fdf-mp-grid .fdf-mp-control select{width:92px;padding:4px!important}.fdf-mp-grid dl.icon>dd.mark{width:22px!important}}';style.textContent+='.fdf-mp-star{appearance:none!important;display:inline-grid!important;place-items:center;flex:none;width:28px;height:28px;margin:0!important;padding:0!important;border:0!important;border-radius:6px!important;background:transparent!important;color:#a6aeb4!important;cursor:pointer;line-height:1}.fdf-mp-star svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linejoin:round}.fdf-mp-star[aria-pressed=true]{color:#e5a900!important}.fdf-mp-star[aria-pressed=true] svg{fill:#ffd34d;stroke:#c58d00}.fdf-mp-star:hover{background:#ffdf6e33!important;color:#c58d00!important}.fdf-mp-star:focus-visible{outline:2px solid #2788ba!important;outline-offset:2px}@media(max-width:600px){.fdf-mp-star{width:24px;height:27px}.fdf-mp-star svg{width:18px;height:18px}}';document.head.append(style);
function opt(value,label){const e=document.createElement('option');e.value=value;e.textContent=label;return e;}
function message(text){if(feedback)feedback.textContent=text;}
function paint(){
 const n={all:items.length,pending:0,progress:0,done:0,favorites:0};
 for(const item of items){
  const status=item.select?statusOf(state,item.id):null,starred=!!item.star&&favorites.has(item.pmId);
  if(status){n[status]++;item.select.value=status;item.select.dataset.status=status;item.select.title='Suivi personnel : '+labels[status];}
  if(starred)n.favorites++;
  if(item.star){item.star.setAttribute('aria-pressed',String(starred));item.star.title=starred?'Retirer des favoris':'Ajouter aux favoris';}
  item.row?.classList.toggle('fdf-mp-filtered',filter!=='all'&&(filter==='favorites'?!starred:filter!==status));
 }
 if(filterControl){for(const o of filterControl.options)o.textContent=(o.value==='all'?(showStatus?'Tous les statuts':'Tous les messages'):o.value==='favorites'?'Favoris':labels[o.value])+' ('+n[o.value]+')';filterControl.value=filter;count.textContent=n[filter]+' sur '+n.all+' messages privés sur cette page';}
}
function mountItems(fresh){
for(const item of fresh){
 const wrap=document.createElement('span');wrap.className='fdf-mp-control';wrap.dataset.fdfMpFollowup='';
 if(item.read&&showStatus&&item.id){const caption=document.createElement('span');caption.textContent='Suivi personnel';wrap.append(caption);}
 if(favoritesEnabled&&validPM(item.pmId)){
  const star=document.createElement('button');star.type='button';star.className='fdf-mp-star';star.setAttribute('aria-label','Message privé favori');star.setAttribute('aria-pressed','false');star.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.7l2.9 6.1 6.8.9-4.9 4.8 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.8 6.8-.9z"/></svg>';item.star=star;wrap.append(star);
  star.addEventListener('click',()=>{try{const next=readFavorites();if(next.has(item.pmId))next.delete(item.pmId);else next.add(item.pmId);localStorage.setItem(favoriteKey,JSON.stringify([...next]));favorites=next;message('');paint();}catch(e){message('Enregistrement du favori impossible. Les données existantes sont conservées.');paint();}});
 }
 if(showStatus&&item.id){
  const select=document.createElement('select');select.setAttribute('aria-label','Statut du suivi personnel du MP');
  for(const id of stateIds)select.append(opt(id,labels[id]));item.select=select;wrap.append(select);
  select.addEventListener('change',()=>{try{const next=refreshState();next.statuses[item.id]=select.value;state=persist(next);message('');paint();}catch(e){message('Enregistrement impossible. Le suivi précédent est conservé.');paint();}});
 }
 if(!item.star&&!item.select)continue;
 item.wrap=wrap;
 if(item.row){const mark=item.row.querySelector('dl.icon dd.mark');if(mark){const cell=document.createElement('dd');cell.className='fdf-mp-status-cell';cell.append(wrap);mark.before(cell);item.row.classList.add('fdf-mp-grid');}else item.anchor.after(wrap);if(item.select)item.row.classList.add('fdf-mp-managed');}else{item.anchor.after(wrap);if(item.select)root.classList.add('fdf-mp-reading');}
}
}
function mountToolbar(){
if(feedback||!items.some(item=>item.wrap))return;
feedback=document.createElement('span');feedback.className='fdf-mp-feedback';feedback.setAttribute('role','status');
if(mode==='read'){items.find(item=>item.wrap).wrap.after(feedback);}else{
 const list=items[0].row.parentElement,bar=document.createElement('div'),label=document.createElement('label');
 bar.className='fdf-mp-toolbar';bar.dataset.fdfMpFollowup='';label.textContent=showStatus?'Suivi des messages privés :':'Messages privés :';label.htmlFor='fdf-mp-filter';
 filterControl=document.createElement('select');filterControl.id='fdf-mp-filter';filterControl.append(opt('all',showStatus?'Tous les statuts':'Tous les messages'));if(showStatus)filterControl.append(...stateIds.map(id=>opt(id,labels[id])));if(favoritesEnabled)filterControl.append(opt('favorites','Favoris'));
 count=document.createElement('span');count.className='fdf-mp-count';count.setAttribute('aria-live','polite');bar.append(label,filterControl,count);const header=list.previousElementSibling;if(header?.matches('ul.topiclist'))header.before(bar);else list.before(bar);bar.after(feedback);
 filterControl.addEventListener('change',()=>{filter=filterControl.value;paint();});
}
}
function refresh(){try{if(showStatus)state=refreshState();if(favoritesEnabled)favorites=readFavorites();paint();message('');}catch(e){message('Données locales momentanément indisponibles ; les données existantes sont conservées.');}}
function renderBatch(final=false){
 const fresh=collect(final);
 if(!fresh.length){if(final&&items.length)refresh();return;}
 if(showStatus){try{state=refreshState();}catch(e){console.warn('[Suivi MP V2027] Migration interrompue ; ancien outil conservé.',e.message);if(!state)showStatus=false;}}
 mountItems(fresh);mountToolbar();paint();
}
let observer;
function finish(){observer?.disconnect();renderBatch(true);}
if(document.readyState==='loading'){
 observer=new MutationObserver(()=>renderBatch(false));observer.observe(root,{childList:true,subtree:true});
 document.addEventListener('DOMContentLoaded',finish,{once:true});renderBatch(false);
}else finish();
window.addEventListener('storage',e=>{if(e.key===key||e.key===favoriteKey)refresh();});window.addEventListener('focus',refresh);
// Les anciens marqueurs d'Ea peuvent être insérés après le premier lot.
if(document.readyState!=='complete')window.addEventListener('load',()=>{if(items.length)refresh();},{once:true});
}
let waiting,mounted=false;
function boot(){if(mounted)return true;const root=document.querySelector('#main-content');if(!root)return false;waiting?.disconnect();mounted=true;init(root);return true;}
if(!boot()&&document.readyState==='loading'){
 waiting=new MutationObserver(boot);waiting.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('DOMContentLoaded',()=>{waiting?.disconnect();boot();},{once:true});
}
})();