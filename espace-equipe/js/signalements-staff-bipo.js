/* FdF V2027 — gestion STAFF uniquement dans l'Espace équipe FdF. */
(function(root){
  'use strict';
  const config=Object.freeze({host:'forum.forumactif.com',registry:390845,forum:110,legacyDecisionAuthors:[112158]});
  const reasons=Object.freeze({
    title:'Titre inexplicite',obsolete:'Sujet obsolète',useless:'Sujet sans utilité',
    duplicate:'Sujet doublon',wrong_section:'Mauvaise section d’archive',obsolete_tip:'Astuce obsolète',update:'Mise à jour nécessaire',
    rule:'Non-respect du règlement',other:'Autre motif'
  });
  function reasonLabel(r){
    if(typeof r.reasonText==='string'&&r.reasonText.trim())return r.reasonText;
    const noun=r.forum===14?'Tutoriel':r.forum===8?'Astuce':r.type==='archive'?'Sujet':null;
    if(!noun)return reasons[r.reason];
    if(r.reason==='obsolete'||r.reason==='obsolete_tip')return noun+' obsolète';
    if(r.reason==='update')return noun+' à mettre à jour';
    if(r.reason==='duplicate')return noun+' en doublon';
    return reasons[r.reason];
  }
  const topicId=(url,origin='https://'+config.host)=>{
    try {const u=new URL(url,origin);if(u.origin!==origin)return 0;
      return Number(u.pathname.match(/^\/t(\d+)(?:p\d+)?(?:-|$)/)?.[1] ||
        (/^\/viewtopic(?:\.php)?$/.test(u.pathname)?u.searchParams.get('t'):0))||0;
    } catch {return 0;}
  };
  const tidy=(s,n)=>String(s||'').trim().slice(0,n);
  const encode=o=>Array.from(new TextEncoder().encode(JSON.stringify(o)),b=>b.toString(16).padStart(2,'0')).join('');
  const decode=s=>{if(!/^[a-f0-9]+$/i.test(s)||s.length%2||s.length>24000)throw Error('Données invalides');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s.match(/../g),v=>parseInt(v,16))));};
  function valid(r){
    return r && r.v===1 && /^[a-f0-9-]{36}$/.test(r.id) &&
      Number.isSafeInteger(r.topic)&&r.topic>0&&r.topic!==config.registry&&
      ['support','tutorial','archive','other'].includes(r.type)&&(Object.hasOwn(reasons,r.reason)||typeof r.reason==='string'&&/^custom_[a-f0-9]{32}$/.test(r.reason)&&typeof r.reasonText==='string')&&(r.reasonText===undefined||typeof r.reasonText==='string'&&r.reasonText.length>0&&r.reasonText.length<=100&&!/[\u0000-\u001f\[\]<>]/.test(r.reasonText))&&
      typeof r.title==='string'&&r.title.length<=150&&typeof r.comment==='string'&&r.comment.length<=1500;
  }
  const states=['En attente','En cours','Traité','Rejeté'];
  const safeText=v=>String(v||'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/@/g,'＠').replace(/FDFSIG(?:STATE)?[12]:/g,'Référence technique :');
  const validHistory=h=>Array.isArray(h)&&h.length<=150&&h.every(d=>d&&states.includes(d.state)&&typeof d.note==='string'&&d.note.length<=1000&&Number.isSafeInteger(d.uid)&&d.uid>0&&typeof d.name==='string'&&d.name.length<=100&&typeof d.date==='string'&&d.date.length<=150&&typeof d.token==='string'&&/^[a-f0-9-]{36}$/.test(d.token));
  function payload(r,history=[]){
    if(!valid(r)||!validHistory(history))throw Error('Signalement invalide.');
    return {v:2,id:r.id,topic:r.topic,type:r.type,reason:r.reason,...(r.reasonText?{reasonText:r.reasonText}:{}),title:r.title,comment:r.comment,...(Number.isSafeInteger(r.forum)&&r.forum>0?{forum:r.forum}:{}),history};
  }
  function message(r,history=[],identity={}){
    const p=payload(r,history),status=history.at(-1)?.state||'En attente';
    const lines=['[b]Signalement FdF V2027[/b]','[b]Sujet :[/b] [url=https://forum.forumactif.com/t'+r.topic+'-]'+safeText(r.title||'Consulter le sujet')+'[/url]','[b]Signalé par :[/b] '+safeText(identity.name||'Membre')+' — '+safeText(identity.date||new Date().toLocaleString('fr-FR',{timeZone:'Europe/Paris'})),'[b]Motif :[/b] '+reasonLabel(r),'[b]Commentaire :[/b] '+safeText(r.comment),'[b]Statut :[/b] '+status];
    if(history.length){lines.push('[b]Historique :[/b]');for(const h of history)lines.push('• '+safeText(h.date)+' — '+safeText(h.name)+' — '+h.state+' : '+safeText(h.note));}
    lines.push('[size=1][color=transparent]FDFSIG2:'+encode(p)+'[/color][/size]');
    const body=lines.join('\n');if(body.length>55000||encode(p).length>24000)throw Error('Historique trop long : intervention manuelle nécessaire.');return body;
  }
  const api={config,reasons,reasonLabel,topicId,encode,decode,valid,message,payload,validHistory};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.origin!=='https://'+config.host||!/^\/h16(?:-|$)/.test(location.pathname)||root.FDFSignalements||root.top!==root||!(Number.isSafeInteger(Number(root._userdata?.user_id))&&Number(root._userdata?.user_id)>0&&[1,2].includes(Number(root._userdata?.user_level))))return;
  const member=()=>{const id=Number(root._userdata?.user_id);return Number.isSafeInteger(id)&&id>0&&[1,2].includes(Number(root._userdata?.user_level))?id:0;};
  const doc=html=>new DOMParser().parseFromString(html,'text/html');
  async function getForm(){
    if(!member())throw Error('Session non autorisée.');
    const response=await fetch('/post?t='+config.registry+'&mode=reply',{credentials:'same-origin',cache:'no-store',redirect:'follow'});
    if(!response.ok||new URL(response.url).origin!==location.origin)throw Error('Formulaire inaccessible.');
    const form=doc(await response.text()).querySelector('form#post,form[name="post"]');
    if(!form)throw Error('Forumactif ne permet pas de répondre au registre.');
    const action=new URL(form.getAttribute('action')||'/post',location.origin);
    if(action.origin!==location.origin||!/^\/post(?:\.php)?$/.test(action.pathname))throw Error('Destination inattendue.');
    const fields=new URLSearchParams(new FormData(form));
    const targets=[...fields.getAll('t'),...action.searchParams.getAll('t')];
    if(!targets.length||targets.some(t=>Number(t)!==config.registry)||fields.has('p')&&Number(fields.get('p'))>0)throw Error('Registre non confirmé.');
    for(const k of ['f','p','t','mode']){action.searchParams.delete(k);fields.delete(k);}
    action.searchParams.set('t',config.registry);action.searchParams.set('mode','reply');
    fields.set('t',config.registry);fields.set('mode','reply');
    for(const k of ['preview','draft','poll_title','poll_option_text','notify','attach_sig','post_icon'])fields.delete(k);
    fields.delete('disable_bbcode');fields.set('notify','0');fields.set('attach_sig','0');fields.set('disable_html','1');fields.set('disable_smilies','1');
    return {action,fields};
  }
  async function submit(prepared,body){
    if(!member())throw Error('Session non autorisée.');
    const {action,fields}=prepared;
    fields.set('subject','');fields.set('message',body);fields.set('post','Envoyer');
    const res=await fetch(action,{method:'POST',credentials:'same-origin',body:fields,redirect:'follow'});
    if(!res.ok||new URL(res.url).origin!==location.origin)throw Error('Confirmation indisponible.');
    const page=doc(await res.text());
    const success=/message (?:a été )?enregistré avec succès/i.test(page.body?.textContent||'');
    const link=[...page.querySelectorAll('a[href]')].find(a=>/voir (?:votre|le) message/i.test(a.textContent)&&topicId(a.getAttribute('href'),location.origin)===config.registry&&/^#(?:p)?\d+$/.test(new URL(a.getAttribute('href'),location.origin).hash));
    if(!success||!link)throw Error('Envoi non confirmé : aucun renvoi automatique.');
    return {post:Number(new URL(link.getAttribute('href'),location.origin).hash.replace(/\D/g,''))};
  }
  async function prepareEdit(post,expectedMarker){
    if(!member()||!Number.isSafeInteger(post)||post===3279077)throw Error('Édition non autorisée.');
    const res=await fetch('/post?p='+post+'&mode=editpost',{credentials:'same-origin',cache:'no-store'});
    if(!res.ok||new URL(res.url).origin!==location.origin)throw Error('Formulaire d’édition indisponible.');
    const page=doc(await res.text()),f=[...page.forms].find(f=>f.querySelector('textarea[name=message]')&&f.querySelector('[name=p]')?.value===String(post)&&f.querySelector('[name=mode]')?.value==='editpost');
    if(!f)throw Error('Permission native d’édition non confirmée.');
    const action=new URL(f.getAttribute('action'),location.origin);
    if(action.origin!==location.origin||action.pathname!=='/post')throw Error('Destination inattendue.');
    const raw=f.querySelector('textarea[name=message]').value;
    const markers=[...raw.matchAll(/FDFSIG[12]:[a-f0-9]+/g)].map(m=>m[0]);
    if(markers.length!==1||markers[0]!==expectedMarker)throw Error('Le message a changé. Actualiser avant de traiter.');
    const fields=new URLSearchParams(new FormData(f));
    for(const k of ['delete','preview','draft','add_file','filecomment','disable_bbcode','modif_topic_title','notify','post_icon','attach_sig'])fields.delete(k);
    fields.set('p',String(post));fields.set('mode','editpost');fields.set('edit_reason','Suivi du signalement V2027');fields.set('disable_html','1');fields.set('disable_smilies','1');
    return {action,fields};
  }
  async function edit(prepared,body){
    if(!member())throw Error('Session non autorisée.');
    prepared.fields.set('message',body);prepared.fields.set('post','Envoyer');
    const res=await fetch(prepared.action,{method:'POST',credentials:'same-origin',body:prepared.fields,redirect:'follow'});
    if(!res.ok||new URL(res.url).origin!==location.origin)throw Error('Enregistrement non confirmé.');
  }
  async function locked(key,fn){
    if(!navigator.locks)throw Error('Verrouillage indisponible sur ce navigateur.');
    return navigator.locks.request(key,{ifAvailable:true},lock=>{if(!lock)throw Error('Un envoi est déjà en cours.');return fn();});
  }
  Object.assign(api,{member,doc,getForm,submit,prepareEdit,edit,locked});
  root.FDFSignalements=Object.freeze(api);
})(typeof window==='undefined'?globalThis:window);

/* FdF V2027 — tableau de bord FdF — équipe. */
(function(){
  'use strict';
  function mount(panel){
    const a=window.FDFSignalements;
    if(!a||location.hostname!==a.config.host||!a.member()||!panel||panel.dataset.initialized)return;
    panel.dataset.initialized='1';
    const icons={refresh:'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',external:'M13 5h6v6m0-6-9 9m7-1v6H5V7h6',plus:'M12 5v14M5 12h14',flag:'M5 21V3m0 1h14l-3 5 3 5H5',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',progress:'M3 12a9 9 0 1 0 2.5-6.2L3 8M3 3v5h5M12 7v5l3 2',check:'M4 12l5 5L20 6',reject:'M6 6l12 12M18 6 6 18',chevron:'m9 18 6-6-6-6',search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm6-2 4 4',folder:'M3 7h7l2 2h9v10H3z',folders:'M3 7h7l2 2h9v11H3z M6 4h7l2 2h6',list:'M9 5h12M9 12h12M9 19h12M3 5l1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2',up:'M12 19V5M5 12l7-7 7 7',down:'M12 5v14M5 12l7 7 7-7',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',power:'M12 3v9M7 5a8 8 0 1 0 10 0',copy:'M8 8h13v13H8z M3 16V3h13v2',branch:'M4 3v10h15m-4-4 4 4-4 4',lock:'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4'};
    const icon=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
    panel.classList.add('sig-workspace');
    panel.innerHTML=`
    <style>
    .sig-workspace{min-width:0;color:var(--ink)}
    .sig-workspace .tr-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;line-height:1.35}
    .sig-workspace .tr-btn svg{width:17px;height:17px}
    .sig-head .tr-actions{margin-top:3px}
    .sig-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:0 0 22px}
    .sig-stat{display:flex;align-items:center;gap:13px;border:1px solid var(--line);border-radius:13px;padding:17px;background:var(--panel);color:var(--ink);text-align:left;cursor:pointer;min-width:0;transition:border-color .15s,background .15s}
    .sig-stat:hover,.sig-stat[aria-pressed=true]{border-color:var(--blue);background:var(--active)}
    .sig-stat-icon{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:10px;color:var(--sig-accent);background:color-mix(in srgb,var(--sig-accent) 15%,transparent)}
    .sig-stat-icon svg{width:22px;height:22px}
    .sig-stat-copy{display:grid;gap:1px;min-width:0}.sig-stat-label{color:var(--muted);font-size:13px;white-space:normal}.sig-stat-number{font-size:25px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
    .sig-tone-0{--sig-accent:#d69b24}.sig-tone-1{--sig-accent:#278ec0}.sig-tone-2{--sig-accent:#70a83e}.sig-tone-3{--sig-accent:#df6552}
    .sig-list{padding:20px}.sig-list h2{margin:0 0 3px}.sig-meta{color:var(--muted);font-size:13px}
    .sig-list-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap}
    .sig-filters{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:12px;margin-bottom:18px}
    .sig-search-wrap{position:relative}.sig-search-wrap svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--muted);pointer-events:none}.sig-search-wrap input{padding-left:36px}
    .sig-table-wrap{border:1px solid var(--line);border-radius:9px;overflow:auto}
    .sig-table{width:100%;border-collapse:collapse;table-layout:auto;font-size:13px}
    .sig-table th{background:var(--soft);color:var(--muted);text-align:left;font-weight:650;padding:12px 14px;white-space:nowrap}
    .sig-table td{padding:14px;border-top:1px solid var(--line);vertical-align:middle}
    .sig-table tr.sig-row:hover td{background:color-mix(in srgb,var(--panel) 95%,var(--blue))}
    .sig-table a{color:var(--blue);text-decoration:none}.sig-table a:hover{text-decoration:underline}
    .sig-subject{font-weight:650;color:var(--ink)!important;font-size:14px;overflow-wrap:anywhere;display:inline-block}
    .sig-sub{display:block;color:var(--muted);font-size:12px;margin-top:3px;overflow-wrap:anywhere}
    .sig-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 9px;font-weight:650;font-size:12px;white-space:nowrap;background:color-mix(in srgb,var(--sig-accent) 15%,transparent);color:var(--sig-accent)}
    .sig-pill::before{content:'';width:7px;height:7px;background:currentColor;border-radius:50%}
    .sig-action{white-space:nowrap;text-align:right}.sig-disclose{padding:7px!important;height:33px;width:33px}.sig-disclose[aria-expanded=true] svg{transform:rotate(90deg)}
    .sig-detail[hidden]{display:none!important}.sig-detail td{background:var(--soft);padding:16px 18px}.sig-detail-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.8fr);gap:16px}
    .sig-detail-card{min-width:0;border:1px solid var(--line);border-radius:9px;padding:15px;background:var(--panel)}
    .sig-detail-card h3{margin:0 0 8px;font-size:15px}.sig-detail-card p{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
    .sig-detail-foot{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:12px}
    .sig-form{display:grid;gap:12px}.sig-form .tr-field textarea{min-height:84px;resize:vertical}.sig-form .tr-actions{justify-content:flex-end}.sig-workspace .sig-form .tr-btn.sig-save{background:#68a900!important;color:#fff!important;border-color:transparent!important}.sig-workspace .sig-form .tr-btn.sig-save:hover{background:#589600!important;border-color:transparent!important}.sig-workspace .sig-contact{margin-top:8px;text-decoration:none!important}.sig-contact-feedback{font-size:12px;color:var(--muted);margin:5px 0}.sig-contact-feedback[data-error]{color:#e9553c}
    .sig-history{margin-top:14px}.sig-history summary{cursor:pointer;font-weight:650;color:var(--blue)}.sig-history-entry{border-left:2px solid var(--line);padding-left:12px;margin-top:10px}.sig-history-entry.sig-latest-note{border-left-color:#68a900;border-radius:4px;background:color-mix(in srgb,#68a900 17%,var(--panel));animation:sig-note-highlight 3s ease-out forwards}@keyframes sig-note-highlight{0%,55%{background:color-mix(in srgb,#68a900 17%,var(--panel))}100%{background:transparent}}@media(prefers-reduced-motion:reduce){.sig-history-entry.sig-latest-note{animation:none}}
    .sig-empty{text-align:center;padding:32px!important;color:var(--muted)}.sig-status{margin:12px 0 0;color:var(--muted);font-size:13px;overflow-wrap:anywhere}.sig-status[data-error]{color:#e9553c}
    @media(max-width:900px){.sig-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.sig-detail-grid{grid-template-columns:1fr}}
    @media(max-width:620px){.sig-filters{grid-template-columns:1fr}.sig-list{padding:12px}.sig-stats{gap:8px;margin-bottom:14px}.sig-stat{padding:12px;gap:8px}.sig-stat-icon{width:34px;height:34px}.sig-stat-number{font-size:22px}.sig-table th,.sig-table td{padding:10px}.sig-table th:nth-child(3),.sig-row td:nth-child(3){display:none}.sig-table th:nth-child(2),.sig-row td:nth-child(2){display:none}.sig-head .tr-actions{width:100%}.sig-head .tr-btn{font-size:12px;padding:8px 10px}}
    .sig-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 18px;border-bottom:1px solid var(--line);padding-bottom:8px}.sig-tabs button[aria-selected=true]{background:var(--active);color:var(--blue);border-color:var(--blue)}.sig-config[hidden],[data-sig-reports][hidden]{display:none!important}.sig-config{padding:18px;min-width:0}.sig-config h2{margin:0 0 8px}.sig-config-desc{color:var(--muted);margin:0 0 16px;font-size:13px;line-height:1.55}.sig-config-controls{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:12px 0}.sig-config-controls>*{min-width:0}.sig-config-controls .tr-field{flex:1;min-width:150px}.sig-config-list{display:grid;gap:8px;margin:12px 0}.sig-config-row{display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:8px;min-width:0}.sig-config-row span,.sig-config-row input[type=text]{min-width:0;flex:1;overflow-wrap:anywhere}.sig-config-row input[type=text]{width:100%;padding:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:7px;font:inherit}.sig-config-row input[type=text]:focus{outline:none;border-color:var(--muted)}.sig-config-row small{color:var(--muted);white-space:nowrap}.sig-config .sig-config-save,.sig-config .sig-enable{background:#71be47!important;color:#fff!important;border-color:transparent!important}.sig-config .sig-enable:hover,.sig-config .sig-config-save:hover{background:#61a93c!important}.sig-config .sig-disable{background:#e9553c!important;color:#fff!important;border-color:transparent!important}.sig-config .sig-disable:hover{background:#d94832!important}.sig-config select,.sig-config input{max-width:100%}.sig-config .sig-status{min-height:1em}.sig-config-row .tr-btn{padding:6px 9px}.sig-config .sig-icon-btn{width:36px;height:36px;flex:none;padding:0!important;color:var(--blue);background:var(--panel)}.sig-config .sig-icon-btn.sig-remove{color:#e9553c}.sig-config .sig-icon-btn:hover{background:var(--active)}.sig-config .sig-icon-btn:disabled{opacity:.42}.sig-config .sig-icon-btn svg{width:18px;height:18px}.sig-search-field{position:relative;display:block}.sig-search-field svg{width:18px;height:18px;position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}.sig-search-field input{padding-left:37px!important}.sig-forum-summary{color:var(--muted);font-size:13px;margin:0}.sig-forum-category{display:grid;gap:6px}.sig-category-toggle{width:100%;display:flex;align-items:center;gap:9px;padding:12px 14px;background:#34566c;color:#fff;border:0;border-radius:8px;text-align:left;font:inherit;font-weight:650;cursor:pointer}.sig-category-toggle svg{width:18px;height:18px}.sig-category-toggle .sig-category-title{flex:1;min-width:0;overflow-wrap:anywhere}.sig-category-toggle .sig-category-count{font-size:12px;opacity:.85;font-weight:400}.sig-category-toggle[aria-expanded=true] .sig-caret{transform:rotate(90deg)}.sig-category-body{display:grid;gap:5px}.sig-category-body[hidden]{display:none!important}.sig-forum-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;margin-left:calc(var(--sig-depth,0) * 17px);padding:10px 12px;border:1px solid var(--line);border-left:3px solid #78a8c1;border-radius:7px;background:color-mix(in srgb,var(--blue) 8%,var(--panel));min-width:0}.sig-forum-row[data-level="1"]{background:color-mix(in srgb,var(--blue) 4%,var(--panel));border-left-color:#a1c3d6}.sig-forum-row[data-level="2"]{background:var(--panel);border-left-color:#bccfd9}.sig-forum-name{display:flex;align-items:center;gap:8px;min-width:0}.sig-forum-name svg{width:18px;height:18px;color:var(--blue);flex:none}.sig-forum-name div{min-width:0}.sig-forum-name strong{display:block;font-size:14px;overflow-wrap:anywhere}.sig-forum-name small{display:block;color:var(--muted);font-size:12px;white-space:normal}.sig-forum-row .sig-edit-forum{color:var(--blue)}.sig-forum-row .sig-state-button{min-width:112px}.sig-config .sig-activation{box-sizing:border-box;width:min(520px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:auto;padding:20px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);box-shadow:0 12px 40px #0004}.sig-activation::backdrop{background:#0007}.sig-activation h3{margin:0 0 8px}.sig-activation p{margin:0 0 12px;color:var(--muted)}.sig-activation-options{display:grid;gap:8px;margin:12px 0}.sig-activation-option{display:flex;gap:9px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:7px;cursor:pointer}.sig-activation-option input{accent-color:#71be47}.sig-activation .sig-modal-fields{display:grid;gap:8px;margin:10px 0}.sig-activation .sig-modal-fields[hidden]{display:none!important}.sig-activation .sig-modal-error{color:#e9553c;font-size:13px;overflow-wrap:anywhere}.sig-activation .tr-actions{justify-content:flex-end;margin-top:12px}.sig-activation .sig-cancel{color:#e9553c}.sig-activation .sig-cancel:not(:disabled):is(:hover,:focus-visible),.sig-config .sig-icon-btn.sig-remove:not(:disabled):is(:hover,:focus-visible){background:#e9553c!important;color:#fff!important;border-color:transparent!important;box-shadow:none!important;outline:none!important}.sig-activation .sig-cancel:focus-visible,.sig-config .sig-icon-btn.sig-remove:focus-visible{outline:2px solid #e9553c!important;outline-offset:2px}.sig-config .sig-actions-bottom{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}.sig-config .sig-config-tools{display:flex;align-items:end;gap:8px;flex-wrap:wrap}
    @media(max-width:620px){.sig-config{padding:12px}.sig-config-row{flex-wrap:wrap}.sig-config-row input[type=text]{flex:1 1 100%}.sig-config-row small{white-space:normal}.sig-config-controls .tr-field{flex-basis:100%}.sig-tabs button{font-size:12px;padding:8px}.sig-forum-row{grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-left:calc(var(--sig-depth,0) * 9px);padding:9px}.sig-forum-name{grid-column:1/-1}.sig-forum-row .sig-state-button{min-width:0}.sig-category-toggle{padding:10px}.sig-category-toggle .sig-category-count{white-space:nowrap}.sig-activation{padding:14px!important}}
    </style>
    <div class="tr-head sig-head"><div><h1>Gestion des signalements</h1><p>Consultez et traitez les signalements relatifs aux astuces, tutoriels et entraides archivées du Forum des Forums.</p></div><div class="tr-actions"><button class="tr-btn" type="button" data-refresh title="Actualiser" aria-label="Actualiser">${icon('refresh')}</button><a class="tr-btn" href="/t390845-" target="_blank" rel="noopener" title="Consulter le registre">${icon('external')} Registre</a></div></div>
    <div class="sig-tabs" role="tablist" aria-label="Gestion des signalements"><button type="button" class="tr-btn" role="tab" data-sig-tab="reports" aria-selected="true">${icon('flag')} Signalements</button><button type="button" class="tr-btn" role="tab" data-sig-tab="forums" aria-selected="false">${icon('folders')} Forums</button><button type="button" class="tr-btn" role="tab" data-sig-tab="motifs" aria-selected="false">${icon('list')} Motifs</button></div><section class="tr-card sig-config" data-sig-config hidden></section><div data-sig-reports>
    <div class="sig-stats" data-counts></div>
    <section class="tr-card sig-list"><div class="sig-list-head"><div><h2>Signalements reçus</h2><span class="sig-meta" data-result-count></span></div></div>
    <div class="sig-filters"><label class="tr-field">Rechercher un signalement<input type="search" data-search aria-label="Rechercher" placeholder="Sujet, motif ou membre"></label><label class="tr-field">Catégorie<select data-category aria-label="Catégorie"><option value="">Toutes les catégories</option><option value="support">Entraide</option><option value="tutorial">Tutoriels et astuces</option><option value="archive">Archives</option><option value="other">Autres</option></select></label><label class="tr-field">Statut<select aria-label="Filtrer par statut"><option value="">Tous les statuts</option><option>En attente</option><option>En cours</option><option>Traité</option><option>Rejeté</option></select></label></div>
    <div class="sig-table-wrap"><table class="sig-table"><thead><tr><th>Sujet signalé</th><th>Catégorie</th><th>Signalé par</th><th>Statut</th><th class="sig-action">Action</th></tr></thead><tbody data-rows></tbody></table></div><p class="sig-status" role="status" aria-live="polite"></p></section></div>`;
    const status=panel.querySelector('[role=status]'),rows=panel.querySelector('[data-rows]'),filter=panel.querySelector('select[aria-label="Filtrer par statut"]'),search=panel.querySelector('[data-search]'),category=panel.querySelector('[data-category]'),refresh=panel.querySelector('[data-refresh]');
    const states=['En attente','En cours','Traité','Rejeté'];const counts=panel.querySelector('[data-counts]');
    let records=[],ready=false,busy=false,pmLoading=null;
    function loadQuickPM(){if(window.FDFQuickPMFromSignalement)return Promise.resolve(window.FDFQuickPMFromSignalement);if(!pmLoading)pmLoading=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://bipofa.github.io/Forumactif/espace-equipe/js/moderation-messages.js?v=20261227-equipe-v1';script.onload=()=>window.FDFQuickPMFromSignalement?resolve(window.FDFQuickPMFromSignalement):reject(Error('Module de MP rapide indisponible.'));script.onerror=()=>{script.remove();reject(Error('Impossible de charger le MP rapide.'));};document.head.append(script);}).finally(()=>{pmLoading=null;});return pmLoading;}
    const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};


    const cfgPanel=panel.querySelector('[data-sig-config]'),reportPanel=panel.querySelector('[data-sig-reports]'),tabButtons=[...panel.querySelectorAll('[data-sig-tab]')];let activeTab='reports',cfgState=null,draft=null,cfgBusy=false,cfgRefreshing=false,cfgEpoch=0,forumChoice=0,forumQuery='';const collapsedCategories=new Set();
    const cfgApi=()=>window.FDFSignalementsConfig;
    const cfgDirty=()=>cfgState&&draft&&JSON.stringify(cfgState.config.forums)!==JSON.stringify(draft.forums);
    function getPolicy(id){return cfgApi().resolve(draft,id,cfgState.defaults);}
    function changePolicy(id,next){draft.forums[id]={enabled:next.enabled,reasons:next.reasons.map(r=>({...r}))};}
    function cfgBtn(label,handler,graphic='',extra=''){const btn=el('button','');btn.type='button';btn.className='tr-btn'+(extra?' '+extra:'');if(graphic)btn.insertAdjacentHTML('beforeend',icon(graphic));if(label)btn.append(document.createTextNode(label));btn.disabled=cfgBusy;btn.onclick=handler;return btn;}
    function iconBtn(label,graphic,handler,extra=''){const btn=cfgBtn('',handler,graphic,'sig-icon-btn '+extra);btn.title=label;btn.setAttribute('aria-label',label);return btn;}
    function field(label,control){const wrap=el('label',label);wrap.className='tr-field';wrap.append(control);return wrap;}
    function activeForums(exclude=0){return cfgState.forums.filter(f=>!f.reserved&&f.id!==exclude&&getPolicy(f.id).enabled&&getPolicy(f.id).reasons.length);}
    function forumSelect(selected,handler,exclude=0){const select=el('select','');for(const f of activeForums(exclude))select.add(new Option(f.name+' (f'+f.id+')',String(f.id)));if(selected&&[...select.options].some(o=>o.value===String(selected)))select.value=String(selected);select.onchange=()=>handler(Number(select.value));return select;}
    function switchTab(tab){if(cfgBusy)return;activeTab=tab;for(const b of tabButtons)b.setAttribute('aria-selected',String(b.dataset.sigTab===tab));reportPanel.hidden=tab!=='reports';cfgPanel.hidden=tab==='reports';refresh.hidden=tab!=='reports';if(tab!=='reports'){if(cfgState){renderConfig();if(tab==='forums')refreshForums();}else loadConfig();}}
    async function loadConfig(){if(cfgBusy)return;cfgBusy=true;cfgEpoch++;cfgPanel.replaceChildren(el('p','Chargement du registre de configuration…'));try{if(!cfgApi())throw Error('Module de configuration indisponible.');cfgState=await cfgApi().read();draft=JSON.parse(JSON.stringify(cfgState.config));forumChoice=activeForums().some(f=>f.id===forumChoice)?forumChoice:(activeForums()[0]?.id||0);cfgBusy=false;renderConfig();}catch(e){cfgBusy=false;cfgPanel.replaceChildren(el('p',e.message),cfgBtn('Réessayer',loadConfig,'refresh'));}}
    const cfgSignature=s=>JSON.stringify([s.token,s.forums,[...s.defaults].sort((a,b)=>a-b)]);
    function setConfigState(next){cfgState=next;draft=JSON.parse(JSON.stringify(next.config));}
    function canRefreshForums(){return activeTab==='forums'&&panel.isConnected&&panel.getClientRects().length>0&&!document.hidden&&!cfgBusy&&!cfgDirty()&&!cfgPanel.querySelector('dialog[open]');}
    async function refreshForums(){if(!cfgState||cfgRefreshing||!canRefreshForums())return;cfgRefreshing=true;const epoch=cfgEpoch;try{const next=await cfgApi().read();if(epoch!==cfgEpoch||!canRefreshForums())return;const changed=cfgSignature(next)!==cfgSignature(cfgState);setConfigState(next);if(changed){const searchFocused=cfgPanel.querySelector('input[type=search]')?.matches(':focus');renderConfig('Configuration actualisée.');if(searchFocused)cfgPanel.querySelector('input[type=search]')?.focus({preventScroll:true});}else if(cfgPanel.querySelector('.sig-status[data-refresh-error]')){const status=cfgPanel.querySelector('.sig-status');status.removeAttribute('data-error');status.removeAttribute('data-refresh-error');status.textContent='Configuration à jour.';}}catch(e){if(epoch===cfgEpoch&&canRefreshForums()){const status=cfgPanel.querySelector('.sig-status');if(status&&!status.hasAttribute('data-error')){status.textContent='Actualisation automatique indisponible. Nouvelle tentative dans quelques instants.';status.setAttribute('data-error','');status.setAttribute('data-refresh-error','');}}}finally{cfgRefreshing=false;}}
    async function persistForum(f,next){if(cfgBusy||cfgDirty()||f.reserved||activeTab!=='forums')return;const previous=cfgState;const desired=JSON.parse(JSON.stringify(previous.config));desired.forums[f.id]={enabled:next.enabled,reasons:next.reasons.map(r=>({...r}))};cfgBusy=true;cfgEpoch++;renderConfig('Enregistrement de '+f.name+'…');let message='',error=false;try{setConfigState(await cfgApi().write(previous,desired));message=f.name+' : signalements '+(next.enabled?'activés':'désactivés')+'.';}catch(e){error=true;message='Modification non confirmée : '+e.message;try{setConfigState(await cfgApi().read());message+=' État du registre actualisé.';}catch{message+=' Vérification indisponible ; attendez l’actualisation automatique.';}}finally{cfgBusy=false;renderConfig(message,error);}}
    const refreshTimer=setInterval(()=>{if(!panel.isConnected){clearInterval(refreshTimer);window.removeEventListener('focus',refreshForums);document.removeEventListener('visibilitychange',refreshForums);return;}refreshForums();},45000);
    window.addEventListener('focus',refreshForums);document.addEventListener('visibilitychange',refreshForums);
    const newReason=label=>({id:'custom_'+crypto.randomUUID().replace(/-/g,''),label});
    function activationModal(f){const old=getPolicy(f.id);const dialog=el('dialog','');dialog.className='sig-activation';dialog.setAttribute('aria-labelledby','sig-activation-title');const title=el('h3','Activer les signalements');title.id='sig-activation-title';const intro=el('p',f.name+' (f'+f.id+') — choisissez les motifs qui seront proposés aux membres.');const options=el('div','');options.className='sig-activation-options';const available=activeForums(f.id);const modes=[];if(old.reasons.length)modes.push(['keep','Conserver les motifs existants']);if(available.length)modes.push(['copy','Copier les motifs d’un forum actif']);modes.push(['create','Créer une liste de motifs']);let mode=modes[0][0];const choices=[];for(const [value,label] of modes){const radio=el('input','');radio.type='radio';radio.name='sig-activation-mode';radio.value=value;radio.checked=value===mode;const lab=el('label','');lab.className='sig-activation-option';lab.append(radio,document.createTextNode(label));options.append(lab);choices.push(radio);}
      const copyFields=el('div','');copyFields.className='sig-modal-fields';const source=forumSelect(0,()=>preview(),f.id);const previewList=el('ul','');function preview(){previewList.replaceChildren();if(!source.value)return;for(const r of getPolicy(Number(source.value)).reasons)previewList.append(el('li',r.label));}copyFields.append(field('Forum source',source),previewList);preview();
      const createFields=el('div','');createFields.className='sig-modal-fields';let customRows=[];const customList=el('div','');customList.className='sig-modal-fields';function addLine(value=''){if(customRows.length>=30)return;const row=el('div','');row.className='sig-config-row';const inp=el('input','');inp.type='text';inp.maxLength=100;inp.placeholder='Saisir un motif';inp.setAttribute('aria-label','Motif personnalisé');inp.value=value;const rem=iconBtn('Retirer ce motif','trash',()=>{customRows=customRows.filter(x=>x!==inp);row.remove();},'sig-remove');row.append(inp,rem);customRows.push(inp);customList.append(row);}addLine();createFields.append(customList,cfgBtn('Ajouter un motif',()=>addLine(),'plus'));const keepFields=el('div','');keepFields.className='sig-modal-fields';const keepList=el('ul','');old.reasons.forEach(r=>keepList.append(el('li',r.label)));keepFields.append(keepList);
      const error=el('p','');error.className='sig-modal-error';error.setAttribute('role','alert');function updateMode(){copyFields.hidden=mode!=='copy';createFields.hidden=mode!=='create';keepFields.hidden=mode!=='keep';error.textContent='';}for(const radio of choices)radio.onchange=()=>{mode=radio.value;updateMode();};updateMode();const actions=el('div','');actions.className='tr-actions';actions.append(cfgBtn('Annuler',()=>dialog.close(),'reject','sig-cancel'),cfgBtn('Activer',()=>{try{let reasons;if(mode==='keep')reasons=old.reasons;else if(mode==='copy'){const sourceId=Number(source.value);if(!activeForums(f.id).some(x=>x.id===sourceId))throw Error('Sélectionnez un forum actif.');reasons=getPolicy(sourceId).reasons;}else{const names=customRows.map(i=>i.value.trim());if(!names.length||names.some(n=>!n))throw Error('Renseignez au moins un motif, sans champ vide.');reasons=names.map(newReason);}const tested=cfgApi().clean({v:1,forums:{[f.id]:{enabled:true,reasons}},journal:[]});dialog.close();persistForum(f,tested.forums[f.id]);}catch(e){error.textContent=e.message;}},'check','sig-enable'));dialog.append(title,intro,options,keepFields,copyFields,createFields,error,actions);dialog.addEventListener('close',()=>dialog.remove(),{once:true});cfgPanel.append(dialog);dialog.showModal();}
    function renderConfig(message='',error=false){if(!cfgState||activeTab==='reports')return;cfgPanel.replaceChildren();const title=el('h2',activeTab==='motifs'?'Gestion des motifs':'Gestion des forums');const desc=el('p',activeTab==='motifs'?'Personnalisez les motifs de signalement proposés dans chaque forum actif. Les modifications n’affectent pas les signalements déjà enregistrés.':'Activez ou désactivez le bouton de signalement dans les différentes sections du Forum des Forums. Lors de l’activation, créez des motifs propres au forum ou reprenez ceux d’un autre forum actif. Les modifications sont enregistrées immédiatement et la liste s’actualise automatiquement.');desc.className='sig-config-desc';cfgPanel.append(title,desc);const status=el('p',message);status.className='sig-status';status.setAttribute('role','status');if(error)status.setAttribute('data-error','');
      const list=el('div','');list.className='sig-config-list';const controls=el('div','');controls.className='sig-config-controls';
      const actions=el('div','');actions.className='sig-actions-bottom';const save=cfgBtn('Enregistrer',async()=>{if(cfgBusy||!cfgDirty())return;try{cfgBusy=true;cfgEpoch++;renderConfig('Enregistrement…');cfgState=await cfgApi().write(cfgState,draft);draft=JSON.parse(JSON.stringify(cfgState.config));cfgBusy=false;renderConfig('Configuration enregistrée.');}catch(e){cfgBusy=false;renderConfig(e.message,true);}},'check','sig-config-save');const reset=cfgBtn('Actualiser',()=>{if(!cfgDirty()||confirm('Abandonner les modifications non enregistrées ?'))loadConfig();},'refresh');actions.append(reset,save);const updateSave=()=>{save.disabled=cfgBusy||!cfgDirty();};updateSave();
      if(activeTab==='motifs'){
        if(!activeForums().length){cfgPanel.append(el('p','Aucun forum actif. Activez un forum depuis l’onglet Forums.'),cfgBtn('Gestion des forums',()=>switchTab('forums'),'folders'),actions,status);return;}
        const sel=forumSelect(forumChoice,id=>{forumChoice=id;renderConfig();});controls.append(field('Forum actif',sel));forumChoice=Number(sel.value);if(!forumChoice)return;const policy=getPolicy(forumChoice);const update=next=>{changePolicy(forumChoice,next);renderConfig();};cfgPanel.append(controls);
        policy.reasons.forEach((r,i)=>{const row=el('div','');row.className='sig-config-row';const input=el('input','');input.type='text';input.value=r.label;input.maxLength=100;input.setAttribute('aria-label','Motif '+(i+1));input.disabled=cfgBusy;input.oninput=()=>{const p=getPolicy(forumChoice);changePolicy(forumChoice,{...p,reasons:p.reasons.map((x,j)=>j===i?{...x,label:input.value}:x)});updateSave();};const move=delta=>{const p=getPolicy(forumChoice),next=[...p.reasons];[next[i],next[i+delta]]=[next[i+delta],next[i]];update({...p,reasons:next});};const up=iconBtn('Monter le motif','up',()=>move(-1));up.disabled=cfgBusy||i===0;const down=iconBtn('Descendre le motif','down',()=>move(1));down.disabled=cfgBusy||i===policy.reasons.length-1;const remove=iconBtn('Retirer le motif','trash',()=>{const p=getPolicy(forumChoice);const reasons=p.reasons.filter((_,j)=>j!==i);if(!reasons.length){renderConfig('Désactivez le forum avant de retirer son dernier motif.',true);return;}update({...p,reasons});},'sig-remove');row.append(input,up,down,remove);list.append(row);});
        const addRow=el('div','');addRow.className='sig-config-row';const add=el('input','');add.type='text';add.maxLength=100;add.placeholder='Nouveau motif';add.setAttribute('aria-label','Nouveau motif');const addBtn=cfgBtn('Ajouter',()=>{const label=add.value.trim();if(!label)return;const p=getPolicy(forumChoice);if(p.reasons.length>=30){renderConfig('Limite de 30 motifs par forum.',true);return;}update({...p,reasons:[...p.reasons,newReason(label)]});},'plus');addBtn.disabled=true;add.oninput=()=>{addBtn.disabled=cfgBusy||!add.value.trim();};addRow.append(add,addBtn);list.append(addRow);cfgPanel.append(list);
        if(activeForums(forumChoice).length){const copyRow=el('div','');copyRow.className='sig-config-controls';const source=forumSelect(0,()=>{},forumChoice);const copy=cfgBtn('Copier',()=>{const from=getPolicy(Number(source.value));if(!from.reasons.length)return;const p=getPolicy(forumChoice);if(p.reasons.length&&!confirm('Remplacer les motifs de ce forum ? Les signalements existants ne seront pas modifiés.'))return;update({...p,reasons:from.reasons});},'copy');copyRow.append(field('Copier les motifs depuis un forum actif',source),copy);cfgPanel.append(copyRow);}
      }else{
        const search=el('input','');search.type='search';search.placeholder='Rechercher un forum…';search.value=forumQuery;search.setAttribute('aria-label','Rechercher un forum');const searchWrap=el('span','');searchWrap.className='sig-search-field';searchWrap.innerHTML=icon('search');searchWrap.append(search);controls.append(field('Rechercher',searchWrap));const summary=el('p','');summary.className='sig-forum-summary';cfgPanel.append(controls,summary,status,list);if(cfgDirty()){status.textContent='Des motifs ont été modifiés. Enregistrez-les ou annulez les modifications dans l’onglet Motifs avant de modifier un forum.';status.setAttribute('data-error','');}
        const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
        function draw(){list.replaceChildren();const query=norm(forumQuery),all=cfgState.forums,visible=new Set();for(const f of all){if(!query||norm([f.name,f.category,'f'+f.id].join(' ')).includes(query)){visible.add(f.id);let par=f.parentId;while(par&&!visible.has(par)){visible.add(par);par=all.find(x=>x.id===par)?.parentId;}}}const groups=new Map();for(const f of all.filter(f=>visible.has(f.id))){const key=f.categoryId||f.category||'other';if(!groups.has(key))groups.set(key,{name:f.category||'Autres forums',forums:[]});groups.get(key).forums.push(f);}
          const enabled=all.filter(f=>!f.reserved&&getPolicy(f.id).enabled).length;summary.textContent=enabled+' forum'+(enabled===1?'':'s')+' activé'+(enabled===1?'':'s')+' sur '+all.length+(query?' · '+visible.size+' résultat'+(visible.size===1?'':'s'):'');
          if(!groups.size){list.append(el('p','Aucun forum trouvé.'));return;}
          for(const [key,group] of groups){const section=el('section','');section.className='sig-forum-category';const header=el('button','');header.type='button';header.className='sig-category-toggle';const caret=el('span','');caret.className='sig-caret';caret.innerHTML=icon('chevron');const heading=el('span',group.name);heading.className='sig-category-title';const count=el('span',group.forums.length+' forum'+(group.forums.length===1?'':'s'));count.className='sig-category-count';header.append(caret,heading,count);const body=el('div','');body.className='sig-category-body';const open=!!query||!collapsedCategories.has(key);header.setAttribute('aria-expanded',String(open));body.hidden=!open;header.onclick=()=>{if(!body.hidden)collapsedCategories.add(key);else collapsedCategories.delete(key);body.hidden=!body.hidden;header.setAttribute('aria-expanded',String(!body.hidden));};section.append(header,body);
          for(const f of group.forums){const p=getPolicy(f.id),row=el('div','');row.className='sig-forum-row';const depth=Math.min(5,Math.max(0,Number(f.depth)||0));row.dataset.level=String(Math.min(2,depth));row.style.setProperty('--sig-depth',String(depth));const name=el('div','');name.className='sig-forum-name';name.innerHTML=icon(depth?'branch':'folder');const text=el('div','');text.append(el('strong',f.name),el('small','f'+f.id+' · '+(f.reserved?'Registre privé protégé':p.reasons.length+' motif'+(p.reasons.length===1?'':'s'))));name.append(text);const state=cfgBtn(f.reserved?'Protégé':p.enabled?'Désactiver':'Activer',()=>{if(f.reserved||cfgBusy||cfgDirty())return;if(p.enabled)persistForum(f,{...p,enabled:false});else activationModal(f);},f.reserved?'lock':'power','sig-state-button '+(f.reserved?'':p.enabled?'sig-disable':'sig-enable'));state.disabled=cfgBusy||f.reserved||cfgDirty();state.setAttribute('aria-label',(f.reserved?'Protégé ':p.enabled?'Désactiver ':'Activer ')+f.name+' (f'+f.id+')');const edit=cfgBtn('Motifs',()=>{forumChoice=f.id;switchTab('motifs');},'list','sig-edit-forum');edit.disabled=cfgBusy||f.reserved||!p.enabled;edit.setAttribute('aria-label','Motifs de '+f.name+' (f'+f.id+')');row.append(name,edit,state);body.append(row);}list.append(section);}
        }search.oninput=()=>{forumQuery=search.value;draw();};draw();
      }
      if(activeTab==='motifs'){cfgPanel.append(actions,status);updateSave();}}
    for(const b of tabButtons)b.onclick=()=>switchTab(b.dataset.sigTab);
    function scan(page){
      const posts=[...page.querySelectorAll('.post[id^="p"]')].map(p=>{
        const body=p.querySelector('.content'),profile=p.querySelector('.postprofile');
        const author=profile?.querySelector('a[href^="/u"]');
        const uid=Number(author?.getAttribute('href')?.match(/^\/u(\d+)$/)?.[1])||0;
        return {post:Number(p.id.slice(1)),canEdit:[...p.querySelectorAll('a[href]')].some(a=>{try{const u=new URL(a.getAttribute('href'),location.origin);return u.origin===location.origin&&u.pathname==='/post'&&u.searchParams.get('mode')==='editpost'&&u.searchParams.get('p')===p.id.slice(1);}catch{return false;}}),uid,name:author?.querySelector('img')?.alt||author?.textContent?.trim()||'Membre '+uid,avatar:author?.querySelector('img')?.getAttribute('src')||profile?.querySelector('img[alt="avatar" i]')?.getAttribute('src')||'',
          date:p.querySelector('.author, .post-date, time')?.textContent?.trim()||'',text:body?.textContent||''};
      }).filter(p=>p.post&&p.uid);
      if(!posts.length)throw Error('Page du registre non lisible.');
      return posts;
    }
    const clean=u=>{const url=new URL(u,location.origin);url.hash='';url.search='';return url.pathname;};
    async function readLedger(){
      if(!a.member())throw Error('Session non autorisée.');
      const queue=['/t'+a.config.registry+'-'],visited=new Set(),posts=new Map();let total=1;
      while(queue.length){
        const path=queue.shift(),offset=path.match(/^\/t\d+(?:p(\d+))?-/)?.[1]||'0';
        if(visited.has(offset))continue;
        if(visited.size>=100)throw Error('Registre trop long : rotation à contrôler.');
        visited.add(offset);
        const res=await fetch(path,{credentials:'same-origin',cache:'no-store'});
        if(!res.ok||a.topicId(res.url,location.origin)!==a.config.registry)throw Error('Registre inaccessible ou déplacé.');
        const page=a.doc(await res.text());
        if(!page.querySelector('p a[href^="/f110-"]'))throw Error('Registre ou permission non confirmés.');
        if(offset==='0'&&!page.querySelector('#p3279077 .content')?.textContent.includes('FDFSIGCONFIG1:'))throw Error('Registre non reconnu.');
        for(const e of page.querySelectorAll('.pagination')){const count=e.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(count)total=Math.max(total,Number(count[1]));}
        for(const p of scan(page))posts.set(p.post,p);
        for(const link of page.querySelectorAll('.pagination a[href]')){
          const href=link.getAttribute('href'),path=clean(href);
          if(a.topicId(href,location.origin)===a.config.registry&&/^\/t\d+(?:p\d+)?-/.test(path))queue.push(path);
        }
        if([...page.querySelectorAll('a[href]')].some(l=>/suite du sujet|continuer la lecture/i.test(l.textContent)&&a.topicId(l.getAttribute('href'),location.origin)!==a.config.registry))throw Error('Continuation à vérifier.');
      }
      if(visited.size<total)throw Error('Indexation incomplète du registre.');
      const reports=new Map(),updates=[],warnings=[];
      for(const p of [...posts.values()].sort((x,y)=>x.post-y.post)){
        const matches=[...p.text.matchAll(/FDFSIG([12]):([a-f0-9]+)/g)];
        const decisions=[...p.text.matchAll(/FDFSIGSTATE1:([a-f0-9]+)/g)];
        if(matches.length+decisions.length>1){warnings.push('Message ambigu #'+p.post);continue;}
        try{
          if(matches.length){
            const raw=a.decode(matches[0][2]);const r={...raw,v:1};if(!a.valid(r)||raw.v!==Number(matches[0][1])||raw.v===2&&!a.validHistory(raw.history))throw Error();
            if(!Number.isSafeInteger(p.uid)||p.uid<1){warnings.push('Auteur non confirmé #'+p.post);continue;}
            if(reports.has(r.id)){warnings.push('Référence répétée : '+r.id);continue;}
            const history=raw.v===2?raw.history:[];reports.set(r.id,{...r,...p,marker:matches[0][0],version:raw.v,state:history.at(-1)?.state||'En attente',history:[...history]});
          }else if(decisions.length){
            if(!a.config.legacyDecisionAuthors.includes(p.uid)){warnings.push('Décision sans auteur staff autorisé #'+p.post);continue;}
            const d=a.decode(decisions[0][1]);
            if(d.v!==1||!states.includes(d.state)||typeof d.id!=='string'||typeof d.note!=='string'||d.note.length>1000)throw Error();
            updates.push({...d,...p});
          }
        }catch{warnings.push('Message invalide #'+p.post);}
      }
      for(const d of updates){const r=reports.get(d.id);if(!r||d.post<=r.post){warnings.push('Décision sans signalement valide #'+d.post);continue;}if(r.version===2&&r.history.some(h=>h.token===d.token))continue;if(r.version===2){warnings.push('Ancienne décision non intégrée #'+d.post);continue;}r.state=d.state;r.history.push(d);}
      const list=[...reports.values()].reverse();
      for(const r of list)r.duplicate=list.some(x=>x.id!==r.id&&x.uid===r.uid&&x.topic===r.topic&&x.reason===r.reason);
      return {list,warnings};
    }
    const expanded=new Set(),historyExpanded=new Set();let lastSaved=null;
    const typeLabels={archive:'Archive',support:'Entraide',tutorial:'Tutoriel / astuce',other:'Autre sujet'};
    const stateIcons=['clock','progress','check','reject'];
    const displayDate=p=>(p.date||'Message #'+p.post).replace(/^par\s+.*?\s+(?=Aujourd.hui|Hier|le\s)/i,'');
    const cell=(tr,text,cls)=>{const td=el('td',text);if(cls)td.className=cls;tr.append(td);return td;};
    function emptyRow(message){const tr=el('tr',''),td=cell(tr,message,'sig-empty');td.colSpan=5;rows.append(tr);}
    function render(){
      rows.replaceChildren();counts.replaceChildren();let newestEntry=null;
      states.forEach((state,i)=>{const b=el('button','');b.type='button';b.className='sig-stat sig-tone-'+i;b.setAttribute('aria-pressed',String(filter.value===state));const graphic=el('span','');graphic.className='sig-stat-icon';graphic.innerHTML=icon(stateIcons[i]);const copy=el('span','');copy.className='sig-stat-copy';const number=el('span',String(records.filter(r=>r.state===state).length));number.className='sig-stat-number';const label=el('span',state);label.className='sig-stat-label';copy.append(number,label);b.append(graphic,copy);b.onclick=()=>{filter.value=filter.value===state?'':state;render();};counts.append(b);});
      const visible=records.filter(r=>(!filter.value||r.state===filter.value)&&(!category.value||r.type===category.value)&&(!search.value||[r.title,r.name,r.comment,r.topic,a.reasonLabel(r)].join(' ').toLowerCase().includes(search.value.toLowerCase())));
      panel.querySelector('[data-result-count]').textContent=visible.length+' sur '+records.length+' signalement'+(records.length===1?'':'s');
      for(const r of visible){
        const row=el('tr','');row.className='sig-row';
        const subject=cell(row,'');
        const link=el('a',r.title||'Sujet '+r.topic);link.href='/t'+r.topic+'-';link.target='_blank';link.rel='noopener';link.className='sig-subject';subject.append(link);
        const reason=el('span',a.reasonLabel(r)+(r.duplicate?' · doublon possible':''));reason.className='sig-sub';subject.append(reason);
        cell(row,typeLabels[r.type]);
        const reporter=cell(row,r.name),date=el('span',displayDate(r));date.className='sig-sub';reporter.append(date);
        const state=cell(row,''),badge=el('span',r.state);badge.className='sig-pill sig-tone-'+states.indexOf(r.state);state.append(badge);
        const action=cell(row,'','sig-action'),toggle=el('button','');toggle.type='button';toggle.className='tr-btn sig-disclose';toggle.innerHTML=icon('chevron');toggle.title='Consulter le signalement';toggle.setAttribute('aria-label','Consulter le signalement : '+(r.title||r.topic));action.append(toggle);
        const detail=el('tr','');detail.className='sig-detail';const detailCell=cell(detail,'');detailCell.colSpan=5;
        const grid=el('div','');grid.className='sig-detail-grid';detailCell.append(grid);
        const info=el('section','');info.className='sig-detail-card';grid.append(info);
        info.append(el('h3','Motif et commentaire'),el('p',r.comment));
        const meta=el('span',typeLabels[r.type]+' · '+r.name+' (ID '+r.uid+') · '+displayDate(r));meta.className='sig-sub';info.append(meta);
        const foot=el('div','');foot.className='sig-detail-foot';const contact=el('button','Contacter le membre');contact.type='button';contact.className='tr-btn sig-contact';contact.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 5l9 8 9-8"/></svg> Contacter le membre';const feedback=el('p','');feedback.className='sig-contact-feedback';feedback.setAttribute('role','status');foot.append(contact);info.append(foot,feedback);contact.onclick=async()=>{if(contact.disabled||!a.member())return;contact.disabled=true;feedback.removeAttribute('data-error');feedback.textContent='Chargement du MP rapide…';try{const pm=await loadQuickPM();if(!contact.isConnected)return;feedback.textContent='';pm.open({uid:r.uid,name:r.name,avatar:r.avatar,subject:'Signalement : '+(r.title||'Sujet '+r.topic),trigger:contact,onSent:()=>{feedback.textContent='Message privé envoyé.';status.removeAttribute('data-error');status.textContent='Message privé envoyé.';}});}catch(e){feedback.textContent=e.message;feedback.setAttribute('data-error','');}finally{contact.disabled=false;}};
        if(r.history.length){const h=el('details','');h.className='sig-history';h.open=historyExpanded.has(r.id);h.addEventListener('toggle',()=>{if(!h.isConnected)return;if(h.open)historyExpanded.add(r.id);else historyExpanded.delete(r.id);});h.append(el('summary','Historique ('+r.history.length+')'));
          for(const d of r.history){const entry=el('div','');entry.className='sig-history-entry';if(lastSaved?.id===r.id&&lastSaved.token===d.token){entry.classList.add('sig-latest-note');newestEntry=entry;h.open=true;}entry.append(el('strong',d.state+' — '+d.name),el('p',d.note));const md=el('span',displayDate(d));md.className='sig-sub';entry.append(md);h.append(entry);}info.append(h);}
        const treatment=el('section','');treatment.className='sig-detail-card';treatment.append(el('h3','Traiter le signalement'));grid.append(treatment);
        const form=el('form',''),select=el('select',''),note=el('textarea',''),button=el('button','Enregistrer');
        select.setAttribute('aria-label','Nouveau statut');note.placeholder='Note de traitement';note.setAttribute('aria-label','Note de traitement');note.maxLength=1000;note.required=true;note.rows=3;button.type='submit';button.className='tr-btn primary sig-save';button.innerHTML=icon('check')+' Enregistrer';
        for(const state of states)select.add(new Option(state,state));select.value=r.state;
        form.className='sig-form';const sl=el('label','Nouveau statut');sl.className='tr-field';sl.append(select);const nl=el('label','Note de traitement');nl.className='tr-field';nl.append(note);const actions=el('div','');actions.className='tr-actions';actions.append(button);form.append(sl,nl,actions);treatment.append(form);
        if(!r.canEdit){select.disabled=true;note.disabled=true;button.disabled=true;treatment.append(el('p','Vous ne disposez pas des droits natifs de modification de ce message.'));} detail.id='sig-detail-'+r.id;toggle.setAttribute('aria-controls',detail.id);
        const setOpen=open=>{detail.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)expanded.add(r.id);else expanded.delete(r.id);};setOpen(expanded.has(r.id));
        toggle.onclick=()=>setOpen(detail.hidden);
        form.onsubmit=async e=>{
          e.preventDefault();if(!ready||busy||!r.canEdit||!a.member())return;
          const nextState=select.value,nextNote=note.value.trim();if(!nextNote||!states.includes(nextState))return;
          busy=true;button.disabled=true;select.disabled=true;note.disabled=true;refresh.disabled=true;status.removeAttribute('data-error');status.textContent='Enregistrement du signalement…';
          try{
            await a.locked('FDFSIG1:staff:'+a.member(),async()=>{
              const current=await readLedger(),fresh=current.list.find(x=>x.id===r.id);
              if(!fresh||!fresh.canEdit||fresh.state!==r.state||fresh.marker!==r.marker||fresh.history.at(-1)?.token!==r.history.at(-1)?.token)throw Error('Le signalement a changé. Actualiser avant de traiter.');
              const key='FDFSIG1:decision:'+a.member()+':'+r.id;
              const old=JSON.parse(localStorage.getItem(key)||'null');
              if(old&&!fresh.history.some(d=>d.token===old.token))throw Error('Décision précédente incertaine : vérifier le registre.');
              const d={state:nextState,note:nextNote,token:crypto.randomUUID(),uid:a.member(),name:String(window._userdata?.username||('Membre '+a.member())).trim().slice(0,100),date:new Date().toLocaleString('fr-FR',{timeZone:'Europe/Paris'})};
              const history=fresh.history.map(h=>({state:h.state,note:h.note,token:h.token,uid:h.uid,name:h.name,date:h.date||'Message #'+h.post}));history.push(d);
              const body=a.message(fresh,history,{name:fresh.name,date:displayDate(fresh)});
              const prepared=await a.prepareEdit(fresh.post,fresh.marker);localStorage.setItem(key,JSON.stringify(d));
              try{await a.edit(prepared,body);}catch(e){status.textContent='Confirmation native incertaine : vérification du registre…';}
              const verified=await readLedger();
              if(!verified.list.find(x=>x.id===r.id&&x.post===fresh.post)?.history.some(x=>x.token===d.token))throw Error('Décision non confirmée. Pas de nouvel envoi.');
              localStorage.removeItem(key);lastSaved={id:r.id,token:d.token};expanded.add(r.id);historyExpanded.add(r.id);if(filter.value&&filter.value!==nextState)filter.value=nextState;
            });
          }catch(err){status.textContent=err.message;status.setAttribute('data-error','');ready=false;return;}
          finally{busy=false;button.disabled=false;select.disabled=false;note.disabled=false;refresh.disabled=false;}
          await load('Signalement enregistré.');
        };
        rows.append(row,detail);
      }
      if(!visible.length)emptyRow('Aucun signalement correspondant.');if(newestEntry){const entry=newestEntry;lastSaved=null;requestAnimationFrame(()=>{if(!entry.isConnected)return;const rect=entry.getBoundingClientRect();if(rect.height&& (rect.top<80||rect.bottom>window.innerHeight-16))entry.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});setTimeout(()=>entry.classList.remove('sig-latest-note'),3100);});}
    }
    async function load(successMessage){
      ready=false;refresh.disabled=true;status.removeAttribute('data-error');status.textContent='Lecture du registre…';rows.replaceChildren();emptyRow('Chargement des signalements…');
      try{const ledger=await readLedger();records=ledger.list;ready=true;render();if(window.FDFModNotifications){window.FDFModNotifications.markSeen(records.map(r=>r.post));}else{try{const key='fdf-signals-seen-v3:'+a.member(),seen=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...new Set([...seen,...records.map(r=>r.post)])].slice(-10000)));}catch{}}
        status.textContent=(typeof successMessage==='string'?successMessage+' ':'')+(ledger.warnings.length?'Anomalies : '+ledger.warnings.join(' ; '):typeof successMessage==='string'?'':'Registre à jour.');
      }catch(err){status.textContent=err.message;status.setAttribute('data-error','');rows.replaceChildren();emptyRow('Impossible de charger les signalements.');}
      finally{refresh.disabled=false;}
    }
    refresh.onclick=load;filter.onchange=render;category.onchange=render;search.oninput=render;load();
  }
  if(typeof window!=='undefined'&&window.FDFSignalements?.member())window.FDFSignalementsMount=mount;
})();

