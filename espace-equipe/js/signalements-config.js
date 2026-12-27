/* FdF V2027 — configuration des signalements, premier message uniquement. */
(function(root){
'use strict';
const topic=390845,post=3279077,origin='https://forum.forumactif.com',marker='FDFSIGCONFIG1:',reserved=new Set([110]);
const legacyArchives=[18,33,76,101,102,103,104];
const labels={obsolete:'Sujet obsolète',useless:'Sujet sans utilité',duplicate:'Sujet en doublon',title:'Titre inexplicite',wrong_section:'Mauvaise section d’archive',other:'Autre motif'};
const defaultReasons=id=>[8,14].includes(id)?[{id:'obsolete_tip',label:(id===14?'Tutoriel':'Astuce')+' obsolète'},{id:'update',label:(id===14?'Tutoriel':'Astuce')+' à mettre à jour'},{id:'duplicate',label:(id===14?'Tutoriel':'Astuce')+' en doublon'},{id:'other',label:'Autre motif'}]:Object.entries(labels).map(([id,label])=>({id,label}));
const validId=id=>Number.isSafeInteger(id)&&id>0&&id<1000000;
const validReasonId=id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(id);
const cleanLabel=s=>{if(typeof s!=='string'||!s.trim()||s.trim().length>100||/FDFSIG(?:STATE|CONFIG)?[12]:/i.test(s)||/[\u0000-\u001f\[\]<>]/.test(s))throw Error('Motif invalide (1 à 100 caractères, sans balisage).');return s.trim();};
function clean(input){
 if(!input||input.v!==1||!input.forums||typeof input.forums!=='object'||Array.isArray(input.forums)||Object.keys(input.forums).length>300)throw Error('Configuration invalide.');
 const forums={};for(const key of Object.keys(input.forums).sort((a,b)=>Number(a)-Number(b))){const f=input.forums[key],id=Number(key);if(!validId(id)||String(id)!==key||reserved.has(id)||!f||typeof f.enabled!=='boolean'||!Array.isArray(f.reasons)||f.reasons.length>30)throw Error('Forum invalide.');
 const ids=new Set(),names=new Set();const reasons=f.reasons.map(r=>{const label=cleanLabel(r?.label);if(!validReasonId(r?.id)||ids.has(r.id)||names.has(label.toLocaleLowerCase('fr-FR')))throw Error('Motif en double ou invalide.');ids.add(r.id);names.add(label.toLocaleLowerCase('fr-FR'));return {id:r.id,label};});if(f.enabled&&!reasons.length)throw Error('Un forum activé doit avoir au moins un motif.');forums[key]={enabled:f.enabled,reasons};}
 const journal=Array.isArray(input.journal)?input.journal.slice(-12).map(e=>{if(!validId(e?.uid)||typeof e.date!=='string'||e.date.length>40||typeof e.name!=='string'||e.name.length>100||!Array.isArray(e.forums)||e.forums.some(id=>!validId(id)))throw Error('Journal invalide.');return {uid:e.uid,name:e.name,date:e.date,forums:e.forums.slice(0,300)};}):[];
 return {v:1,forums,journal};
}
const encode=o=>Array.from(new TextEncoder().encode(JSON.stringify(clean(o))),b=>b.toString(16).padStart(2,'0')).join('');
const decode=s=>{if(!/^[a-f0-9]+$/.test(s)||s.length%2||s.length>42000)throw Error('Configuration illisible.');return clean(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s.match(/../g),v=>parseInt(v,16)))));};
const empty=()=>({v:1,forums:{},journal:[]});
function parse(text){const hits=[...String(text).matchAll(/FDFSIGCONFIG1:([a-f0-9]+)/g)];if(hits.length!==1&&String(text).includes(marker))throw Error('Configuration ambiguë.');return hits.length?{token:hits[0][1],config:decode(hits[0][1])}:{token:null,config:empty()};}
function resolve(cfg,id,defaults){return cfg.forums[id]||{enabled:defaults.has(id),reasons:defaults.has(id)?defaultReasons(id):[]};}
function forumTree(options){
 const forums=[],seen=new Set();let category='Autres forums',categoryId='other',categoryDepth=-1,parents=[];
 for(const o of options){const value=String(o.value||''),raw=String(o.textContent||'').replace(/\u00a0/g,' '),m=raw.match(/^([|\s]*)--\s*(\S.*?)\s*$/),name=(m?m[2]:raw.trim()).trim();const depth=m?Math.floor(m[1].length/4):0;
 if(/^c\d+$/.test(value)||(!/^f\d+$/.test(value)&&m&&name)){category=name;categoryId=/^c\d+$/.test(value)?value:'category-'+category;categoryDepth=depth;parents=[];continue;}
 const id=Number(value.match(/^f(\d+)$/)?.[1]);if(!validId(id)||seen.has(id))continue;seen.add(id);
 const level=Math.max(0,depth-categoryDepth-1);while(parents.length&&parents.at(-1).depth>=level)parents.pop();const parentId=parents.at(-1)?.id||null;
 forums.push({id,name, hierarchy:raw.trim(),category,categoryId,depth:level,parentId,reserved:reserved.has(id)});parents.push({id,depth:level});
 }
 return forums;
}
const api={clean,encode,decode,parse,resolve,defaultReasons,empty,forumTree,topic,post};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
const member=()=>location.origin===origin&&root.top===root&&[1,2].includes(Number(root._userdata?.user_level))&&validId(Number(root._userdata?.user_id))?Number(root._userdata.user_id):0;
if(!member()||root.FDFSignalementsConfig)return;
async function request(path,body){if(!member())throw Error('Accès équipe requis.');const res=await fetch(path,{method:body?'POST':'GET',body,credentials:'same-origin',cache:'no-store'});if(!res.ok||new URL(res.url).origin!==origin)throw Error('Registre inaccessible.');return {url:new URL(res.url),doc:new DOMParser().parseFromString(await res.text(),'text/html')};}
async function read(){const {url,doc}=await request('/t'+topic+'-');if(!new RegExp('^/t'+topic+'(?:-|$)').test(url.pathname)||!doc.querySelector('p a[href^="/f110-"]'))throw Error('Registre non reconnu.');const body=doc.querySelector('#p'+post+' .content');if(!body||!body.textContent.includes('Registre des signalements'))throw Error('Premier message non reconnu.');const state=parse(body.textContent);const defaults=new Set([8,14]);if(!root.FATeamArchives?.read)throw Error('Configuration des archives indisponible.');const archives=await root.FATeamArchives.read();for(const m of archives.mappings)if(legacyArchives.includes(m.archive))defaults.add(m.archive);
 const forums=forumTree(doc.querySelectorAll('select[name=selected_id] option'));
 if(!forums.length)throw Error('Arborescence native indisponible.');return {...state,defaults,archives:new Set(archives.mappings.map(m=>m.archive)),forums};}
async function write(previous,next){const uid=member();if(!uid)throw Error('Accès équipe requis.');if(!navigator.locks)throw Error('Verrouillage indisponible.');return navigator.locks.request('fdf-signals-config-'+post,{ifAvailable:true},async lock=>{if(!lock)throw Error('Une modification est déjà en cours.');const current=await read();if(current.token!==previous.token)throw Error('La configuration a changé : actualisez.');const desired=clean(next);const changes=[...new Set([...Object.keys(current.config.forums),...Object.keys(desired.forums)])].filter(k=>JSON.stringify(current.config.forums[k])!==JSON.stringify(desired.forums[k])).map(Number);if(!changes.length)return current;if(changes.some(id=>!current.forums.some(f=>f.id===id&&!f.reserved)))throw Error('Forum non confirmé.');desired.journal=[...current.config.journal,{uid,name:String(root._userdata?.username||'Membre '+uid).slice(0,100),date:new Date().toISOString(),forums:changes}].slice(-12);const token=encode(desired);if(token.length>42000)throw Error('Configuration trop volumineuse.');
 const {doc}=await request('/post?p='+post+'&mode=editpost');const form=[...doc.forms].find(f=>f.method.toLowerCase()==='post'&&f.querySelector('[name=p]')?.value===String(post)&&f.querySelector('[name=mode]')?.value==='editpost'&&f.querySelector('textarea[name=message]'));if(!form)throw Error('Permission native d’édition non confirmée.');const action=new URL(form.getAttribute('action'),origin);if(action.origin!==origin||action.pathname!=='/post')throw Error('Destination inattendue.');const original=form.querySelector('textarea[name=message]').value;if(parse(original).token!==previous.token)throw Error('Le message a changé. Actualisez.');let message;if(previous.token){const before='[code]'+marker+previous.token+'[/code]';if(!original.includes(before))throw Error('Bloc technique modifié manuellement.');message=original.replace(before,'[code]'+marker+token+'[/code]');}else{message=original+'\n\n[code]'+marker+token+'[/code]';}if(message.length>55000||member()!==uid)throw Error('Message trop long ou session modifiée.');const fields=new URLSearchParams(new FormData(form));for(const key of ['delete','preview','draft','add_file','filecomment','modif_topic_title','post','edit_reason','disable_bbcode'])fields.delete(key);fields.set('message',message);fields.set('post',form.querySelector('[name=post]')?.value||'Envoyer');fields.set('edit_reason','Configuration des signalements V2027');await request('/post',fields);const verify=await read();if(verify.token!==token)throw Error('Enregistrement non confirmé. Actualisez avant de réessayer.');return verify;});}
root.FDFSignalementsConfig=Object.freeze({...api,read,write});
})(typeof window==='undefined'?globalThis:window);
