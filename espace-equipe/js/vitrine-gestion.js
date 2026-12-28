/* FdF V2027 — gestion de la vitrine, pilote Bipo uniquement.
 * Les événements sont append-only ; l'identité vient du message Forumactif.
 * Aucun contenu du registre n'est stocké sur GitHub.
 */
(function(root){
'use strict';
const ORIGIN='https://forum.forumactif.com', TOPIC=401522, FIRST=3350459, PILOT=112158;
const statuses={new:'Nouvelle',study:'En cours d’étude',waiting:'En attente',accepted:'Retenue',rejected:'Non retenue'};
const opinions={yes:'Favorable',reserved:'Réservé',no:'Défavorable'};
const tabs=['Suggestions','Forums référencés','Signalements','Contrôle des forums','Captures','Historique'];
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const authorized=()=>root.location?.origin===ORIGIN && root.top===root && Number(root._userdata?.user_id)===PILOT && [1,2].includes(Number(root._userdata?.user_level));
const staffAuthor=id=>id===PILOT; // L'ouverture ultérieure exige une liste staff vérifiée, indépendante des payloads.
const validID=id=>typeof id==='string'&&/^VIT-(?:SUG|SIG|ACT)-[a-f0-9-]{36}$/i.test(id);
function webURL(v){try{let u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function decode(s){let b=s.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))));}
function encode(e){return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(e)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function eventFrom(post) {
 const id=Number(post.id?.match(/^p(\d+)$/)?.[1]);if(!id||id===FIRST)return null;
 const a=post.querySelector('.author a[href^="/u"]')||post.querySelector('.postprofile dt strong a[href^="/u"]');
 const author=Number(a?.getAttribute('href')?.match(/^\/u(\d+)$/)?.[1]);if(!author)return null;
 const body=post.querySelector('.content')?.textContent||'';
 const matches=[...body.matchAll(/VITRINE-V1:([A-Za-z0-9_-]{1,14000}?)\s*FIN-VITRINE-V1\b/g)];if(matches.length!==1)return null;
 let e;try{e=decode(matches[0][1]);}catch{return null;}
 if(e?.version!==1||!validID(e.id)||!e.id.startsWith(e.type+'-')||!e.payload||typeof e.payload!=='object')return null;
 return {entry:e,post:id,author,name:text(a.textContent,100),date:text(post.querySelector('.author')?.textContent,200)};
}
function reduceEvents(rows){
 const suggestions=new Map(),reports=new Map(),seen=new Set(),history=[];
 for(const r of [...rows].sort((a,b)=>a.post-b.post)){
  const e=r.entry,p=e.payload;if(seen.has(e.id))continue;
  if(e.type==='VIT-SUG'){
   const title=text(p.title,120),url=webURL(p.url),reason=text(p.reason,1500);if(!title||!url||!reason)continue;
   seen.add(e.id);suggestions.set(e.id,{id:e.id,title,url,reason,relation:text(p.relation,120),source:staffAuthor(r.author)&&p.source==='internal'?'Équipe':'Membre',author:r,status:'new',open:false,votes:new Map()});history.push({...r,label:'Suggestion reçue'});
  }else if(e.type==='VIT-SIG'){
   const title=text(p.title,120),motif=text(p.motif,100),comment=text(p.comment,1500);if(!title||!motif||!comment)continue;
   seen.add(e.id);reports.set(e.id,{id:e.id,title,motif,comment,author:r});history.push({...r,label:'Signalement reçu'});
  }else if(e.type==='VIT-ACT'&&staffAuthor(r.author)){
   const s=suggestions.get(p.target);if(!s)continue;
   let label='';
   if(p.action==='open'&&!s.open&&!['accepted','rejected'].includes(s.status)){s.open=true;s.status='study';label='Vote ouvert';}
   if(p.action==='close'&&s.open){s.open=false;label='Vote clôturé';}
   if(p.action==='vote'&&s.open&&Object.hasOwn(opinions,p.opinion)){s.votes.set(r.author,{opinion:p.opinion,comment:text(p.comment,1000),author:r});label='Avis : '+opinions[p.opinion];}
   if(p.action==='withdraw'&&s.open&&s.votes.has(r.author)){s.votes.delete(r.author);label='Avis retiré';}
   if(p.action==='status'&&Object.hasOwn(statuses,p.status)){if(['accepted','rejected','waiting'].includes(p.status))s.open=false;s.status=p.status;label='Statut : '+statuses[p.status];}
   if(label){seen.add(e.id);history.push({...r,label,target:s.title});}
  }
 }
 return {suggestions:[...suggestions.values()],reports:[...reports.values()],history};
}
if(typeof module!=='undefined'&&module.exports){module.exports={reduceEvents,eventFrom,encode,decode,webURL,authorized};return;}
if(!authorized()||root.FATeamVitrine)return;
const sameTopic=url=>{try{let u=new URL(url,ORIGIN);return u.origin===ORIGIN&&/^\/t401522(?:p\d+)?(?:-|$)/.test(u.pathname);}catch{return false;}};
const parse=s=>new DOMParser().parseFromString(s,'text/html');
async function loadRegister(){
 if(!authorized())throw Error('Accès réservé.');
 const queue=['/t401522-'],seen=new Set(),rows=new Map();let total=1;
 while(queue.length){
  const path=queue.shift(),offset=path.match(/^\/t401522(?:p(\d+))?-/)?.[1]||'0';if(seen.has(offset))continue;
  if(seen.size>=100)throw Error('Registre trop long ; lecture incomplète.');
  seen.add(offset);const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok||!sameTopic(r.url))throw Error('Registre inaccessible.');
  const d=parse(await r.text());if(!authorized()||!d.querySelector('a[href^="/f110-"]')||!d.querySelector('.post[id^="p"]'))throw Error('Registre non reconnu.');
  if(offset==='0'&&!d.querySelector('#p'+FIRST+' .content')?.textContent.includes('Registre de gestion de la vitrine'))throw Error('En-tête du registre non reconnu.');
  for(const p of d.querySelectorAll('.post[id^="p"]')){const row=eventFrom(p);if(row)rows.set(row.post,row);}
  for(const nav of d.querySelectorAll('.pagination')){const m=nav.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(m)total=Math.max(total,+m[1]);for(const a of nav.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),ORIGIN);if(sameTopic(u.href))queue.push(u.pathname);}}
 }
 if(seen.size<total)throw Error('Pagination incomplète. Aucune opération autorisée.');
 return [...rows.values()];
}
let busy=false,uncertain=false;
async function publish(type,payload){
 if(!authorized()||busy||uncertain)throw Error('Envoi indisponible : actualisez le registre avant toute nouvelle opération.');
 busy=true;let attempted=false;const e={version:1,type,id:type+'-'+crypto.randomUUID(),payload};
 try{
  const r=await fetch('/post?t='+TOPIC+'&mode=reply',{credentials:'same-origin',cache:'no-store'});if(!r.ok||new URL(r.url).origin!==ORIGIN)throw Error('Formulaire inaccessible.');
  const form=parse(await r.text()).querySelector('form#post,form[name="post"]');if(!form)throw Error('Formulaire introuvable.');
  const action=new URL(form.getAttribute('action')||'/post',ORIGIN),fields=new URLSearchParams(new FormData(form));
  const targets=[...fields.getAll('t'),...action.searchParams.getAll('t')];
  if(action.origin!==ORIGIN||!/^\/post(?:\.php)?$/.test(action.pathname)||!targets.length||targets.some(t=>Number(t)!==TOPIC)||Number(fields.get('p'))>0)throw Error('Destination non confirmée.');
  for(const k of ['f','p','t','mode','preview','draft','notify','attach_sig','post_icon']){action.searchParams.delete(k);fields.delete(k);}
  action.searchParams.set('t',TOPIC);action.searchParams.set('mode','reply');fields.set('t',TOPIC);fields.set('mode','reply');
  fields.set('subject','');fields.set('post','Envoyer');fields.set('message',(type==='VIT-SUG'?'Suggestion de forum : '+text(payload.title,120):'Action interne de gestion de la vitrine')+'\n\nVITRINE-V1:'+encode(e)+'\nFIN-VITRINE-V1');
  for(const k of ['disable_html','disable_bbcode','disable_smilies'])fields.set(k,'1');
  if(!authorized())throw Error('Session non autorisée.');
  attempted=true;const res=await fetch(action,{method:'POST',credentials:'same-origin',body:fields});
  if(!res.ok||new URL(res.url).origin!==ORIGIN)throw Error('Réponse non confirmée.');
  const rows=await loadRegister();if(!rows.some(r=>r.entry.id===e.id&&r.author===PILOT))throw Error('Message non retrouvé.');
  return rows;
 }catch(error){if(attempted){uncertain=true;throw Error('Enregistrement non confirmé. Aucun renvoi automatique ; consultez le registre avant de continuer.');}throw error;}
 finally{busy=false;}
}
function mount(container){
 if(!authorized()||!container||container.dataset.vitrineMounted)return;container.dataset.vitrineMounted='1';
 const d=container.ownerDocument,el=(tag,txt,cls)=>{let n=d.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
 const button=(txt,fn,cls)=>{let b=el('button',txt,cls||'vg-btn');b.type='button';b.onclick=fn;return b;};
 const style=el('style');style.textContent='.vg{max-width:1250px;margin:auto;color:var(--ink)}.vg h1{font-size:26px;margin:0 0 18px}.vg-tabs{display:flex;gap:4px;overflow:auto;border-bottom:1px solid var(--line);margin-bottom:20px}.vg-tabs button{border:0;background:transparent;color:var(--muted);padding:12px 14px;white-space:nowrap;border-bottom:3px solid transparent}.vg-tabs button[aria-selected=true]{color:var(--blue);border-color:var(--blue);font-weight:700}.vg-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}.vg button:not(.tr-btn),.vg input,.vg select,.vg textarea{font:inherit}.vg-btn,.vg input,.vg select,.vg textarea{padding:9px 12px;border:1px solid var(--line);border-radius:6px;color:var(--ink);background:var(--panel)}.vg-btn:hover{border-color:var(--blue);color:var(--blue)}.vg-btn:disabled{opacity:.5;cursor:not-allowed}.vg table{width:100%;border-collapse:collapse;font-size:14px}.vg td,.vg th{padding:12px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top}.vg th{background:var(--soft);white-space:nowrap}.vg table a,.vg a{color:var(--blue)}.vg-scroll{overflow:auto}.vg-panel{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:18px;margin:12px 0}.vg label{display:block;margin:10px 0}.vg label :is(input,textarea){display:block;width:100%;margin-top:5px}.vg textarea{min-height:90px;resize:vertical}.vg-note{color:var(--muted)}.vg-error{color:#c54a45}.vg-count{font-weight:650;color:var(--muted)}.vg-vote{display:flex;gap:8px;flex-wrap:wrap}.vg [data-vote=yes]{color:#28864e}.vg [data-vote=reserved]{color:#b38322}.vg [data-vote=no]{color:#c54a45}';
 style.textContent+='.vg-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin:0 0 22px}\n    .vg-stat{display:flex;align-items:center;gap:13px;border:1px solid var(--line);border-radius:13px;padding:17px;background:var(--panel);color:var(--ink);text-align:left;cursor:pointer;min-width:0;transition:border-color .15s,background .15s}\n    .vg-stat:hover,.vg-stat[aria-pressed=true]{border-color:var(--blue);background:var(--active)}\n    .vg-stat-icon{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:10px;color:var(--vg-accent);background:color-mix(in srgb,var(--vg-accent) 15%,transparent)}\n    .vg-stat-icon svg{width:22px;height:22px}\n    .vg-stat-copy{display:grid;gap:1px;min-width:0}.vg-stat-label{color:var(--muted);font-size:13px;white-space:normal}.vg-stat-number{font-size:25px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}\n    .vg-tone-0{--vg-accent:#8253b4}.vg-tone-1{--vg-accent:#278ec0}.vg-tone-2{--vg-accent:#d69b24}.vg-tone-3{--vg-accent:#70a83e}.vg-tone-4{--vg-accent:#df6552}@media(max-width:1100px){.vg-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.vg-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.vg-stats{gap:8px;margin-bottom:14px}.vg-stat{padding:12px;gap:8px}.vg-stat-icon{width:34px;height:34px}.vg-stat-number{font-size:22px}}@media(max-width:360px){.vg-stats{grid-template-columns:1fr}}.vg .tr-btn{white-space:nowrap;font-weight:650}.vg .tr-btn.primary{color:white}.vg .tr-btn.primary:hover:not(:disabled){filter:brightness(.95)}.vg a.tr-btn{color:var(--ink)}';
 const box=el('div',undefined,'vg');box.append(style,el('h1','Gestion de la vitrine'));
 const bar=el('div',undefined,'vg-tabs');bar.setAttribute('role','tablist');const feedback=el('p','Chargement du registre…','vg-note');feedback.setAttribute('role','status');const body=el('div');box.append(bar,feedback,body);container.append(box);
 let active='Suggestions',data=null,rows=[],focus=null,filter='',query='',writing=false;
 function setFeedback(t,error=false){feedback.textContent=t;feedback.className=error?'vg-error':'vg-note';}
 function drawTabs(){bar.replaceChildren();tabs.forEach(t=>{let b=button(t,()=>{active=t;focus=null;render();});b.setAttribute('role','tab');b.setAttribute('aria-selected',String(active===t));bar.append(b);});}
 function link(url,label){let a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function table(headers,lines){let scroll=el('div',undefined,'vg-scroll'),t=el('table'),h=el('thead'),tr=el('tr');headers.forEach(v=>tr.append(el('th',v)));h.append(tr);t.append(h);let tb=el('tbody');for(const line of lines){let tr=el('tr');for(const v of line){let td=el('td');td.append(v?.nodeType?v:d.createTextNode(String(v??'')));tr.append(td);}tb.append(tr);}t.append(tb);scroll.append(t);return scroll;}
 async function refresh(){if(writing)return;setFeedback('Actualisation…');try{rows=await loadRegister();data=reduceEvents(rows);setFeedback('Registre synchronisé.');render();}catch(e){data=null;setFeedback(e.message,true);render();}}
 async function action(type,payload){if(writing||uncertain)return;writing=true;setFeedback('Enregistrement…');try{rows=await publish(type,payload);data=reduceEvents(rows);setFeedback('Intervention enregistrée.');}catch(e){setFeedback(e.message,true);}finally{writing=false;render();}}
 const act=(target,actionName,payload={})=>action('VIT-ACT',{target,action:actionName,...payload});
 const ui=root.FATeamUI;const icons={refresh:'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',external:'M13 5h6v6m0-6-9 9m7-1v6H5V7h6',plus:'M12 5v14M5 12h14',check:'M4 12l5 5L20 6',cancel:'M6 6l12 12M18 6 6 18',new:'M4 4h16l2 10v6H2v-6zM2 14h6l2 3h4l2-3h6',study:'M3 12a9 9 0 1 0 2.5-6.2L3 8M3 3v5h5M12 7v5l3 2',waiting:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',accepted:'M4 12l5 5L20 6',rejected:'M6 6l12 12M18 6 6 18'};
 function graphic(name){const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg'),path=d.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',icons[name]);svg.append(path);return svg;}
 function decorate(b,label,name,compact=false){if(ui?.paths[name])return ui.decorate(b,label,name,compact);b.replaceChildren(graphic(name));const span=el('span',label,compact?'tr-btn-label':undefined);b.append(span);b.title=label;b.setAttribute('aria-label',label);if(compact)b.classList.add('tr-compact-responsive');return b;}
 function tools(){let wrap=el('div',undefined,'vg-tools'),reload=button('Actualiser',refresh,'tr-btn'),reg=link('/t401522-','Registre');reg.className='tr-btn';wrap.append(decorate(reload,'Actualiser','refresh',true),decorate(reg,'Registre','external',true));return wrap;}
 function counters(){const grid=el('div',undefined,'vg-stats');Object.entries(statuses).forEach(([v,label],i)=>{const b=button('',()=>{filter=filter===v?'':v;focus=null;render();},'vg-stat vg-tone-'+i);b.setAttribute('aria-pressed',String(filter===v));const ic=el('span',undefined,'vg-stat-icon'),copy=el('span',undefined,'vg-stat-copy');ic.append(graphic(v));copy.append(el('span',String(data.suggestions.filter(s=>s.status===v).length),'vg-stat-number'),el('span',label,'vg-stat-label'));b.append(ic,copy);grid.append(b);});return grid;}

 function addForm(){let panel=el('form',undefined,'vg-panel'),title=el('input'),url=el('input'),reason=el('textarea');title.required=url.required=reason.required=true;title.maxLength=120;url.maxLength=300;url.type='url';reason.maxLength=1500;for(let [label,field] of [['Nom du forum *',title],['Adresse du forum *',url],['Motivation *',reason]]){let l=el('label',label);l.append(field);panel.append(l);}let submit=decorate(button('Enregistrer',()=>{},'tr-btn primary tr-shared-action tr-shared-save'),'Enregistrer','check');submit.type='submit';submit.disabled=uncertain||writing;let cancel=decorate(button('Annuler',()=>{focus=null;render();},'tr-btn tr-shared-action'),'Annuler','cancel');let actions=el('div',undefined,'tr-actions');actions.append(submit,cancel);panel.append(actions);panel.onsubmit=e=>{e.preventDefault();const p={title:text(title.value,120),url:webURL(url.value),relation:'Équipe Forumactif',reason:text(reason.value,1500),source:'internal'};if(!p.title||!p.url||!p.reason){setFeedback('Complétez les trois champs avec une adresse HTTP ou HTTPS valide.',true);return;}if(data.suggestions.some(s=>s.url===p.url)){setFeedback('Ce forum possède déjà une suggestion.',true);return;}focus=null;action('VIT-SUG',p);};return panel;}
 function detail(s){let p=el('section',undefined,'vg-panel');p.append(button('← Toutes les suggestions',()=>{focus=null;render();}),el('h2',s.title),link(s.url,'Visiter le forum'),el('p',s.author.name+' · '+s.source+' · '+s.author.date,'vg-note'),el('p',s.reason),el('p','Statut : '+statuses[s.status]+' · Vote '+(s.open?'ouvert':'fermé')));
 let controls=el('div',undefined,'vg-tools'),state=el('select');for(const [v,label] of Object.entries(statuses)){let o=el('option',label);o.value=v;o.selected=v===s.status;state.append(o);}controls.append(state,button('Modifier le statut',()=>act(s.id,'status',{status:state.value})),button(s.open?'Clôturer le vote':'Ouvrir le vote',()=>act(s.id,s.open?'close':'open')));p.append(controls);
 p.append(el('h3','Avis de l’équipe'));const tally=Object.keys(opinions).map(v=>opinions[v]+' : '+[...s.votes.values()].filter(x=>x.opinion===v).length);p.append(el('p',tally.join(' · '),'vg-count'));
 p.append(table(['Membre','Avis','Commentaire','Date'],[...s.votes.values()].map(v=>[v.author.name,opinions[v.opinion],v.comment,v.author.date])));
 if(s.open){let comment=el('textarea');comment.placeholder='Commentaire facultatif';comment.maxLength=1000;comment.value=s.votes.get(PILOT)?.comment||'';let votes=el('div',undefined,'vg-vote');for(const [v,label] of Object.entries(opinions)){let b=button(label,()=>act(s.id,'vote',{opinion:v,comment:comment.value}));b.dataset.vote=v;b.setAttribute('aria-pressed',String(s.votes.get(PILOT)?.opinion===v));votes.append(b);}if(s.votes.has(PILOT))votes.append(button('Retirer mon avis',()=>act(s.id,'withdraw')));p.append(comment,votes);}
 return p;}
 function render(){drawTabs();body.replaceChildren(tools());if(!data)return;
  if(active==='Suggestions'){body.append(counters());
   if(focus==='add'){body.append(addForm());return;}if(focus){let s=data.suggestions.find(s=>s.id===focus);if(s){body.append(detail(s));return;}}
   let opts=el('div',undefined,'vg-tools'),search=el('input'),select=el('select');search.placeholder='Rechercher un forum…';search.value=query;search.onchange=()=>{query=search.value;render();};for(const [v,l] of [['','Tous les statuts'],...Object.entries(statuses)]){let o=el('option',l);o.value=v;o.selected=v===filter;select.append(o);}select.onchange=()=>{filter=select.value;render();};opts.append(search,select,decorate(button('Suggérer un forum',()=>{focus='add';render();},'tr-btn primary'),'Suggérer un forum','plus'));body.append(opts);
   let list=data.suggestions.filter(s=>(!filter||s.status===filter)&&(!query||(s.title+' '+s.url+' '+s.author.name).toLowerCase().includes(query.toLowerCase())));body.append(table(['Forum','Proposé par','Provenance','Statut','Favorables','Réservés','Défavorables',''],list.map(s=>[s.title,s.author.name,s.source,statuses[s.status],...Object.keys(opinions).map(v=>[...s.votes.values()].filter(x=>x.opinion===v).length),button('Étudier',()=>{focus=s.id;render();})])));if(!list.length)body.append(el('p','Aucune suggestion à afficher.','vg-note'));
  }else if(active==='Signalements'){body.append(table(['Forum','Motif','Commentaire','Auteur'],data.reports.map(s=>[s.title,s.motif,s.comment,s.author.name])));if(!data.reports.length)body.append(el('p','Aucun signalement au format V2027.','vg-note'));}
  else if(active==='Historique'){body.append(table(['Auteur','Action','Forum','Trace'],[...data.history].reverse().map(r=>[r.name,r.label,r.target||r.entry.payload.title||'',link('/t401522-#'+r.post,'#'+r.post)])));}
  else body.append(el('p','Module prévu dans une prochaine étape. Aucune modification du catalogue depuis ce pilote.','vg-note'));
  if(writing||uncertain)for(const b of body.querySelectorAll('button'))if(b.textContent!=='Actualiser'&&!b.textContent.startsWith('←'))b.disabled=true;
 }
 render();refresh();
}
root.FATeamVitrine=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);

