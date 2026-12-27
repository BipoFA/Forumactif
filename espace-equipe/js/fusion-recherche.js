/* FdF V2027 — fusion depuis une recherche de sujets, confirmation Forumactif. */
(async function(){
'use strict';
const uid=String(window._userdata?.user_id||'');
if(location.origin!=='https://forum.forumactif.com'||window.top!==window||!window.FATeamConfig?.enabled||!/^\d+$/.test(uid)||uid==='0'||![1,2].includes(Number(window._userdata?.user_level))||window.__fdfSearchMerge)return;
window.__fdfSearchMerge=true;
const key='fdf-search-merge-v1:'+uid, origin=location.origin;
const url=h=>{try{const u=new URL(h,origin);return u.origin===origin?u:null;}catch{return null;}};
const id=(h,type)=>url(h)?.pathname.match(type==='t'?/^\/t(\d+)(?:p\d+)?(?:-|$)/:/^\/f(\d+)(?:p\d+)?(?:-|$)/)?.[1]||'';
const registryIds=new Set(['388679','390845','413384','401522','409062',...(window.FATeamProtect?.topics||[]),id(window.FATeamConfig.registryUrl,'t')]);
const protectedTitle=t=>/registre (?:central|général|des)|archives des signalements|réception des (?:signalements|interviews)|signalements de la vitrine|vitrine.*signalements|paramétrages? outil de modération/i.test(t);
const protectedTopic=(i,t)=>registryIds.has(i)||(String(i)!=='414318'&&protectedTitle(t));
const valid=x=>typeof x==='string'&&/^[1-9]\d*$/.test(x);
async function read(h){
 const u=url(h);if(!u)throw Error('Adresse native invalide.');
 const r=await fetch(u.href,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!r.ok||!url(r.url))throw Error('Page inaccessible.');
 return {doc:new DOMParser().parseFromString(await r.text(),'text/html'),url:r.url};
}
const outside=a=>!a.closest('.post,li.row,.signature,.fa-qm,.fa-mm-edit');
function forumOf(doc){
 for(const sel of ['.sub-header-path a.nav','.pathname-box a.nav','.breadcrumbs a.nav','a.nav[href^="/f"]']){
  const f=[...doc.querySelectorAll(sel)].map(a=>id(a.getAttribute('href'),'f')).filter(Boolean).at(-1);if(f)return f;
 }return '';
}
function nativeModeration(doc,f){
 return [...doc.querySelectorAll('a[href]')].some(a=>{const u=url(a.getAttribute('href'));return outside(a)&&u&&/^\/modcp(?:\.forum)?$/.test(u.pathname)&&u.searchParams.get('f')===f;});
}
function mergeLink(doc,t){
 return [...doc.querySelectorAll('a[href]')].filter(outside).map(a=>url(a.getAttribute('href'))).find(u=>u?.pathname==='/merge'&&u.searchParams.get('t')===t&&!!u.searchParams.get('tid'));
}
async function checkTopic(t,f){
 const {doc,url:h}=await read('/t'+t+'-');
 const heading=doc.querySelector('h1.page-title a[href]');
 const title=heading?.textContent.trim()||'';
 const link=mergeLink(doc,t);
 if(id(h,'t')!==t||id(heading?.getAttribute('href'),'t')!==t||!title||protectedTopic(t,title)||forumOf(doc)!==f||!nativeModeration(doc,f)||!link)throw Error('Droits ou sujet non confirmés (n°'+t+').');
 return {title,link};
}
function writeStyle(){
 if(document.getElementById('fa-search-merge-style'))return;
 const s=document.createElement('style');s.id='fa-search-merge-style';s.textContent='.fa-search-merge{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border:1px solid #879ba155;border-radius:6px;padding:9px 12px;margin:8px 0;background:color-mix(in srgb,currentColor 4%,transparent);font-size:13px}.fa-search-merge select{min-width:120px;max-width:100%;flex:1;padding:5px;border:1px solid #879ba188;border-radius:5px;color:inherit;background:Field}.fa-search-merge button{appearance:none;display:inline-flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid #d18b20;border-radius:5px;color:#986008;background:#f9e9c9;cursor:pointer;font:600 12px system-ui,sans-serif}.fa-search-merge button:disabled{opacity:.45;cursor:default}.fa-search-merge svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}.fa-search-merge-status{flex-basis:100%;font-size:12px}.fa-search-merge-status:empty{display:none}.fa-search-merge-check{display:inline-flex!important;vertical-align:middle;margin:0 6px 0 0!important;align-items:center}.fa-search-merge-check input{width:15px;height:15px;accent-color:#c88a25;cursor:pointer}.fa-search-merge-selected{outline:2px solid #d39835;outline-offset:-2px}.fa-search-merge-native{margin:8px 0;padding:10px;border-left:3px solid #d39835;background:color-mix(in srgb,currentColor 5%,transparent);overflow-wrap:anywhere}';document.head.append(s);
}
function el(tag,txt){const x=document.createElement(tag);if(txt)x.textContent=txt;return x;}
function nativeHandoff(){
 let p;try{p=JSON.parse(sessionStorage.getItem(key)||'null');sessionStorage.removeItem(key);}catch{return;}
 if(!p||p.uid!==uid||!valid(p.source)||!valid(p.target)||!valid(p.forum)||p.source===p.target||!Number.isFinite(p.at)||Date.now()-p.at>120000||Date.now()<p.at||new URLSearchParams(location.search).get('t')!==p.source||typeof p.title!=='string'||protectedTopic(p.target,p.title)||registryIds.has(p.source))return;
 const form=[...document.querySelectorAll('#main-content form')].find(f=>url(f.getAttribute('action'))?.pathname==='/merge'&&f.method.toLowerCase()==='post'&&f.querySelector('input[type=hidden][name=from_topic]')?.value===p.source&&['','0'].includes(f.querySelector('input[type=hidden][name=to_topic]')?.value)&&f.querySelector('input[type=hidden][name=f]')&&f.querySelector('input[type=hidden][name=fid]')&&f.querySelector('input[type=hidden][name=tid]')?.value&&f.querySelector('input[type=submit][name=select_to]')&&f.querySelector('input[type=submit][name=submit]'));
 if(!form)return; // Ne jamais injecter dans un formulaire inconnu ou de confirmation.
 const target=form.querySelector('input[name=to_topic]'),selector=form.querySelector('input[name=select_to]'),submit=form.querySelector('input[name=submit]');
 writeStyle();
 const info=el('div');info.className='fa-search-merge-native';const strong=el('strong','Sujet d’accueil sélectionné : '),a=el('a',p.title+' (n°'+p.target+')');a.href='/t'+p.target+'-';a.target='_blank';a.rel='noopener';const back=url(p.search);info.append(el('p','Sujet d’origine : n°'+p.source+' — tous ses messages seront transférés.'),strong,a,el('p','Vérifiez les deux sujets. Seul le bouton natif « Envoyer » poursuit la fusion.'));if(back?.pathname==='/search'){const cancel=el('a','Annuler et revenir aux résultats');cancel.href=back.href;info.append(cancel);}
 selector.parentElement.insertBefore(info,selector);target.value=p.target;
 // Laisser la sélection native disponible si le collègue change d’avis. Aucun envoi automatique.
 form.addEventListener('submit',e=>{if(e.submitter===submit&&target.value===p.target&&!window.confirm('Fusionner le sujet n°'+p.source+' dans le sujet n°'+p.target+' ? Le sujet d’origine disparaîtra.'))e.preventDefault();});
}
if(location.pathname==='/merge'){nativeHandoff();return;}
if(location.pathname!=='/search')return;
const root=document.querySelector('#main-content'),list=root?.querySelector('ul.topiclist.topics.search');
if(!list)return; // Recherche de messages ou formulaire vide : aucun outil.
const groups=new Map(),seen=new Set();
for(const row of list.querySelectorAll('li.row')){
 const d=row.querySelector('dd.dterm'),a=d?.querySelector('a.topictitle[href]'),t=id(a?.getAttribute('href'),'t'),title=a?.textContent.trim()||'';
 if(!t||!title||seen.has(t)||protectedTopic(t,title))continue;
 const forums=[...new Set([...d.querySelectorAll('a[href]')].map(a=>id(a.getAttribute('href'),'f')).filter(Boolean))];
 if(forums.length!==1)continue;const f=forums[0];seen.add(t);
 if(!groups.has(f))groups.set(f,[]);groups.get(f).push({row,a,t,title,f});
}
const permitted=[];
for(const [f,items] of groups){
 if(items.length<2)continue;
 try{const r=await read('/f'+f+'-');if(id(r.url,'f')===f&&nativeModeration(r.doc,f))permitted.push(...items);}catch{}
}
if(!permitted.length)return;
writeStyle();
const bar=el('div');bar.className='fa-search-merge';bar.append(el('strong','Fusion des sujets :'));
const count=el('span'),label=el('label','Sujet à conserver :'),dest=el('select');dest.id='fa-search-merge-dest';label.htmlFor=dest.id;
const go=el('button');go.type='button';go.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v4c0 3 2 5 6 5h8m-14 9v-4c0-3 2-5 6-5m4-4 4 4-4 4"/></svg>Fusionner';
const msg=el('span');msg.className='fa-search-merge-status';msg.setAttribute('role','status');
bar.append(count,label,dest,go,msg);const header=list.previousElementSibling;if(header?.matches('ul.topiclist'))header.before(bar);else list.before(bar);
let busy=false;
const selected=()=>permitted.filter(x=>x.check.checked);
function paint(){
 const s=selected(),old=dest.value,forum=s[0]?.f;
 for(const x of permitted){x.check.disabled=busy||(!x.check.checked&&(s.length>=2||(forum&&x.f!==forum)));x.row.classList.toggle('fa-search-merge-selected',x.check.checked);}
 dest.replaceChildren(new Option('Choisir le sujet à conserver',''));
 for(const x of s)dest.append(new Option(x.title+' (n°'+x.t+')',x.t));
 dest.value=s.some(x=>x.t===old)?old:'';dest.disabled=busy||s.length!==2;go.disabled=busy||s.length!==2||!dest.value;
 count.textContent=s.length+'/2 sélectionnés';if(!busy)msg.textContent=s.length===2&&!dest.value?'Choisissez le sujet qui recevra les messages.':s.length===0?'Sélectionnez deux sujets d’un même forum.':'';
}
for(const x of permitted){
 const label=el('label');label.className='fa-search-merge-check';const c=el('input');c.type='checkbox';c.setAttribute('aria-label','Sélectionner pour la fusion : '+x.title+' (n°'+x.t+')');label.title='Sélectionner pour la fusion';label.append(c);x.a.before(label);x.check=c;c.addEventListener('change',paint);
}
dest.addEventListener('change',paint);
go.addEventListener('click',async()=>{
 const s=selected(),target=s.find(x=>x.t===dest.value),source=s.find(x=>x!==target);
 if(busy||s.length!==2||!target||!source||source.f!==target.f)return;
 busy=true;paint();msg.textContent='Vérification des droits et des sujets…';
 try{
  const [a,b]=await Promise.all([checkTopic(source.t,source.f),checkTopic(target.t,target.f)]);
  // Transfert local et éphémère. Aucun POST ni action de modération depuis la recherche.
  sessionStorage.setItem(key,JSON.stringify({uid,source:source.t,target:target.t,forum:source.f,title:b.title,search:location.pathname+location.search,at:Date.now()}));
  location.assign(a.link.href);
 }catch(e){busy=false;paint();msg.textContent=e.message||'La fusion ne peut pas être préparée.';}
});
paint();
})().catch(e=>console.warn('[Fusion recherche FdF]',e.message));

