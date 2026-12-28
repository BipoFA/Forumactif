/* FdF V2027 — gestion de la vitrine, pilote Bipo uniquement.
 * Dossier V2 : historique des interventions conservé dans le message ; identité native.
 * Aucun contenu du registre n'est stocké sur GitHub.
 */
(function(root){
'use strict';
const ORIGIN='https://forum.forumactif.com', TOPIC=401522, FIRST=3350459, PILOT=112158;
const statuses={new:'Nouvelle',study:'En cours d’étude',done:'Étude terminée',referenced:'Forum référencé'};
const outcomes={accepted:'Retenue',reserved:'Réservée',rejected:'Non retenue'};
const legacyStatuses={new:statuses.new,study:statuses.study,waiting:'En attente',...outcomes};
const obsoletePosts=new Set([3445653,3445654,3445655]); // Essais supprimés du périmètre de gestion.
const stateOf=v=>Object.hasOwn(outcomes,v)||v==='waiting'?'done':v==='study'?'study':'new';
const outcomeOf=v=>Object.hasOwn(outcomes,v)?v:null;
const outcomeLabel=s=>outcomes[s.outcome]||'—';
const stateLabel=v=>statuses[v]||legacyStatuses[v]||'—';
const publicCategories={'Air':'Air du temps et société','Animaux':'Animaux','Art':'Art, culture et loisirs','Autos':'Autos','Cinéma':'Cinéma, télévision','Economie':'Economie, droit, finance','Rpg':'Forums RPG','Informatique':'Informatique et Internet','Jeux':'Jeux','Jeuxvideo':'Jeux vidéo','Motos':'Motos','Musique':'Musique','Nature':'Nature et évasion','Sciences':'Sciences et savoirs','Sports':'Sports et passions'};
const historyActions={suggest:'Suggestion reçue',report:'Signalement reçu',rename:'Modification du nom',study:'Ouverture du vote',vote:'Enregistrement d’un avis',withdraw:'Retrait d’un avis',close:'Clôture du vote',reference:'Référencement',unreference:'Retrait du référencement',outcome:'Résultat du vote',status:'Ancien état de traitement',draft:'Enregistrement d’un brouillon'};
function historyKind(r){const e=r.entry,p=e.payload||{};if(e.type==='VIT-SUG')return 'suggest';if(e.type==='VIT-SIG')return 'report';if(p.action==='workflow'){if(p.status==='study')return 'study';if(p.status==='referenced')return 'reference';if(p.status==='done')return r.label==='Référencement retiré'?'unreference':p.outcome?'close':'outcome';}return ({open:'study',close:'close',vote:'vote',withdraw:'withdraw',status:'status',outcome:'outcome',rename:'rename',publicDraft:'draft'})[p.action]||'status';}
const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function historyTime(value){const v=normalize(value);let m=v.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})(?:\D+(\d{1,2})[:h](\d{2}))?/);if(m)return Date.UTC(+m[3]+(+m[3]<100?2000:0),+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0));m=v.match(/(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})(?:\D+(\d{1,2})[:h](\d{2}))?/);if(m){const month=m[2].startsWith('juil')||m[2]==='jul'?6:['jan','fev','mar','avr','mai','jui','jul','aou','sep','oct','nov','dec'].findIndex(x=>m[2].startsWith(x));if(month>=0)return Date.UTC(+m[3],month,+m[1],+(m[4]||0),+(m[5]||0));}m=v.match(/\b(aujourd.hui|hier)\b.*?(\d{1,2})[:h](\d{2})/);if(m){const p=new Intl.DateTimeFormat('fr-FR',{year:'numeric',month:'numeric',day:'numeric',timeZone:'Europe/Paris'}).formatToParts(new Date()),get=k=>Number(p.find(x=>x.type===k).value);return Date.UTC(get('year'),get('month')-1,get('day')-(m[1]==='hier'?1:0),+m[2],+m[3]);}return 0;}
function filteredHistory(history,author,forum,kind){return history.map((r,i)=>({r,i,t:historyTime(r.date)})).filter(({r})=>(!kind||historyKind(r)===kind)&&normalize(r.name).includes(normalize(author))&&normalize(r.target||r.entry.payload?.title).includes(normalize(forum))).sort((a,b)=>b.t-a.t||b.r.post-a.r.post||b.i-a.i).map(x=>x.r);}
function checkedDraft(raw){
 if(!raw||typeof raw!=='object')return null;const p={title:text(raw.title,120),url:webURL(raw.url),nativeUrl:webURL(raw.nativeUrl),domainUrl:webURL(raw.domainUrl),category:text(raw.category,40),description:text(raw.description,4000),image:webURL(raw.image),date:text(raw.date,10),profile:webURL(raw.profile),interview:webURL(raw.interview),favorite:raw.favorite===true,recommendedBy:text(raw.recommendedBy,100)};
 if(!p.title||!p.url||!Object.hasOwn(publicCategories,p.category)||!p.description||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isFinite(Date.parse(p.date))||new Date(p.date).toISOString().slice(0,10)!==p.date)return null;
 for(const k of ['url','nativeUrl','domainUrl','image','profile','interview'])if((raw[k]&&!p[k])||p[k].length>600)return null;
 if(p.image&&!p.image.startsWith('https:'))return null;
 for(const [k,re] of [['profile',/^\/u\d+(?:-.*)?$/],['interview',/^\/t\d+(?:-.*)?$/]])if(p[k]){const u=new URL(p[k]);if(u.origin!==ORIGIN||!re.test(u.pathname))return null;}
 if(!p.favorite)p.recommendedBy='';return p;
}
const publicKey=value=>urlKey(value)==='never-utopia.com'?'never-utopia.actifforum.com':urlKey(value);
const opinions={yes:'Favorable',reserved:'Réservé',no:'Défavorable'};
const tabs=['Suggestions','Forums référencés','Signalements','Contrôle des forums','Captures','Historique'];
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const authorized=()=>root.location?.origin===ORIGIN && root.top===root && Number(root._userdata?.user_id)===PILOT && [1,2].includes(Number(root._userdata?.user_level));
const decisionOwner=id=>Number(id)===PILOT;
const decisionAction=p=>p.action==='outcome'||p.action==='close'||(p.action==='workflow'&&['done','referenced'].includes(p.status))||(p.action==='status'&&['accepted','reserved','rejected'].includes(p.status));
const mayApply=(id,p)=>!decisionAction(p)||decisionOwner(id);
const staffAuthor=id=>id===PILOT; // L'ouverture ultérieure exige une liste staff vérifiée, indépendante des payloads.
const validID=id=>typeof id==='string'&&/^VIT-(?:SUG|SIG|ACT)-[a-f0-9-]{36}$/i.test(id);
function webURL(v){try{let u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function decode(s){let b=s.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))));}
function encode(e){const bytes=new TextEncoder().encode(JSON.stringify(e));let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function eventFrom(post) {
 const id=Number(post.id?.match(/^p(\d+)$/)?.[1]);if(!id||id===FIRST||obsoletePosts.has(id))return null;
 const a=post.querySelector('.author a[href^="/u"]')||post.querySelector('.postprofile dt strong a[href^="/u"]');
 const author=Number(a?.getAttribute('href')?.match(/^\/u(\d+)$/)?.[1]);if(!author)return null;
 const body=post.querySelector('.content')?.textContent||'';
 const matches=[...body.matchAll(/VITRINE-V1:([A-Za-z0-9_-]{1,45000}?)\s*FIN-VITRINE-V1\b/g)];if(matches.length!==1)return null;
 let e;try{e=decode(matches[0][1]);}catch{return null;}
 if(![1,2].includes(e?.version)||e.version===2&&(e.type!=='VIT-SUG'||author!==PILOT)||!validID(e.id)||!e.id.startsWith(e.type+'-')||!e.payload||typeof e.payload!=='object')return null;
 return {entry:e,post:id,author,name:text(a.textContent,100),date:cleanDate(text(post.querySelector('.author')?.textContent,200),text(a.textContent,100)),marker:matches[0][1]};
}
function urlKey(value){try{const u=new URL(value);return u.hostname.toLowerCase().replace(/^www\./,'')+u.pathname.replace(/\/+$/,'').replace(/^\/forum$/i,'');}catch{return '';}}
function cleanDate(value,name){let v=String(value||'').trim();const prefix='Par '+name;if(v.toLowerCase().startsWith(prefix.toLowerCase()))v=v.slice(prefix.length).replace(/^\s*[-·:,]?\s*/,'');return v;}
function applyEvent(s,r){
 const p=r.entry.payload;let label='';if(!mayApply(r.author,p))return label;
 if(p.action==='open'&&!s.open&&s.status!=='referenced'&&!['accepted','rejected'].includes(s.outcome)){s.open=true;s.status='study';s.outcome=null;label='Vote ouvert';}
 if(p.action==='close'&&s.open){s.open=false;s.status='done';label='Vote clôturé';}
 if(p.action==='vote'&&s.open&&Object.hasOwn(opinions,p.opinion)){const v={opinion:p.opinion,comment:text(p.comment,1000),author:r,id:r.entry.id};s.votes.set(r.author,v);s.voteHistory.push(v);label='Avis : '+opinions[p.opinion];}
 if(p.action==='withdraw'&&s.open&&s.votes.has(r.author)){s.votes.delete(r.author);label='Avis retiré (historique)';}
 if(p.action==='status'&&Object.hasOwn(legacyStatuses,p.status)){s.status=stateOf(p.status);s.outcome=outcomeOf(p.status);s.open=p.status==='study';label='Ancien statut : '+legacyStatuses[p.status];}
 if(p.action==='workflow'&&p.status==='study'&&['new','done'].includes(s.status)){s.status='study';s.open=true;s.outcome=null;label='Étude lancée – vote ouvert';}
 if(p.action==='workflow'&&p.status==='done'&&s.status==='study'&&s.open&&Object.hasOwn(outcomes,p.outcome)){s.status='done';s.open=false;s.outcome=p.outcome;label='Vote clôturé : '+outcomes[p.outcome];}
 if(p.action==='workflow'&&p.status==='referenced'&&s.status==='done'&&!s.open&&s.outcome==='accepted'){s.status='referenced';label='Forum référencé';}
 if(p.action==='workflow'&&p.status==='done'&&s.status==='referenced'){s.status='done';label='Référencement retiré';}
 if(p.action==='workflow'&&p.status==='done'&&s.status==='study'&&!s.open&&Object.hasOwn(outcomes,p.outcome)){s.status='done';s.outcome=p.outcome;label='Résultat : '+outcomes[p.outcome];}
 if(p.action==='outcome'&&s.status==='done'&&!s.open&&Object.hasOwn(outcomes,p.outcome)){s.outcome=p.outcome;label='Résultat : '+outcomes[p.outcome];}
 if(p.action==='publicDraft'&&s.status==='referenced'&&checkedDraft(p.draft)){s.publicDraft=checkedDraft(p.draft);label='Brouillon de fiche enregistré';}
 if(p.action==='rename'&&text(p.title,120)){s.title=text(p.title,120);label='Nom modifié : '+s.title;}
 if(label)s.events.push({id:r.entry.id,action:p.action,opinion:p.opinion,comment:text(p.comment,1000),status:p.status,outcome:p.outcome,author:r.author,name:r.name,date:r.date,post:r.post,...(p.action==='rename'?{title:text(p.title,120),previousTitle:text(p.previousTitle,120)}:{}),...(p.action==='publicDraft'?{draft:s.publicDraft}:{})});
 return label;
}
function reduceEvents(rows){
 const suggestions=new Map(),reports=new Map(),seen=new Set(),history=[],sorted=rows.filter(r=>!obsoletePosts.has(r.post)).sort((a,b)=>a.post-b.post);
 // Un dossier staff V2 prime sur son entrée V1. Les anciennes traces restent intactes.
 const snapshots=new Map();
 for(const r of sorted)if(r.entry.version===2&&r.entry.type==='VIT-SUG'&&staffAuthor(r.author)&&!snapshots.has(r.entry.id))snapshots.set(r.entry.id,r);
 for(const r of sorted){
  const e=r.entry,p=e.payload;if(seen.has(e.id))continue;
  if(e.type==='VIT-SUG'){
   if(snapshots.has(e.id)&&snapshots.get(e.id)!==r)continue;
   const title=text(p.title,120),url=webURL(p.url),reason=text(p.reason,1500);if(!title||!url||!reason)continue;
   const origin=e.version===2&&p.origin&&typeof p.origin.name==='string'?{author:p.origin.author,name:text(p.origin.name,100),date:text(p.origin.date,200)}:r;
   const dossier={id:e.id,title,url,reason,relation:text(p.relation,120),source:p.source==='import'&&staffAuthor(r.author)?'Import Excel':staffAuthor(r.author)&&p.source==='internal'?'Équipe':'Membre',author:origin,status:stateOf(e.version===2?p.initialStatus:'new'),outcome:outcomeOf(e.version===2?p.initialStatus:null),initialStatus:e.version===2&&Object.hasOwn(legacyStatuses,p.initialStatus)?p.initialStatus:'new',open:false,votes:new Map(),voteHistory:[],events:[],record:r,legacyThrough:e.version===2?Number(p.legacyThrough)||0:0,historical:e.version===2&&Array.isArray(p.historical)?p.historical.filter(v=>v&&typeof v.name==='string'&&typeof v.score==='number'&&Number.isFinite(v.score)):[],category:e.version===2?text(p.category,120):''};
   seen.add(e.id);suggestions.set(e.id,dossier);history.push({...r,name:origin.name||r.name,label:'Suggestion reçue',target:title});
   if(e.version===2&&Array.isArray(p.events))for(const x of p.events){if(!validID(x.id)||!x.id.startsWith('VIT-ACT-')||!staffAuthor(x.author)||seen.has(x.id))continue;const event={entry:{id:x.id,payload:x},author:x.author,name:text(x.name,100),date:text(x.date,200),post:r.post};const label=applyEvent(dossier,event);if(label){seen.add(x.id);history.push({...event,label,target:dossier.title});}}
  }else if(e.type==='VIT-SIG'){
   const title=text(p.title,120),motif=text(p.motif,100),comment=text(p.comment,1500);if(!title||!motif||!comment)continue;
   seen.add(e.id);reports.set(e.id,{id:e.id,title,url:webURL(p.url||p.forumUrl||''),motif,comment,author:r});history.push({...r,label:'Signalement reçu'});
  }else if(e.type==='VIT-ACT'&&staffAuthor(r.author)){
   const s=suggestions.get(p.target);if(!s||r.post<=s.legacyThrough||s.record.entry.version===2)continue;
   const label=applyEvent(s,r);if(label){seen.add(e.id);history.push({...r,label,target:s.title});}
  }
 }
 for(const s of suggestions.values()){
  s.reports=[...reports.values()].filter(r=>r.url?urlKey(r.url)===urlKey(s.url):r.title===s.title&&[...suggestions.values()].filter(x=>x.title===r.title).length===1);
 }
 return {suggestions:[...suggestions.values()],reports:[...reports.values()],history};
}
function snapshot(s,events,legacyThrough){
 return {version:2,type:'VIT-SUG',id:s.id,payload:{title:s.title,url:s.url,reason:s.reason,relation:s.relation,source:s.source==='Import Excel'?'import':s.source==='Équipe'?'internal':'member',origin:{author:s.author.author,name:s.author.name,date:s.author.date},initialStatus:s.initialStatus,events,legacyThrough,historical:s.historical,category:s.category}};
}
function message(e){
 const p=e.payload, safe=v=>String(v??'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/VITRINE-V1:/g,'VITRINE V1 :');
 const r={entry:e,author:PILOT,name:p.origin?.name||'Bipo',date:p.origin?.date||'',post:1};
 const dossier=reduceEvents([r]).suggestions[0];if(!dossier)throw Error('Dossier invalide.');
 const lines=['[b]Suggestion de forum : '+safe(p.title)+'[/b]','Adresse : '+safe(p.url),'Proposé par : '+safe(p.origin?.name||'Bipo'),'Origine : '+safe(dossier.source),'Catégorie historique : '+safe(p.category||'Non renseignée'),'Projet historique : '+safe(p.relation||'Non renseigné'),'Date initiale : '+safe(p.origin?.date||'Date du message'),'État de traitement : '+statuses[dossier.status],'Résultat du vote : '+outcomeLabel(dossier),'Vote : '+(dossier.open?'ouvert':'fermé'),'','[b]Motivation[/b]',safe(p.reason),'','[b]Avis de l’équipe[/b]'];
 for(const [key,label] of Object.entries(opinions)){const n=[...dossier.votes.values()].filter(v=>v.opinion===key).length;lines.push(label+' : '+n+' ('+(dossier.votes.size?Math.round(n/dossier.votes.size*100):0)+' %)');}
 for(const v of dossier.voteHistory)lines.push(safe(v.author.name)+' · '+opinions[v.opinion]+' · '+safe(v.author.date)+(v.comment?' : '+safe(v.comment):''));
 if(dossier.historical.length){lines.push('','[b]Évaluations historiques – Excel[/b]');for(const v of dossier.historical)lines.push(safe(v.name)+' : '+safe(v.score));}
 if(dossier.publicDraft){const f=dossier.publicDraft;lines.push('','[b]Brouillon de la fiche publique (non publié)[/b]','Nom : '+safe(f.title),'Adresse publique : '+safe(f.url),'Adresse native : '+safe(f.nativeUrl),'Domaine personnalisé : '+safe(f.domainUrl),'Catégorie : '+safe(publicCategories[f.category]),'Date de référencement : '+safe(f.date),'Description : '+safe(f.description),'Capture : '+safe(f.image),'Profil : '+safe(f.profile),'Interview : '+safe(f.interview),'Coup de cœur : '+(f.favorite?'Oui':'Non'),'Recommandé par : '+safe(f.recommendedBy));}
 lines.push('','[b]Historique des interventions[/b]');for(const x of dossier.events)lines.push(safe(x.date)+' · '+safe(x.name)+' · '+safe(x.action==='workflow'?(stateLabel(x.status)+(x.outcome?' – '+outcomes[x.outcome]:'')):x.action==='outcome'?outcomes[x.outcome]:x.action==='status'?stateLabel(x.status):x.action==='vote'?opinions[x.opinion]:x.action==='open'?'Vote ouvert':x.action==='close'?'Vote clôturé':x.action==='rename'?'Nom modifié : '+x.previousTitle+' → '+x.title:x.action==='publicDraft'?'Brouillon de fiche enregistré':'Avis retiré'));
 const code=encode(e);if(code.length>45000)throw Error('Dossier trop volumineux : aucune donnée supprimée.');
 lines.push('','[size=1][color=transparent]VITRINE-V1:'+code+' FIN-VITRINE-V1[/color][/size]');
 const result=lines.join('\n');if(result.length>60000)throw Error('Dossier trop volumineux : aucune donnée supprimée.');return result;
}
if(typeof module!=='undefined'&&module.exports){module.exports={reduceEvents,eventFrom,encode,decode,webURL,authorized,snapshot,message,cleanDate,mayApply,checkedDraft,filteredHistory,historyKind};return;}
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
async function prepare(post,marker){
 const mode=post?'editpost':'reply',r=await fetch('/post?'+(post?'p='+post:'t='+TOPIC)+'&mode='+mode,{credentials:'same-origin',cache:'no-store'});
 if(!r.ok||new URL(r.url).origin!==ORIGIN)throw Error('Formulaire inaccessible.');
 const form=[...parse(await r.text()).forms].find(f=>f.querySelector('textarea[name=message]')&&f.querySelector('[name=mode]')?.value===mode&&f.querySelector(post?'[name=p]':'[name=t]')?.value===String(post||TOPIC));
 if(!form)throw Error('Permission native non confirmée.');
 const action=new URL(form.getAttribute('action'),ORIGIN),fields=new URLSearchParams(new FormData(form));
 if(action.origin!==ORIGIN||action.pathname!=='/post'||[...fields.getAll('t'),...action.searchParams.getAll('t')].some(t=>Number(t)!==TOPIC))throw Error('Destination inattendue.');
 if(post){const raw=form.querySelector('textarea[name=message]').value,matches=[...raw.matchAll(/VITRINE-V1:([A-Za-z0-9_-]{1,45000}?)\s*FIN-VITRINE-V1\b/g)];if(matches.length!==1||matches[0][1]!==marker)throw Error('Dossier modifié depuis sa lecture. Actualisez.');}
 for(const k of ['delete','preview','draft','add_file','filecomment','disable_bbcode','modif_topic_title','notify','post_icon','attach_sig'])fields.delete(k);
 fields.set('mode',mode);if(post){fields.set('p',String(post));fields.set('edit_reason','Suivi de la vitrine V2027');}else{fields.set('t',String(TOPIC));fields.set('subject','');}
 fields.set('post','Envoyer');fields.set('disable_html','1');fields.set('disable_smilies','1');return {action,fields};
}
async function publish(type,payload,expected){
 if(!authorized()||busy||uncertain)throw Error('Envoi indisponible : actualisez le registre avant toute nouvelle opération.');
 if(!navigator.locks)throw Error('Verrouillage local indisponible. Aucun envoi.');
 busy=true;let attempted=false,nativeHint='';
 try{return await navigator.locks.request('fdf-vitrine-'+PILOT,{ifAvailable:true},async lock=>{
  if(!lock)throw Error('Une intervention est déjà en cours dans un autre onglet.');
  const fresh=await loadRegister(),data=reduceEvents(fresh);let e,post=null,marker=null;
  if(type==='VIT-SUG'){
   if(data.suggestions.some(s=>urlKey(s.url)===urlKey(payload.url)))throw Error('Ce forum possède déjà une suggestion.');
   e={version:2,type,id:type+'-'+crypto.randomUUID(),payload:{...payload,initialStatus:payload.source==='import'&&['accepted','reserved'].includes(payload.initialStatus)?payload.initialStatus:'new',events:[],legacyThrough:0}};
  }else{
   const s=data.suggestions.find(s=>s.id===payload.target);if(!s||!expected||JSON.stringify(s.record.entry)!==JSON.stringify(expected.record.entry)||JSON.stringify(s.events)!==JSON.stringify(expected.events))throw Error('Le dossier a changé. Actualisez avant de continuer.');
   if(['withdraw','open','close','status'].includes(payload.action))throw Error('Utilisez les nouveaux états de traitement.');
   const actor=Number(root._userdata?.user_id);if(!mayApply(actor,payload))throw Error('Décision réservée à Bipo.');
   const date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date());
   const x={id:'VIT-ACT-'+crypto.randomUUID(),action:payload.action,opinion:payload.opinion,comment:text(payload.comment,1000),status:payload.status,outcome:payload.outcome,author:actor,name:text(root._userdata?.username,100)||'Bipo',date};
   if(payload.action==='publicDraft'){x.draft=checkedDraft(payload.draft);if(!x.draft)throw Error('Champs de la fiche invalides.');}
   if(payload.action==='rename'){x.title=text(payload.title,120);x.previousTitle=s.title;if(!x.title||x.title===s.title)throw Error('Saisissez un nouveau nom de forum.');}
    const candidate={entry:{id:x.id,payload:x},author:PILOT,name:x.name,date,post:s.record.post};
   const history=s.events.slice();if(!applyEvent(s,candidate))throw Error('Action non autorisée dans cet état.');
   // Les anciennes propositions d'un membre ne peuvent authentifier des votes du staff.
   // Le dossier de gestion est créé une seule fois sous le compte pilote, sans effacer l'entrée originale.
   if(staffAuthor(s.record.author)){post=s.record.post;marker=s.record.marker;if(typeof marker!=='string'||!marker)throw Error('Marqueur du dossier invalide. Actualisez.');}
   e=snapshot(s,[...history,x],Math.max(s.legacyThrough,...fresh.map(r=>r.post)));
  }
  const body=message(e),prepared=await prepare(post,marker);prepared.fields.set('message',body);
  if(!authorized())throw Error('Session non autorisée.');
  attempted=true;const res=await fetch(prepared.action,{method:'POST',credentials:'same-origin',body:prepared.fields,redirect:'follow'});
  if(!res.ok||new URL(res.url).origin!==ORIGIN){nativeHint='Retour HTTP '+res.status+'.';throw Error('Réponse non confirmée.');}
  const nativeText=parse(await res.text()).body?.textContent||'';
  if(/anti[- ]?flood|flood control|attendre (?:encore |au moins )?\d+ secondes?|trop (?:rapidement|de messages)|délai entre (?:deux|les) messages/i.test(nativeText))nativeHint='Forumactif indique une restriction de fréquence.';
  else if(/vous ne pouvez pas poster|vous n.avez pas (?:le droit|la permission)|vous devez être connecté/i.test(nativeText))nativeHint='Forumactif indique une restriction de publication.';
  const rows=await loadRegister();if(!rows.some(r=>r.author===PILOT&&(!post||r.post===post)&&JSON.stringify(r.entry)===JSON.stringify(e)))throw Error('Dossier non retrouvé.');
  return rows;
 });}catch(error){if(attempted){uncertain=true;throw Error('Enregistrement non confirmé. '+(nativeHint?nativeHint+' ':'')+'Aucun renvoi automatique ; consultez le registre avant de continuer.');}throw error;}
 finally{busy=false;}
}
async function loadCatalogue(){
 const res=await fetch('/h14-',{credentials:'same-origin',cache:'no-store'});if(!res.ok||new URL(res.url).origin!==ORIGIN)throw Error('Catalogue public inaccessible.');
 const d=parse(await res.text()),cards=[...d.querySelectorAll('.forum-card')];if(!cards.length)throw Error('Catalogue public non reconnu.');
 const items=cards.map(c=>{const q=s=>c.querySelector(s),url=webURL(q('.forum-links .forum-link')?.getAttribute('href')),host=url?new URL(url).hostname:'',native=/(^|\.)(forumactif\.com|actifforum\.com|forumactif\.org)$/.test(host);
  return checkedDraft({title:c.dataset.title||q('.forum-title')?.textContent,url,nativeUrl:native?url:'',domainUrl:native?'':url,category:c.dataset.category,description:(q('.forum-description .full-text')||q('.forum-description'))?.textContent,image:q('.forum-image')?.getAttribute('src')||'',date:c.dataset.date,profile:q('.forum-link-profil')?.getAttribute('href')||'',interview:q('.forum-link-interview')?.getAttribute('href')||'',favorite:c.dataset.fav==='true'||c.dataset.fav==='1',recommendedBy:q('.forum-recommended strong')?.textContent||''});});
 if(items.some(x=>!x)||new Set(items.map(x=>publicKey(x.url))).size!==items.length)throw Error('Catalogue public incomplet ou ambigu.');
 return items;
}
function mount(container){
 if(!authorized()||!container||container.dataset.vitrineMounted)return;container.dataset.vitrineMounted='1';
 const d=container.ownerDocument,el=(tag,txt,cls)=>{let n=d.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
 const button=(txt,fn,cls)=>{let b=el('button',txt,cls||'vg-btn');b.type='button';b.onclick=fn;return b;};
 const style=el('style');style.textContent='.vg{max-width:1250px;margin:auto;color:var(--ink)}.vg h1{font-size:26px;margin:0 0 18px}.vg-tabs{display:flex;gap:4px;overflow:auto;border-bottom:1px solid var(--line);margin-bottom:20px}.vg-tabs button{border:0;background:transparent;color:var(--muted);padding:12px 14px;white-space:nowrap;border-bottom:3px solid transparent}.vg-tabs button[aria-selected=true]{color:var(--blue);border-color:var(--blue);font-weight:700}.vg-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}.vg button:not(.tr-btn),.vg input,.vg select,.vg textarea{font:inherit}.vg-btn,.vg input,.vg select,.vg textarea{padding:9px 12px;border:1px solid var(--line);border-radius:6px;color:var(--ink);background:var(--panel)}.vg-btn:hover{border-color:var(--blue);color:var(--blue)}.vg-btn:disabled{opacity:.5;cursor:not-allowed}.vg table{width:100%;border-collapse:collapse;font-size:14px}.vg td,.vg th{padding:12px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top}.vg th{background:var(--soft);white-space:nowrap}.vg table a,.vg a{color:var(--blue)}.vg-scroll{overflow:auto}.vg-panel{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:18px;margin:12px 0}.vg label{display:block;margin:10px 0}.vg label :is(input,textarea){display:block;width:100%;margin-top:5px}.vg textarea{min-height:90px;resize:vertical}.vg-note{color:var(--muted)}.vg-error{color:#c54a45}.vg-count{font-weight:650;color:var(--muted)}.vg-vote{display:flex;gap:8px;flex-wrap:wrap}.vg [data-vote=yes]{color:#28864e}.vg [data-vote=reserved]{color:#b38322}.vg [data-vote=no]{color:#c54a45}';
 style.textContent+='.vg-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:0 0 22px}\n    .vg-stat{display:flex;align-items:center;gap:13px;border:1px solid var(--line);border-radius:13px;padding:17px;background:var(--panel);color:var(--ink);text-align:left;cursor:pointer;min-width:0;transition:border-color .15s,background .15s}\n    .vg-stat:hover,.vg-stat[aria-pressed=true]{border-color:var(--blue);background:var(--active)}\n    .vg-stat-icon{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:10px;color:var(--vg-accent);background:color-mix(in srgb,var(--vg-accent) 15%,transparent)}\n    .vg-stat-icon svg{width:22px;height:22px}\n    .vg-stat-copy{display:grid;gap:1px;min-width:0}.vg-stat-label{color:var(--muted);font-size:13px;white-space:normal}.vg-stat-number{font-size:25px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}\n    .vg-tone-0{--vg-accent:#8253b4}.vg-tone-1{--vg-accent:#278ec0}.vg-tone-2{--vg-accent:#d69b24}.vg-tone-3{--vg-accent:#70a83e}.vg-tone-4{--vg-accent:#df6552}.vg-tone-5{--vg-accent:#d69b24}@media(max-width:1100px){.vg-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.vg-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.vg-stats{gap:8px;margin-bottom:14px}.vg-stat{padding:12px;gap:8px}.vg-stat-icon{width:34px;height:34px}.vg-stat-number{font-size:22px}}@media(max-width:360px){.vg-stats{grid-template-columns:1fr}}.vg .tr-btn{white-space:nowrap;font-weight:650}.vg .tr-btn.primary{color:white}.vg .tr-btn.primary:hover:not(:disabled){filter:brightness(.95)}.vg a.tr-btn{color:var(--ink)}';
 style.textContent+='.vg .vg-list td,.vg .vg-list th{vertical-align:middle}.vg .vg-list td:not(:first-child),.vg .vg-list th:not(:first-child){text-align:center}.vg-result{display:grid;gap:3px;text-align:center}.vg-result strong{font-size:18px;font-weight:750}.vg-result small{color:var(--muted);font-size:12px}.vg-result[data-vote=yes] strong{color:#28864e}.vg-result[data-vote=reserved] strong{color:#bf781a}.vg-result[data-vote=no] strong{color:#c54a45}:host([data-theme=dark]) .vg-result[data-vote=yes] strong{color:#69c99b}:host([data-theme=dark]) .vg-result[data-vote=reserved] strong{color:#e5a34b}:host([data-theme=dark]) .vg-result[data-vote=no] strong{color:#ef8585}.vg-voting td{vertical-align:middle}.vg-voting textarea{min-width:170px;width:100%;min-height:60px}.vg-evaluate{text-align:center!important}.vg-result-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.vg-result-grid .vg-result{border:1px solid var(--line);border-radius:8px;padding:12px}.vg-old-vote{color:var(--muted)}.vg-voting select{max-width:145px}';
 style.textContent+='.vg .vg-state{font-weight:650}.vg-history-fold{margin:18px 0;border:1px solid var(--line);border-radius:8px}.vg-history-fold summary{display:flex;align-items:center;gap:12px;padding:12px 14px;cursor:pointer;font-weight:650;list-style:none}.vg-history-fold summary::-webkit-details-marker{display:none}.vg-history-fold summary:after{content:"";width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);margin:0 4px 4px 0}.vg-history-fold[open] summary:after{transform:rotate(225deg);margin-top:5px}.vg-history-fold summary small{margin-left:auto;color:var(--muted);font-weight:500}.vg-history-fold .vg-scroll{padding:0 12px 10px}.vg-pager{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:12px;flex-wrap:wrap;font-size:13px}.vg-pager span{margin-right:auto;color:var(--muted)}.vg-pager button{font-size:13px;padding:7px 11px}';
 style.textContent+='.vg-description{margin:-8px 0 20px;color:var(--muted);line-height:1.55}.vg-public-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}.vg-public-grid label{display:grid;gap:6px;min-width:0}.vg-public-grid input,.vg-public-grid select,.vg-public-grid textarea{width:100%;box-sizing:border-box}.vg-public-grid .vg-wide{grid-column:1/-1}.vg-public-grid input[type=checkbox]{width:auto;margin-right:8px}.vg-public-grid .vg-check{display:flex;align-items:center}.vg-public-preview{border:1px solid var(--line);border-radius:8px;padding:14px;margin:12px 0;max-width:500px;overflow-wrap:anywhere}.vg-public-preview img{display:block;width:100%;height:auto;max-height:250px;object-fit:contain;object-position:center;background:var(--soft);border-radius:6px}.vg-public-preview p{white-space:pre-wrap}.vg-public-preview h3{margin:12px 0 4px}@media(max-width:650px){.vg-public-grid{grid-template-columns:1fr}}';
 const box=el('div',undefined,'vg');box.append(style,el('h1','Gestion de la vitrine'),el('p',root.FATeamUI?.vitrineDescription||'','vg-description'));
 const bar=el('div',undefined,'vg-tabs');bar.setAttribute('role','tablist');const feedback=el('p','Chargement du registre…','vg-note');feedback.setAttribute('role','status');const body=el('div');box.append(bar,feedback,body);container.append(box);
 let active='Suggestions',data=null,rows=[],focus=null,filter='',query='',writing=false,evaluating=false,page=0,historyPage=0,historyAuthor='',historyForum='',historyFilter='',catalogue=null,catalogueLoading=null,pendingDraft=null;
 function setFeedback(t,error=false){feedback.textContent=t;feedback.className=error?'vg-error':'vg-note';}
 function drawTabs(){bar.replaceChildren();tabs.forEach(t=>{let b=button(t,()=>{active=t;focus=null;evaluating=false;render();});b.disabled=writing;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(active===t));bar.append(b);});}
 function link(url,label){let a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 function table(headers,lines){let scroll=el('div',undefined,'vg-scroll'),t=el('table'),h=el('thead'),tr=el('tr');headers.forEach(v=>tr.append(el('th',v)));h.append(tr);t.append(h);let tb=el('tbody');for(const line of lines){let tr=el('tr');for(const v of line){let td=el('td');td.append(v?.nodeType?v:d.createTextNode(String(v??'')));tr.append(td);}tb.append(tr);}t.append(tb);scroll.append(t);return scroll;}
 async function refresh(){if(writing)return;catalogue=null;catalogueLoading=null;setFeedback('Actualisation…');try{rows=await loadRegister();data=reduceEvents(rows);uncertain=false;setFeedback('Registre synchronisé.');render();}catch(e){data=null;setFeedback(e.message,true);render();}}
 async function action(type,payload){if(writing||uncertain)return;writing=true;for(const b of body.querySelectorAll('button,select,input,textarea'))b.disabled=true;setFeedback('Enregistrement…');try{rows=await publish(type,payload,data?.suggestions.find(s=>s.id===payload.target));data=reduceEvents(rows);evaluating=false;if(payload.action==='publicDraft')pendingDraft=null;if(payload.action==='workflow'&&payload.status==='referenced'){active='Forums référencés';focus=payload.target;}else if(active==='Forums référencés'&&payload.action==='workflow'&&payload.status==='done'){active='Suggestions';focus=payload.target;}setFeedback(payload.action==='publicDraft'?'Brouillon enregistré dans le registre. La vitrine publique reste inchangée.':'Intervention enregistrée.');}catch(e){setFeedback(e.message,true);}finally{writing=false;render();}}
 const act=(target,actionName,payload={})=>action('VIT-ACT',{target,action:actionName,...payload});
 const ui=root.FATeamUI;const icons={fileSearch:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7M14 2v6h6M14 2l6 6v3M16 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm3-1 3 3',fileText:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',refresh:'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',external:'M13 5h6v6m0-6-9 9m7-1v6H5V7h6',plus:'M12 5v14M5 12h14',check:'M4 12l5 5L20 6',cancel:'M6 6l12 12M18 6 6 18',new:'M4 4h16l2 10v6H2v-6zM2 14h6l2 3h4l2-3h6',study:'M3 12a9 9 0 1 0 2.5-6.2L3 8M3 3v5h5M12 7v5l3 2',done:'M4 12l5 5L20 6',referenced:'M4 4h16v16H4zM8 12l3 3 5-6',editForum:'M4 20l4-1 12-12-3-3L5 16zM14 7l3 3',waiting:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',accepted:'M4 12l5 5L20 6',rejected:'M6 6l12 12M18 6 6 18',reserved:'M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm6-2 4 4',open:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0',close:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4'};
 function graphic(name){const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg'),path=d.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',icons[name]);svg.append(path);return svg;}
 function decorate(b,label,name,compact=false){if(ui?.paths[name])return ui.decorate(b,label,name,compact);b.replaceChildren(graphic(name));const span=el('span',label,compact?'tr-btn-label':undefined);b.append(span);b.title=label;b.setAttribute('aria-label',label);if(compact)b.classList.add('tr-compact-responsive');return b;}
 function styled(b,label,icon,tone){if(ui?.action)return ui.action(b,label,icon,tone);decorate(b,label,icon);b.classList.add('tr-shared-action','tr-shared-'+tone);return b;}
 function tools(){let wrap=el('div',undefined,'vg-tools'),reload=button('Actualiser',refresh,'tr-btn'),reg=link('/t401522-','Registre');reg.className='tr-btn';wrap.append(decorate(reload,'Actualiser','refresh',true),decorate(reg,'Registre','external',true));return wrap;}
 function studyButton(s){const b=button('Étudier',()=>{if(s.status==='referenced')return;focus=s.id;evaluating=false;render();},'tr-btn');decorate(b,'Étudier','fileSearch');b.disabled=s.status==='referenced';if(b.disabled)b.title='Géré dans l’onglet Forums référencés';return b;}
 function pager(onPage){const footer=el('div',undefined,'vg-pager'),info=el('span'),prev=button('Précédent',()=>onPage(-1),'tr-btn'),next=button('Suivant',()=>onPage(1),'tr-btn');info.setAttribute('aria-live','polite');footer.append(info,prev,next);return {footer,update(items,page){const p=ui?.paginate?ui.paginate(items,page):(()=>{const pages=Math.max(1,Math.ceil(items.length/25)),index=Math.max(0,Math.min(page,pages-1));return {page:index,pages,items:items.slice(index*25,(index+1)*25),label:items.length+' résultat(s) · Page '+(index+1)+' sur '+pages};})();info.textContent=p.label;prev.disabled=p.page===0||writing||uncertain;next.disabled=p.page>=p.pages-1||writing||uncertain;return p;}};}
 function visitButton(url){const a=link(url,'Visiter le forum');a.className='tr-btn';return decorate(a,'Visiter le forum','search');}
 function historyView(){const tools=el('div',undefined,'vg-tools'),author=el('input'),forum=el('input'),kind=el('select'),area=el('div');
 for(const [input,label,value] of [[author,'Rechercher un pseudo',historyAuthor],[forum,'Rechercher un forum',historyForum]]){input.type='search';input.placeholder=label+'…';input.setAttribute('aria-label',label);input.value=value;}
 kind.setAttribute('aria-label','Filtrer par action');for(const [v,label] of [['','Toutes les actions'],...Object.entries(historyActions)]){const o=el('option',label);o.value=v;o.selected=v===historyFilter;kind.append(o);}
 const pg=pager(delta=>{historyPage+=delta;display();});
 function display(){const rows=filteredHistory(data.history,historyAuthor,historyForum,historyFilter),p=pg.update(rows,historyPage);historyPage=p.page;const listing=table(['Date','Auteur','Action','Forum','Trace'],p.items.map(r=>[r.date||'—',r.name,r.label,r.target||r.entry.payload?.title||'',link('/t401522-#'+r.post,'#'+r.post)]));listing.classList.add('vg-list');area.replaceChildren(listing);if(!rows.length)area.append(el('p','Aucune intervention correspondante.','vg-note'));}
 const change=()=>{historyAuthor=author.value;historyForum=forum.value;historyFilter=kind.value;historyPage=0;display();};author.oninput=forum.oninput=kind.onchange=change;tools.append(kind,author,forum);body.append(tools,area,pg.footer);display();}
 function counters(){const grid=el('div',undefined,'vg-stats');Object.entries(statuses).forEach(([v,label],i)=>{const b=button('',()=>{filter=filter===v?'':v;page=0;focus=null;render();},'vg-stat vg-tone-'+i);b.setAttribute('aria-pressed',String(filter===v));const ic=el('span',undefined,'vg-stat-icon'),copy=el('span',undefined,'vg-stat-copy');ic.append(graphic(v));copy.append(el('span',String(data.suggestions.filter(s=>s.status===v).length),'vg-stat-number'),el('span',label,'vg-stat-label'));b.append(ic,copy);grid.append(b);});return grid;}

 function addForm(){let panel=el('form',undefined,'vg-panel'),title=el('input'),url=el('input'),reason=el('textarea');title.required=url.required=reason.required=true;title.maxLength=120;url.maxLength=300;url.type='url';reason.maxLength=1500;for(let [label,field] of [['Nom du forum *',title],['Adresse du forum *',url],['Motivation *',reason]]){let l=el('label',label);l.append(field);panel.append(l);}let submit=styled(button('Enregistrer',()=>{},'tr-btn'),'Enregistrer','check','save');submit.type='submit';submit.disabled=uncertain||writing;let cancel=styled(button('Annuler',()=>{focus=null;render();},'tr-btn'),'Annuler','cancel','cancel');let actions=el('div',undefined,'tr-actions');actions.append(submit,cancel);panel.append(actions);panel.onsubmit=e=>{e.preventDefault();const p={title:text(title.value,120),url:webURL(url.value),relation:'Équipe Forumactif',reason:text(reason.value,1500),source:'internal'};if(!p.title||!p.url||!p.reason){setFeedback('Complétez les trois champs avec une adresse HTTP ou HTTPS valide.',true);return;}if(data.suggestions.some(s=>s.url===p.url)){setFeedback('Ce forum possède déjà une suggestion.',true);return;}focus=null;action('VIT-SUG',p);};return panel;}
 function result(s,v,withLabel=false){const n=[...s.votes.values()].filter(x=>x.opinion===v).length,r=el('div',undefined,'vg-result');r.dataset.vote=v;if(withLabel)r.append(el('span',({yes:'Favorables',reserved:'Réservés',no:'Défavorables'})[v]));r.append(el('strong',String(n)),el('small',(s.votes.size?Math.round(n/s.votes.size*100):0)+' %'));return r;}
 function publicEditor(s){const section=el('section',undefined,'vg-panel'),status=el('p','Lecture de la fiche publique…','vg-note');section.append(el('h3','Fiche publique'),status);
  async function populate(){let current=null,error='';try{if(!catalogue){if(!catalogueLoading)catalogueLoading=loadCatalogue();catalogue=await catalogueLoading;}current=catalogue.find(x=>publicKey(x.url)===publicKey(s.url))||null;}catch(e){error=e.message;catalogueLoading=null;}if(!section.isConnected)return;
   status.textContent=error?'Publication non vérifiée : '+error:current?(s.publicDraft?'Publiée · Brouillon enregistré (non publié)':'Publiée'):(s.publicDraft?'Brouillon · Non publié':'À préparer · Non publié');
   const initial=(pendingDraft?.id===s.id?pendingDraft.value:null)||s.publicDraft||current||{title:s.title,url:s.url,category:'',description:'',date:'',favorite:false};if(error&&!s.publicDraft){section.append(el('p','Actualisez avant de préparer une fiche afin de ne pas perdre ses données publiques.','vg-error'));return;}
   const form=el('form'),fields=el('div',undefined,'vg-public-grid'),controls={},preview=el('div'),actions=el('div',undefined,'vg-tools');
   function field(key,label,type='text',wide=false,required=false,max=600){const l=el('label',label,wide?'vg-wide':undefined);let input;if(type==='select'){input=el('select');const o=el('option','Choisir une catégorie');o.value='';input.append(o);for(const [v,t] of Object.entries(publicCategories)){const o=el('option',t);o.value=v;input.append(o);}}else if(type==='textarea'){input=el('textarea');input.rows=5;input.maxLength=max;}else{input=el('input');input.type=type;if(type!=='date'&&type!=='checkbox')input.maxLength=max;}input.required=required;input.setAttribute('aria-label',label);if(type==='checkbox'){input.checked=!!initial[key];l.classList.add('vg-check');l.prepend(input);}else{input.value=initial[key]||'';l.append(input);}controls[key]=input;fields.append(l);}
   field('title','Nom du forum','text',false,true,120);field('category','Catégorie','select',false,true);field('url','Adresse publique du forum','url',true,true);field('nativeUrl','Adresse native Forumactif','url');field('domainUrl','Nom de domaine personnalisé','url');field('description','Description publique','textarea',true,true,4000);field('image','Adresse HTTPS de la capture','url',true);field('date','Date de référencement','date',false,true);field('profile','Profil du fondateur sur le FdF','url');field('interview','Interview sur le FdF','url');field('favorite','Coup de cœur','checkbox');field('recommendedBy','Recommandé par','text',false,false,100);
   const get=()=>Object.fromEntries(Object.entries(controls).map(([k,x])=>[k,x.type==='checkbox'?x.checked:x.value.trim()]));
   function previewDraft(){const p=checkedDraft(get());if(!p){preview.replaceChildren(el('p','Complétez les champs obligatoires et vérifiez les adresses.','vg-error'));return;}const card=el('div',undefined,'vg-public-preview');if(p.image){const img=el('img');img.src=p.image;img.alt='Capture de '+p.title;img.referrerPolicy='no-referrer';card.append(img);}card.append(el('h3',p.title),el('p',p.description),el('p',publicCategories[p.category]+' · '+p.date,'vg-note'));if(p.favorite)card.append(el('p','Coup de cœur'+(p.recommendedBy?' · Recommandé par '+p.recommendedBy:'')));card.append(visitButton(p.url));if(p.profile)card.append(link(p.profile,'Profil du fondateur'));if(p.interview)card.append(link(p.interview,'Lire l’interview'));preview.replaceChildren(card);}
   const save=styled(button('Enregistrer le brouillon',()=>{},'tr-btn'),'Enregistrer le brouillon','check','save');save.type='submit';save.disabled=writing||uncertain;actions.append(decorate(button('Prévisualiser',previewDraft,'tr-btn'),'Prévisualiser','fileSearch'),save);form.onsubmit=e=>{e.preventDefault();const p=checkedDraft(get());if(!p){setFeedback('Vérifiez les champs de la fiche (description, catégorie, date et URLs).',true);return;}pendingDraft={id:s.id,value:p};act(s.id,'publicDraft',{draft:p});};form.append(fields,actions,preview);section.append(form,el('p','Le brouillon est enregistré dans ce dossier uniquement. La mise en ligne, la suspension et les contrôles automatiques seront disponibles lors du prochain chantier.','vg-note'));
  }queueMicrotask(populate);return section;}
 function detail(s){let p=el('section',undefined,'vg-panel'),visit=link(s.url,'Visiter le forum');visit.className='tr-btn';decorate(visit,'Visiter le forum','search');const head=el('div',undefined,'vg-tools');head.append(visit);p.append(button(active==='Forums référencés'?'← Tous les forums référencés':'← Toutes les suggestions',()=>{focus=null;evaluating=false;render();}),el('h2',s.title),head,el('p',s.author.name+' · '+s.source+' · '+cleanDate(s.author.date,s.author.name),'vg-note'),el('p',s.reason),el('p','État : '+statuses[s.status]+' · Vote '+(s.open?'ouvert':'fermé')+' · Résultat : '+outcomeLabel(s)));
 const rename=button('Renommer le forum',()=>{const form=el('form',undefined,'vg-tools'),input=el('input');input.value=s.title;input.required=true;input.maxLength=120;input.setAttribute('aria-label','Nom du forum');const save=styled(button('Enregistrer',()=>{},'tr-btn'),'Enregistrer','check','save');save.type='submit';form.append(input,save,styled(button('Annuler',()=>{form.replaceWith(rename);},'tr-btn'),'Annuler','cancel','cancel'));form.onsubmit=e=>{e.preventDefault();const title=text(input.value,120);if(title&&title!==s.title)act(s.id,'rename',{title});};rename.replaceWith(form);input.focus();},'tr-btn');styled(rename,'Renommer le forum','editForum','edit');rename.disabled=writing||uncertain;head.append(rename);
 let controls=el('div',undefined,'vg-tools'),state=el('select');state.setAttribute('aria-label','État de traitement');
 const canDecide=decisionOwner(root._userdata?.user_id);
 const allowed=s.status==='new'?['new','study']:s.status==='study'?['study']:s.status==='referenced'?['referenced',...(canDecide?['done']:[])]:['done','study',...(canDecide&&s.outcome==='accepted'?['referenced']:[])];
 for(const v of allowed){const o=el('option',statuses[v]);o.value=v;o.selected=v===s.status;state.append(o);}
 state.disabled=writing||uncertain;state.onchange=()=>{const next=state.value;state.value=s.status;if(next!==s.status)act(s.id,'workflow',{status:next});};controls.append(state);
 if(canDecide&&s.status==='study'&&s.open){const choice=el('select');choice.setAttribute('aria-label','Résultat collégial');const placeholder=el('option','Choisir le résultat du vote');placeholder.value='';choice.append(placeholder);for(const [v,label] of Object.entries(outcomes)){const o=el('option',label);o.value=v;choice.append(o);}const close=decorate(button('Clôturer le vote',()=>act(s.id,'workflow',{status:'done',outcome:choice.value}),'tr-btn'),'Clôturer le vote','close');close.disabled=true;choice.onchange=()=>{close.disabled=!choice.value||writing||uncertain;};controls.append(choice,close);}
 if(canDecide&&s.status==='done'&&!s.outcome){const choice=el('select');choice.setAttribute('aria-label','Résultat collégial');const placeholder=el('option','Choisir le résultat du vote');placeholder.value='';choice.append(placeholder);for(const [v,label] of Object.entries(outcomes)){const o=el('option',label);o.value=v;choice.append(o);}choice.disabled=writing||uncertain;choice.onchange=()=>{if(choice.value)act(s.id,'outcome',{outcome:choice.value});};controls.append(choice);}
 p.append(controls);
 if(s.status==='referenced'&&active==='Forums référencés')p.append(publicEditor(s));
 p.append(el('h3','Avis de l’équipe'));const tally=el('div',undefined,'vg-result-grid');for(const v of Object.keys(opinions))tally.append(result(s,v,true));p.append(tally);
 const lines=s.voteHistory.map(v=>{const opinion=el('span',opinions[v.opinion]);opinion.dataset.vote=v.opinion;const old=s.votes.get(v.author.author)?.id!==v.id;return [v.author.name+(old?' (ancien avis)':''),opinion,v.comment||'—',v.author.date];});
 const grid=table(['Membre','Avis','Commentaire','Date'],lines);grid.classList.add('vg-voting');const tbody=grid.querySelector('tbody');
 if(s.open){const row=el('tr');if(!evaluating){const td=el('td',undefined,'vg-evaluate');td.colSpan=4;td.append(decorate(button('Évaluer ce forum',()=>{evaluating=true;render();},'tr-btn primary'),'Évaluer ce forum','check'));row.append(td);}else{let select=el('select'),comment=el('textarea');select.setAttribute('aria-label','Avis');comment.setAttribute('aria-label','Commentaire');comment.placeholder='Commentaire facultatif';comment.maxLength=1000;for(const [v,label] of Object.entries(opinions)){const o=el('option',label);o.value=v;select.append(o);}for(const item of [text(root._userdata?.username,100)||'Bipo',select,comment,'À la validation']){const td=el('td');td.append(item);row.append(td);}const actions=el('tr'),td=el('td',undefined,'vg-evaluate');td.colSpan=4;const wrap=el('div',undefined,'tr-actions');wrap.style.justifyContent='center';wrap.append(styled(button('Enregistrer',()=>act(s.id,'vote',{opinion:select.value,comment:comment.value}),'tr-btn'),'Enregistrer','check','save'),styled(button('Annuler',()=>{evaluating=false;render();},'tr-btn'),'Annuler','cancel','cancel'));td.append(wrap);actions.append(td);tbody.append(row,actions);}if(!evaluating)tbody.append(row);}
 p.append(grid);
 if(s.historical.length){const fold=el('details',undefined,'vg-history-fold'),summary=el('summary','Évaluations historiques – Excel');const nums=s.historical.map(v=>v.score).filter(v=>typeof v==='number'&&Number.isFinite(v));if(nums.length)summary.append(el('small','Moyenne historique : '+(nums.reduce((a,b)=>a+b,0)/nums.length).toLocaleString('fr-FR',{maximumFractionDigits:2})));fold.append(summary,table(['Membre','Note historique'],s.historical.map(v=>[v.name,String(v.score)])));p.append(fold);}p.append(el('h3','Signalements associés'));if(s.reports.length)p.append(table(['Motif','Commentaire','Auteur'],s.reports.map(r=>[r.motif,r.comment,r.author.name])));else p.append(el('p','Aucun signalement associé.','vg-note'));return p;}
 function render(){drawTabs();body.replaceChildren(tools());if(!data)return;
  if(active==='Suggestions'){body.append(counters());
   if(focus==='add'){body.append(addForm());return;}if(focus){let s=data.suggestions.find(s=>s.id===focus);if(s&&s.status!=='referenced'){body.append(detail(s));return;}focus=null;}
   const opts=el('div',undefined,'vg-tools'),search=el('input'),select=el('select');search.type='search';search.placeholder='Rechercher un forum…';search.setAttribute('aria-label','Rechercher un forum');search.value=query;
   for(const [v,l] of [['','Tous les états'],...Object.entries(statuses)]){const o=el('option',l);o.value=v;o.selected=v===filter;select.append(o);}
   select.setAttribute('aria-label','Filtrer par état');
   opts.append(search,select,decorate(button('Suggérer un forum',()=>{focus='add';render();},'tr-btn primary'),'Suggérer un forum','plus'));body.append(opts);
   const area=el('div'),pg=pager(delta=>{page+=delta;display();});body.append(area,pg.footer);
   function display(){
    const term=query.trim().toLocaleLowerCase('fr');const list=data.suggestions.filter(s=>(!filter||s.status===filter)&&(!term||(s.title+' '+s.url+' '+s.author.name).toLocaleLowerCase('fr').includes(term)));
    const pagination=pg.update(list,page);page=pagination.page;
    const listing=table(['Forum','Proposé par','Provenance','État de traitement','Résultat du vote','Favorables','Réservés','Défavorables',''],pagination.items.map(s=>[s.title,s.author.name,s.source,statuses[s.status],outcomeLabel(s),...Object.keys(opinions).map(v=>result(s,v)),studyButton(s)]));listing.classList.add('vg-list');area.replaceChildren(listing);if(!list.length)area.append(el('p','Aucune suggestion à afficher.','vg-note'));
    for(const [i,v] of Object.keys(statuses).entries())body.querySelectorAll('.vg-stat')[i]?.setAttribute('aria-pressed',String(filter===v));
    if(writing||uncertain)for(const b of area.querySelectorAll('button'))b.disabled=true;
   }
   search.oninput=()=>{query=search.value;page=0;display();};select.onchange=()=>{filter=select.value;page=0;display();};display();
  }else if(active==='Forums référencés'){
   if(focus){const s=data.suggestions.find(s=>s.id===focus&&s.status==='referenced');if(s){body.append(detail(s));return;}}
   const list=data.suggestions.filter(s=>s.status==='referenced');const listing=table(['Forum','Adresse','Résultat du vote','Signalements',''],list.map(s=>[s.title,visitButton(s.url),outcomeLabel(s),s.reports.length,decorate(button('Consulter la fiche',()=>{focus=s.id;evaluating=false;render();},'tr-btn'),'Consulter la fiche','fileText')]));listing.classList.add('vg-list');body.append(listing);if(!list.length)body.append(el('p','Aucun forum référencé.','vg-note'));
  }else if(active==='Signalements'){body.append(table(['Forum','Motif','Commentaire','Auteur'],data.reports.map(s=>{const match=data.suggestions.find(x=>x.reports.some(r=>r.id===s.id));return [match?button(s.title,()=>{active=match.status==='referenced'?'Forums référencés':'Suggestions';focus=match.id;render();}):s.title,s.motif,s.comment,s.author.name];})));if(!data.reports.length)body.append(el('p','Aucun signalement au format V2027.','vg-note'));}
  else if(active==='Historique'){historyView();}
  else body.append(el('p','Module prévu dans une prochaine étape. Aucune modification du catalogue depuis ce pilote.','vg-note'));
  if(writing||uncertain)for(const b of body.querySelectorAll('button'))if(b.textContent!=='Actualiser'&&!b.textContent.startsWith('←'))b.disabled=true;
 }
 render();refresh();
}
root.FATeamVitrine=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);




