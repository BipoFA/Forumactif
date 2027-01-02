/* Chargement de l'espace équipe. La configuration et les permissions résident sur le forum. */
(function () {
  'use strict';
  let cfg = window.FATeamConfig;
  if (!cfg || cfg.enabled !== true || !['xoumi.forumactif.com','forum.forumactif.com'].includes(location.hostname) || /^\/admin(?:\/|$)/.test(location.pathname)) return;
  if (window.__faTeamLoaderStarted) return;
  window.__faTeamLoaderStarted = true;
  const loaderUrl = new URL(document.currentScript.src);
  const base = new URL('./', loaderUrl);
  const requestedVersion = loaderUrl.searchParams.get('v') || '';
  const version = /^[a-f0-9]{7,64}$|^\d{10,16}$/.test(requestedVersion) ? requestedVersion : String(Date.now());
  const assetUrl = path => {
    const url = new URL(path, base);
    url.searchParams.set('v', ['js/workspace-shell.js','js/notifications.js'].includes(path) ? '20270102-workspace-ui-v10' : path==='js/espace-equipe.js' ? '20270102-workspace-ui-v9' : path==='js/moderation-notifications-bipo.js' ? '20270102-workspace-ui-v4' : ['js/signalements-staff-bipo.js','js/vitrine-gestion.js'].includes(path) ? '20270102-dashboard-v3' : path==='js/suggestions-statistiques.js' ? '20261228-vitrine-v39' : path==='js/interventions.js' ? '20261230-lock-url-v1' : path==='js/suggestions.js' ? '20261228-ui-v2' : location.hostname==='forum.forumactif.com' && ['js/espace-equipe.js','js/signalements-membres-bipo.js'].includes(path) ? '20261227-signalements-fixes-v1' : location.hostname==='forum.forumactif.com' && path==='js/moderation-messages.js' ? '20261230-edit-check-v2' : version);
    return url;
  };
  const allowedBase = 'https://bipofa.github.io/Forumactif/espace-equipe/';
  if (base.href !== allowedBase) return;
  // Évite le flash des anciens outils pendant l’initialisation de la liste des sujets.
  const forumList = location.hostname === 'forum.forumactif.com' && window.top === window && /^\/f\d+(?:p\d+)?(?:-|$)/.test(location.pathname);
  // Les badges sont positionnés avant les lectures asynchrones des droits du module.
  // Le style reste en place toute la durée de la page pour empêcher un saut lors de sa relève.
  function alignTopicBadges(){
    if(!forumList || ![1,2].includes(Number(window._userdata?.user_level)) || document.getElementById('fa-qm-badge-early'))return;
    const style=document.createElement('style');style.id='fa-qm-badge-early';
    style.textContent='li.row dd.dterm[style*="background-image"]{background-position:right 5px top 4px!important}';
    (document.head||document.documentElement).append(style);
  }
  alignTopicBadges();
  let qmMask, qmObserver, qmTimer;
  function releaseTopicMask(){clearTimeout(qmTimer);qmObserver?.disconnect();qmMask?.remove();qmMask=null;}
  function maskLegacyTools(){
    if(!forumList || qmMask || ![1,2].includes(Number(window._userdata?.user_level)))return;
    qmMask=document.createElement('style');qmMask.id='fa-qm-loading-mask';qmMask.textContent='li.row .outils-mod{display:none!important}';(document.head||document.documentElement).append(qmMask);
    // La règle définitive du module prend le relais dès l’insertion de sa première barre.
    qmObserver=new MutationObserver(()=>{if(document.querySelector('li.row .fa-qm'))releaseTopicMask();});qmObserver.observe(document.documentElement,{childList:true,subtree:true});
    qmTimer=setTimeout(releaseTopicMask,12000);
  }
  maskLegacyTools();
  try { startStaffMentions(); } catch(e) { console.warn('[Mentions équipe]',e); }
  const script = path => new Promise((resolve,reject) => {
    const el = document.createElement('script'); el.src = assetUrl(path).href;
    el.onload = resolve; el.onerror = () => reject(new Error('Module indisponible : '+path));
    document.head.appendChild(el);
  });


  // Le moteur MP est embarqué pour éviter une requête bloquant le premier rendu.
  // Bloc généré à partir de js/mp-followup-bipo.js : conserver les deux sources synchronisées.
  function startPM() {
    if(location.origin!=='https://forum.forumactif.com'||window.top!==window||location.pathname!=='/privmsg')return;
    try {
      /* BEGIN INLINE MP */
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
const key='fdf-mp-followup-v1:'+uid, labels={pending:'À traiter',progress:'En cours',done:'Traité'};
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
      /* END INLINE MP */
    } catch(e) { console.warn('[Espace équipe] Suivi des MP indisponible',e); }
  }
  // Exécution dès que le chargeur est évalué, sans attendre config.js ni DOMContentLoaded.
  startPM();

  /* Redirection anticipée, opt-in individuel : succès natif uniquement, sans action supplémentaire. */
  function autoRedirect() {
    if(location.origin!=='https://forum.forumactif.com'||window.top!==window||![1,2].includes(Number(window._userdata?.user_level)))return false;
    const uid=String(window._userdata?.user_id||'');
    if(!/^[1-9]\d*$/.test(uid)||!/^\/(?:post|privmsg|modcp)(?:\.forum)?$/.test(location.pathname))return false;
    try {
      const flags=JSON.parse(localStorage.getItem('fdf-trames-personal-order-v1:'+uid)||'{}')?.[JSON.stringify(['global','options',''])];
      if(!Array.isArray(flags)||!flags.includes('auto-redirect'))return false;
      const metas=[...document.head.querySelectorAll('meta[http-equiv="refresh" i][content]')];
      if(metas.length!==1)return false;
      const match=metas[0].getAttribute('content').match(/^\s*(\d+(?:\.\d+)?)\s*;\s*url\s*=\s*(?:"([^"]+)"|'([^']+)'|([^'"]+))\s*$/i);
      if(!match||Number(match[1])<=0)return false;
      const target=new URL((match[2]||match[3]||match[4]).trim(),location.href);
      if(target.origin!==location.origin||target.username||target.password)return false;
      const route=target.pathname;
      const safeTopic=/^\/[tf]\d+(?:p\d+)?(?:-[^/]*|\/)?$/.test(route);
      const safeIndex=route==='/'||route==='/forum';
      const params=[...target.searchParams];
      const safePm=route==='/privmsg'&&params.every(([k,v])=>k==='folder'&&['inbox','sentbox','outbox','savebox'].includes(v))&&params.length<=1;
      if(!(safePm||((safeTopic||safeIndex)&&params.length===0)))return false;
      const main=document.querySelector('#main-content')||document.querySelector('#content');
      if(!main||main.querySelector('textarea, form input[name="confirm"], form button[name="confirm"], form input[name="post"], form button[name="post"], form input[name="delete"], form button[name="delete"]'))return false;
      const body=main.textContent.replace(/\s+/g,' ').trim();
      if(/(?:erreur|information incorrecte|accès refusé|action impossible|vous devez|êtes-vous sûr|veuillez confirmer|n['’]a pas (?:été|pu))/i.test(body))return false;
      const success=/(?:votre message(?: privé)? a (?:bien )?été (?:envoyé|posté|enregistré|édité|modifié|supprimé)|message(?: privé)? (?:a été )?(?:envoyé|posté|enregistré|édité|modifié|supprimé) avec succès|(?:le|ce|les|ces) sujets?(?: sélectionnés?)? (?:a|ont) (?:bien )?été (?:déplacés?|verrouillés?|déverrouillés?|supprimés?|fusionnés?|divisés?|archivés?|envoyés? (?:à|dans) la corbeille)|sujets? (?:déplacés?|verrouillés?|déverrouillés?|supprimés?|fusionnés?|divisés?|archivés?) avec succès)/i.test(body);
      if(!success)return false;
      // Le lien de retour natif doit corroborer la cible du meta refresh.
      const linked=[...main.querySelectorAll('a[href]')].some(a=>{try{const u=new URL(a.getAttribute('href'),location.href);return u.origin===target.origin&&u.pathname===target.pathname&&u.search===target.search;}catch{return false;}});
      if(!linked)return false;
      location.replace(target.href);
      return true;
    } catch {return false;}
  }

  /* Préférences individuelles : le premier message reste exclusivement réservé aux trames. */
  function setupPreferences() {
    if(location.hostname!=='forum.forumactif.com' && cfg.personalPreferencesEnabled!==true) return;
    const u = window._userdata || {}, uid = String(u.user_id || ''), main = String(cfg.registryPostId || '');
    let registry;
    try { registry = new URL(cfg.registryUrl || '', location.origin); } catch (_) { return; }
    const topic = h => { try { const x = new URL(h,location.origin); return x.origin === location.origin && x.pathname.match(/^\/t(\d+)(?:p\d+)?(?:-|$)/)?.[1] || ''; } catch (_) { return ''; } };
    const tid = topic(registry.href);
    if (!/^[1-9]\d*$/.test(uid) || !/^[1-9]\d*$/.test(main) || !tid || window.top !== window) return;
    const key = 'fdf-trames-personal-order-v1:' + uid, dateKey = key + ':date-mode', pendingKey = key + ':sync:' + tid;
    const marker = 'FA_TEAM_PREFS_V1:', attemptKey = pendingKey + ':first-post-pending';
    const read = (k,f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch (_) { return f; } };
    const order = value => {
      const out = Object.create(null);
      if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
      for (const [k,v] of Object.entries(value).slice(0,200)) {
        let scope; try { scope=JSON.parse(k); } catch (_) { continue; }
        if (Array.isArray(scope) && scope.length===3 && scope[0]==='global' && scope[1]==='options' && scope[2]==='' && Array.isArray(v)) { out[k]=[...new Set(v.filter(x=>['mods7-links','mods7-emails','hide-date','hide-search','disable-quick-edit','disable-quick-pm','auto-redirect','disable-mp-followup','disable-mp-favorites'].includes(x)))]; continue; }
        if (!Array.isArray(scope) || scope.length !== 3 || !['support','creactif','redactif'].includes(scope[0]) || !['categories','entries','hidden-categories','hidden-entries'].includes(scope[1]) || typeof scope[2] !== 'string' || scope[2].length > 160 || !Array.isArray(v)) continue;
        out[k]=[...new Set(v.filter(x=>typeof x==='string' && x.length<=200))].slice(0,300);
      }
      return out;
    };
    const mode = v => v === 'today' ? 'today' : 'reference';
    const local = () => ({order:order(read(key,{})),date:mode(localStorage.getItem(dateKey))});
    const getPending = () => {const p=read(pendingKey,{});return p&&typeof p==='object'&&!Array.isArray(p)?p:{};};
    const put = (k,v) => { if(localStorage.getItem(k)===v)return; localStorage.setItem(k,v); window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:v})); };
    const apply = p => { put(key,JSON.stringify(p.order)); put(dateKey,p.date); };
    const merge = (base,p) => ({order:order(Object.hasOwn(p,'order')?p.order:base.order),date:mode(Object.hasOwn(p,'date')?p.date:base.date)});
    const encode = p => marker+btoa(Array.from(new TextEncoder().encode(JSON.stringify({v:1,uid,order:p.order,date:p.date})),x=>String.fromCharCode(x)).join(''));
    const decode = raw => { try { if(!raw.startsWith(marker)||raw.length>45000)return null; const p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.slice(marker.length)),c=>c.charCodeAt(0)))); return p.v===1&&p.uid===uid?{order:order(p.order),date:mode(p.date)}:null; } catch (_) { return null; } };
    const emit = (state,message) => window.dispatchEvent(new CustomEvent('fa-team-preferences-status',{detail:{state,message}}));
    async function request(h,params) {
      const url=new URL(h,location.origin);
      if(url.origin!==location.origin || (params && url.pathname!=='/post')) throw Error('Adresse native invalide.');
      const r=await fetch(url.href,{method:params?'POST':'GET',body:params||undefined,credentials:'same-origin',cache:'no-store',redirect:'follow'});
      if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Registre inaccessible.');
      return {url:r.url,doc:new DOMParser().parseFromString(await r.text(),'text/html')};
    }
    function own(post) {
      const links=post.querySelectorAll('p.author a[href],.postprofile dt a[href],.postprofile-name a[href],.postprofile .author a[href]');
      return [...links].some(a=>{try{const x=new URL(a.getAttribute('href'),location.origin);return x.origin===location.origin&&x.pathname==='/u'+uid;}catch(_){return false;}});
    }
    async function scan() {
      const queue=[registry.href], seen=new Set(), matches=[]; let first=true, total=1;
      while(queue.length){
        const h=queue.shift(), offset=new URL(h).pathname.match(/^\/t\d+p(\d+)/)?.[1]||'0';
        if(seen.has(offset))continue;
        if(seen.size>=60)throw Error('Pagination du registre trop longue.');
        const {doc,url}=await request(h); if(topic(url)!==tid)throw Error('Sujet de registre inaccessible.');
        if(first){if(!doc.querySelector('#p'+main+' .content code')?.textContent.trim().startsWith('FDF_TRAMES_V1')) throw Error('Registre principal non reconnu.');first=false;}
        seen.add(offset);
        for(const p of doc.querySelectorAll('.post[id]')){
          const id=p.id.match(/^p(\d+)$/)?.[1]; if(!id||id===main||(location.hostname==='forum.forumactif.com'&&id==='3263513')||!own(p))continue;
          const codes=p.querySelectorAll('.content code'); if(codes.length!==1)continue;
          const raw=codes[0].textContent.replace(/\s/g,''); const value=decode(raw); if(value)matches.push({id,raw,value});
        }
        for(const el of doc.querySelectorAll('.pagination')){
          const count=el.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(count)total=Math.max(total,Number(count[1]));
          for(const a of el.querySelectorAll('a[href]')){const addr=new URL(a.getAttribute('href'),location.origin);if(topic(addr.href)!==tid)continue;const n=addr.pathname.match(/^\/t\d+p(\d+)/)?.[1]||'0';if(!seen.has(n)){addr.hash='';addr.search='';queue.push(addr.href);}}
        }
      }
      if(seen.size<total)throw Error('Indexation incomplète du registre.');
      const unique=[...new Map(matches.map(p=>[p.id,p])).values()];
      if(unique.length>1)throw Error('Plusieurs sauvegardes pour ce compte : vérification nécessaire.');
      return unique[0]||null;
    }
    async function send(existing,payload){
      const editing=!!existing, id=existing?.id;
      if(editing&&(id===main||(location.hostname==='forum.forumactif.com'&&id==='3263513')))throw Error('Le message principal est protégé.');
      const {doc}=await request(editing?'/post?p='+id+'&mode=editpost':'/post?t='+tid+'&mode=reply');
      const f=[...doc.forms].find(f=>new URL(f.getAttribute('action')||'',location.origin).pathname==='/post'&&f.method.toLowerCase()==='post'&&f.querySelector('[name=mode]')?.value===(editing?'editpost':'reply')&&f.querySelector(editing?'[name=p]':'[name=t]')?.value===(editing?id:tid)&&f.querySelector('textarea[name=message]')&&f.querySelector('[name=post]'));
      if(!f)throw Error('Formulaire natif indisponible.');
      if(editing&&(!f.querySelector('textarea[name=message]').value.replace(/\s/g,'').includes('[code]'+existing.raw+'[/code]')))throw Error('Le message de préférences a changé.');
      const params=new URLSearchParams(new FormData(f,f.querySelector('[name=post]')));
      params.set('message','Préférences individuelles de l’espace équipe. Ne pas modifier manuellement.\n\n[code]'+payload+'[/code]');
      if(!editing)params.set('subject','Préférences individuelles – Espace équipe');
      for(const field of ['modif_topic_title','disable_bbcode','disable_html','notify','post_icon','fileupload','filecomment','delete','preview','draft','add_file'])params.delete(field);
      if(!editing){if(localStorage.getItem(attemptKey))throw Error('Une première publication reste à vérifier dans le registre.');localStorage.setItem(attemptKey,String(Date.now()));}
      await request(f.getAttribute('action'),params);
    }
    let chain=Promise.resolve(),timer=0,lastRead=0;
    const locked=fn=>{const job=()=>navigator.locks?.request?navigator.locks.request(pendingKey,fn):fn();const next=chain.then(job,job);chain=next.catch(()=>{});return next;};
    async function sync(write){
      if(write)emit('saving','Enregistrement des préférences…');
      try{
        const remote=await scan();if(remote)localStorage.removeItem(attemptKey);const pending=getPending(), dirty=Object.hasOwn(pending,'order')||Object.hasOwn(pending,'date');
        const desired=merge(remote?.value||local(),pending);
        if(remote||dirty)apply(desired);
        if(write&&dirty){
          const payload=encode(desired);if(payload.length>25000)throw Error('Préférences trop volumineuses.');
          if(remote?.raw!==payload){await send(remote,payload); const verified=await scan();if(!verified||verified.raw!==payload)throw Error('Enregistrement non confirmé.');localStorage.removeItem(attemptKey);}
          const latest=getPending();for(const k of ['order','date'])if(Object.hasOwn(pending,k)&&JSON.stringify(pending[k])===JSON.stringify(latest[k]))delete latest[k];
          localStorage.setItem(pendingKey,JSON.stringify(latest));
          if(Object.keys(latest).length) schedule();
          emit('saved','Préférences enregistrées sur le forum.');
        }else if(remote){emit('loaded','Préférences synchronisées.');}
        lastRead=Date.now();
      }catch(e){emit('error','Préférences conservées dans ce navigateur. '+e.message);}
    }
    function schedule(){clearTimeout(timer);timer=setTimeout(()=>locked(()=>sync(true)),800);}
    window.FATeamPreferences={
      pull(force=false){if(!force&&Date.now()-lastRead<15000)return Promise.resolve();return locked(()=>sync(Object.keys(getPending()).length>0));},
      change(part,value){if(!['order','date'].includes(part))return;try{const p=getPending();p[part]=part==='order'?order(value):mode(value);localStorage.setItem(pendingKey,JSON.stringify(p));emit('saving','Enregistrement des préférences…');schedule();}catch(e){emit('error','Impossible de conserver les préférences.');}}
    };
  }


  // Mentions de l'équipe : initialisation anticipée, habillage local sans préférence.
  function startStaffMentions() {
    if(location.hostname!=='forum.forumactif.com'||window.top!==window||![1,2].includes(Number(window._userdata?.user_level)))return;
    if(!/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname)&&location.pathname!=='/privmsg')return;
    if(document.getElementById('fdf-staff-mentions-style'))return;
    const groups=new Set(['32067','497','31959','31960','32083','31969']);
    const mentions='.postbody .content a.mentiontag[data-id]';
    const authors='.postprofile dt a[href] .usr_grp_clr, .postbody p.author a[href] .usr_grp_clr';
    const known=new Map(),pending=new Map(),queue=[],seen=new WeakSet();
    const cacheKey='fdf-staff-mention-colors-v2:'+String(window._userdata.user_id);
    const ttl=300000,deadlineMs=3000;
    let active=0,scheduled=false,requests=0,dirty=false,cacheTimer=0;
    const cache=new Map();
    const validColor=c=>typeof c==='string'&&c.length<64&&/^(?:#[\da-f]{3,8}|rgba?\([\d., %]+\))$/i.test(c)&&CSS.supports('color',c);
    try{
      const data=JSON.parse(sessionStorage.getItem(cacheKey)||'[]');
      if(Array.isArray(data))for(const item of data.slice(-200)){
        if(!Array.isArray(item))continue;
        const [id,color,time]=item;
        if(/^[1-9]\d*$/.test(id)&&Number.isFinite(time)&&Date.now()-time>=0&&Date.now()-time<ttl&&(color===null||validColor(color)))cache.set(id,{color,time});
      }
    }catch{}
    function remember(id,color){
      known.set(id,color);
      const old=cache.get(id);
      if(old?.color===color&&Date.now()-old.time<ttl/2)return;
      cache.delete(id);cache.set(id,{color,time:Date.now()});dirty=true;
      if(!cacheTimer)cacheTimer=setTimeout(()=>{
        cacheTimer=0;if(!dirty)return;dirty=false;
        try{sessionStorage.setItem(cacheKey,JSON.stringify([...cache].slice(-200).map(([id,x])=>[id,x.color,x.time])));}catch{}
      },100);
    }
    function idOf(a){
      try{const u=new URL(a.getAttribute('href'),location.origin);return u.origin===location.origin&&u.pathname.match(/^\/u([1-9]\d*)\/?$/)?.[1]||null;}catch{return null;}
    }
    function groupColor(el){
      if(!el)return null;
      const group=[...el.classList].some(c=>c.startsWith('group-')&&groups.has(c.slice(6)));
      const color=el.style.color;
      return group&&validColor(color)?color:null;
    }
    function rememberAuthors(){
      for(const el of document.querySelectorAll(authors)){
        const id=idOf(el.closest('a'));
        if(id)remember(id,groupColor(el));
      }
    }
    function pump(){
      while(active<3&&queue.length){
        const task=queue.shift(),id=task.id;
        const remaining=task.deadline-Date.now();
        if(remaining<=0){pending.delete(id);task.resolve(null);continue;}
        active++;
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),remaining);
        fetch('/u'+id,{credentials:'same-origin',signal:controller.signal})
          .then(async r=>{
            if(!r.ok||new URL(r.url).origin!==location.origin||!new RegExp('^/u'+id+'/?$').test(new URL(r.url).pathname))return undefined;
            const doc=new DOMParser().parseFromString(await r.text(),'text/html'),heading=doc.querySelector('h1.page-title');
            return heading?groupColor(heading.querySelector('.usr_grp_clr')):undefined;
          }).catch(()=>undefined).then(color=>{
            clearTimeout(timer);
            if(!known.has(id)&&color!==undefined)remember(id,color);
            pending.delete(id);active--;task.resolve(known.get(id)||null);pump();
          });
      }
    }
    function lookup(id){
      if(known.has(id))return Promise.resolve(known.get(id));
      if(pending.has(id))return pending.get(id);
      if(requests>=40)return Promise.resolve(null);
      requests++;
      let resolve;const promise=new Promise(r=>{resolve=r;});
      pending.set(id,promise);queue.push({id,resolve,deadline:Date.now()+deadlineMs});pump();return promise;
    }
    function paint(a,color){
      if(!a.isConnected)return;
      if(color&&idOf(a)===a.dataset.id){
        a.style.setProperty('--fdf-staff-mention-color',color);
        a.classList.add('fdf-staff-mention');
      }
      a.setAttribute('data-fdf-mention-ready','');
      a.classList.remove('fdf-mention-pending');
    }
    function scan(){
      scheduled=false;
      const list=[...document.querySelectorAll(mentions)].filter(a=>!seen.has(a));
      if(!list.length)return;
      rememberAuthors();
      for(const a of list){
        const id=idOf(a);
        if(!id||id!==a.dataset.id||!a.textContent.trim().startsWith('@')){paint(a,null);continue;}
        if(known.has(id)){seen.add(a);paint(a,known.get(id));continue;}
        if(cache.has(id)){seen.add(a);paint(a,cache.get(id).color);continue;}
        if(document.readyState==='loading')continue;
        seen.add(a);a.classList.add('fdf-mention-pending');
        let done=false;
        const finish=color=>{if(done)return;done=true;clearTimeout(timer);paint(a,color);};
        const timer=setTimeout(()=>finish(null),deadlineMs);
        lookup(id).then(finish);
      }
    }
    const style=document.createElement('style');style.id='fdf-staff-mentions-style';
    style.textContent='a.mentiontag.fdf-staff-mention{color:var(--fdf-staff-mention-color)!important;background-color:color-mix(in srgb,var(--fdf-staff-mention-color) 15%,transparent)!important}'+
      '.postbody .content a.mentiontag.fdf-mention-pending{visibility:hidden;animation:fdfMentionFallback 0s 3s forwards}@keyframes fdfMentionFallback{to{visibility:visible}}';
    (document.head||document.documentElement).append(style);
    scan();
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan,{once:true});
    const root=document.querySelector('#main-content')||document.documentElement;
    new MutationObserver(records=>{
      if(scheduled)return;
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType!==1)continue;
        if(node.matches(mentions)||node.querySelector(mentions)){scheduled=true;queueMicrotask(scan);return;}
      }
    }).observe(root,{childList:true,subtree:true});
  }

  const start = async () => {
    if (![1,2].includes(Number(window._userdata?.user_level))) {releaseTopicMask();return;}
    try { startStaffMentions(); } catch(e) { console.warn('[Mentions équipe]',e); }
    if(autoRedirect())return;
    startPM(); // secours si les données natives n'étaient pas encore prêtes
    maskLegacyTools();
    alignTopicBadges();
    if(forumList){const forum=location.pathname.match(/^\/f(\d+)/)?.[1];const native=[...document.querySelectorAll('a[href]')].some(a=>{try{const u=new URL(a.getAttribute('href'),location.origin);return /^\/modcp(?:\.forum)?$/.test(u.pathname)&&u.searchParams.get('f')===forum;}catch(e){return false;}});if(!native)releaseTopicMask();}
    document.addEventListener('fa-qm-ready',releaseTopicMask,{once:true});
    const gate = document.getElementById('faTeamWorkspaceGate');
    const validHub = cfg.hubPath && new URL(cfg.hubPath,location.origin).pathname === location.pathname;
    const route = gate && validHub ? new URLSearchParams(location.search).get('faTeamTool') : null;
    try {
      if(location.hostname==='forum.forumactif.com'&&window.top===window) await script('js/protect.js');
      await script('config.js');
      cfg = window.FATeamConfig;
      setupPreferences();
      // Registre de la vitrine : présentation locale, aucun changement des messages.
      if(location.hostname==='forum.forumactif.com'&&window.top===window&&/^\/t401522(?:p\d+)?(?:-|$)/.test(location.pathname)){
        for(const content of document.querySelectorAll('.post[id^="p"] .content')){
          if(content.dataset.vitrineReadable)continue;
          const matches=[...content.textContent.matchAll(/VITRINE-V1:([A-Za-z0-9_-]{1,45000}?)\s*FIN-VITRINE-V1\b/g)];
          if(matches.length!==1)continue;
          try{
            let raw=matches[0][1].replace(/-/g,'+').replace(/_/g,'/');
            const e=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(raw),c=>c.charCodeAt(0))));
            if(![1,2].includes(e?.version)||!['VIT-SUG','VIT-SIG','VIT-ACT'].includes(e.type)||!e.payload||typeof e.payload!=='object')continue;
            // Les formulaires publics V1 contiennent uniquement leur titre et la trace machine.
            // Reconstituer la même fiche lisible que les dossiers V2, sans réécrire le message.
            if(e.version===1&&e.type==='VIT-SUG'){
              const p=e.payload,relations={founder:'Fondateur du forum',staff:'Membre de son équipe',member:'Membre du forum',visitor:'Souhaite faire découvrir ce forum'};
              const normalize=value=>String(value??'').normalize('NFC').replace(/\s+/gu,' ').trim();
              const clean=value=>String(value??'').replace(/[\u200b-\u200d\ufeff]/g,'').trim();
              const safe=value=>String(value??'').replace(/VITRINE-V1:/g,'VITRINE V1 :');
              const original=normalize(content.textContent.replace(matches[0][0],''));
              const title=typeof p.title==='string'?p.title.trim():'',reason=typeof p.reason==='string'?p.reason.trim():'';
              const post=content.closest('.post[id^="p"]'),author=post?.querySelector('.author a[href^="/u"]')||post?.querySelector('.postprofile dt strong a[href^="/u"]');
              const name=clean(author?.textContent);
              let address=null;
              try{const u=new URL(p.url);if(typeof p.url==='string'&&p.url.length<=300&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.port&&u.hostname.includes('.')&&/^\/?(?:forum|portal|index\.php)?\/?$/i.test(u.pathname)&&!u.search&&!u.hash)address=u.href;}catch(_){}
              if(/^VIT-SUG-[a-f0-9-]{36}$/i.test(e.id)&&/^p\d+$/.test(post?.id||'')&&/^\/u[1-9]\d*$/.test(author?.getAttribute('href')||'')&&name&&title&&title.length<=120&&reason&&reason.length<=1500&&address&&Object.hasOwn(relations,p.relation)&&original===normalize('Suggestion de forum : '+title.replace(/[\r\n]/g,' '))){
                const escaped=name.split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
                const date=clean(post.querySelector('.author')?.textContent).replace(new RegExp('^par\\s+'+escaped+'(?:\\s*[-–—·:,]\\s*|\\s+|(?=aujourd|hier|\\d)|$)','i'),'').trim();
                const block=document.createElement('div');block.className='fdf-vitrine-readable';
                function line(value,bold=false){if(block.childNodes.length)block.append(document.createElement('br'));if(value==='')return;if(bold){const strong=document.createElement('strong');strong.textContent=safe(value);block.append(strong);}else block.append(document.createTextNode(safe(value)));}
                line('Suggestion de forum : '+title,true);
                line('Adresse : ');const link=document.createElement('a');link.href=address;link.textContent=address;link.target='_blank';link.rel='noopener noreferrer';block.append(link);
                line('Proposé par : '+name);line('Origine : Membre');line('Catégorie historique : Non renseignée');line('Lien avec le forum : '+relations[p.relation]);line('Date initiale : '+(date||'Date du message'));
                line('État de traitement : Nouvelle');line('Résultat du vote : —');line('Vote : fermé');
                line('');line('Motivation',true);
                // Conserver les sauts de ligne de la motivation comme dans un message natif.
                for(const item of reason.split(/\r?\n/))line(item);
                line('');line('Avis de l’équipe',true);line('Favorable : 0 (0 %)');line('Réservé : 0 (0 %)');line('Défavorable : 0 (0 %)');line('');line('Historique des interventions',true);
                const raw=document.createElement('div');raw.hidden=true;raw.style.display='none';
                while(content.firstChild)raw.append(content.firstChild);
                content.append(raw,document.createTextNode('\n'),block);content.dataset.vitrineReadable='1';continue;
              }
            }
            const walker=document.createTreeWalker(content,NodeFilter.SHOW_TEXT);let node,found=false;
            while((node=walker.nextNode())){
              const m=node.textContent.match(/VITRINE-V1:([A-Za-z0-9_-]{1,45000}?)\s*FIN-VITRINE-V1\b/);if(!m||m[1]!==matches[0][1])continue;
              const tail=node.splitText(m.index);tail.splitText(m[0].length);const hidden=document.createElement('span');hidden.hidden=true;hidden.style.display='none';tail.before(hidden);hidden.append(tail);found=true;break;
            }
            if(!found)continue;content.dataset.vitrineReadable='1';
            if(e.version===2)continue;
            // Une fiche V1 déjà formatée dans le registre n'a pas besoin de compléments.
            if(e.type==='VIT-SUG'&&content.querySelector('strong')?.textContent.startsWith('Suggestion de forum : ')&&['Proposé par :','Origine :','État de traitement :','Avis de l’équipe','Historique des interventions'].every(label=>content.textContent.includes(label)))continue;
            const p=e.payload,fields=e.type==='VIT-SUG'?[['Adresse',p.url],['Lien avec le forum',p.relation],['Motivation',p.reason]]:e.type==='VIT-SIG'?[['Motif',p.motif],['Commentaire',p.comment],['Adresse',p.url]]:[['Action',({open:'Vote ouvert',close:'Vote clôturé',vote:'Avis enregistré',withdraw:'Ancien avis retiré',status:'Statut modifié'})[p.action]],['Avis',({yes:'Favorable',reserved:'Réservé',no:'Défavorable'})[p.opinion]],['Commentaire',p.comment],['Statut',({new:'Nouvelle',study:'En cours d’étude',waiting:'En attente',accepted:'Retenue',rejected:'Non retenue',reserved:'Réservée'})[p.status]]];
            const normalizeReadable=value=>String(value).normalize('NFC').replace(/\s+/gu,' ').replace(/\s*:\s*/g,':').trim();const visible=normalizeReadable(content.textContent.replace(matches[0][0],''));const block=document.createElement('div');block.className='fdf-vitrine-readable';for(const [label,value] of fields){if(typeof value!=='string'||!value.trim()||visible.includes(normalizeReadable(label+' : '+value)))continue;const line=document.createElement('p'),strong=document.createElement('strong');strong.textContent=label+' : ';line.append(strong,document.createTextNode(value));block.append(line);}if(block.childElementCount)content.append(block);
          }catch(_){}
        }
      }
      const protectedTopic=window.FATeamProtect?.isProtected(window.FATeamProtect.pathId(location.pathname));
      if(protectedTopic){
        // Le registre continue à être lu et modifié uniquement via les outils dédiés.
        try{await script('js/moderation-notifications-bipo.js');}catch(e){console.warn('[Notifications]',e);}
        return;
      }
      // Pilote formulaire membre : toute l’équipe FdF uniquement, jamais sur Xoumi.
      if(location.origin==='https://forum.forumactif.com' && window.top===window && (Number.isSafeInteger(Number(window._userdata?.user_id))&&Number(window._userdata?.user_id)>0&&[1,2].includes(Number(window._userdata?.user_level))) && /^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname)) {
        try { await script('js/signalements-membres-bipo.js'); } catch(e) { console.warn('[Signalements pilote]',e); }
      }
      if (gate && validHub && (route === 'diagnostic' || route === 'suggestions')) {
        const response = await fetch(assetUrl('html/'+route+'.html'),{credentials:'omit',cache:'default'});
        if (!response.ok) throw new Error('Page indisponible');
        const html = await response.text();
        const fragment = document.createElement('template'); fragment.innerHTML = html;
        gate.replaceWith(fragment.content);
        if (route === 'diagnostic') {
          for (const mod of ['diagnostic-selecteurs','diagnostic-html','diagnostic-conflits','diagnostic-ressources','diagnostic']) await script('js/'+mod+'.js');
        } else {
          await script('js/suggestions-statistiques.js'); await script('js/suggestions.js');
        }
      } else {
        if (gate && validHub) {
          if(location.hostname==='forum.forumactif.com'&&window.top===window){try{await script('js/moderation-notifications-bipo.js');}catch(e){console.warn('[Notifications]',e);}}
          if(location.hostname==='forum.forumactif.com'&&window.top===window){
            await Promise.all(['signalements-staff-bipo','vitrine-gestion'].map(mod=>script('js/'+mod+'.js').catch(e=>console.warn('[Tableau de bord]',mod,e))));
          }
          for(const mod of ['workspace-shell','notifications']){try{await script('js/'+mod+'.js');}catch(e){console.warn('[Espace équipe]',mod,e);}}
          await script('js/espace-equipe.js');
        }
        if (window.top === window && (/^\/f\d+(?:p\d+)?(?:-|$)/.test(location.pathname) || (location.hostname==='forum.forumactif.com' && (/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname)||(location.pathname==='/search'&&new URLSearchParams(location.search).get('search_id')==='newposts'))))) await script('js/moderation-sujets.js');
        if (window.top === window && location.hostname==='forum.forumactif.com' && (/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname) || location.pathname==='/post' || (location.pathname==='/privmsg' && document.querySelector('form[action="/privmsg"][method="post" i] textarea[name=message]')))) { try { await script('js/moderation-messages.js'); } catch (e) { console.warn('[Espace équipe] Messages rapides indisponibles', e); } }
        if (window.top === window && cfg.interventionsEnabled === true) await script('js/interventions.js');
      }
    } catch (e) {
      releaseTopicMask();
      const message = document.getElementById('faTeamWorkspaceMessage') || document.getElementById('faStaffToolGateMessage') || document.getElementById('faSuggestionsGate');
      if (message) message.textContent = 'Impossible de charger l’outil. Actualisez la page.';
      console.error('[Espace équipe]', e);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();



