/* FdF V2027 — formulaire de signalement autonome ; forums et motifs fixes. */
(function(root){
  'use strict';
  const config=Object.freeze({host:'forum.forumactif.com',registry:390845,forum:110});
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
      ['tutorial','archive','support','other'].includes(r.type)&&(Object.hasOwn(reasons,r.reason)||typeof r.reason==='string'&&/^custom_[a-f0-9]{32}$/.test(r.reason)&&typeof r.reasonText==='string')&&(r.reasonText===undefined||typeof r.reasonText==='string'&&r.reasonText.length>0&&r.reasonText.length<=100&&!/[\u0000-\u001f\[\]<>]/.test(r.reasonText))&&
      typeof r.title==='string'&&r.title.length<=150&&typeof r.comment==='string'&&r.comment.length<=1500;
  }
  function message(r){
    if(!valid(r))throw Error('Signalement invalide.');
    // Le contenu utilisateur est encodé pour empêcher toute injection de BBCode/HTML.
    const safe=v=>String(v||'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/@/g,'＠').replace(/FDFSIG(?:STATE)?[12]:/g,'Référence technique :');return '[b]Signalement FdF V2027[/b]\n[b]Sujet :[/b] [url=https://forum.forumactif.com/t'+r.topic+'-]'+safe(r.title)+'[/url]\n[b]Motif :[/b] '+safe(reasonLabel(r))+'\n[b]Commentaire :[/b] '+safe(r.comment)+'\n[b]Statut :[/b] En attente\n[size=1][color=transparent]FDFSIG2:'+encode({...r,v:2,history:[]})+'[/color][/size]';
  }
  const allowedForums=Object.freeze([8,14,18,33,76,101,102,103,104]);
  function policyFor(forum){
    if(!allowedForums.includes(forum))return {enabled:false,reasons:[]};
    const noun=forum===14?'Tutoriel':forum===8?'Astuce':null;
    const items=noun?[['obsolete_tip',noun+' obsolète'],['update',noun+' à mettre à jour'],['duplicate',noun+' en doublon'],['other','Autre motif']]:[['obsolete','Sujet obsolète'],['useless','Sujet sans utilité'],['duplicate','Sujet en doublon'],['title','Titre inexplicite'],['wrong_section','Mauvaise section d’archive'],['other','Autre motif']];
    return {enabled:true,reasons:items.map(([id,label])=>({id,label}))};
  }
  const api={config,reasons,reasonLabel,topicId,encode,decode,valid,message,allowedForums,policyFor};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.origin!=='https://'+config.host||!(Number.isSafeInteger(Number(root._userdata?.user_id))&&Number(root._userdata?.user_id)>0)||root.FDFSignalementsMemberPilot||root.top!==root)return;
  const member=()=>{const id=Number(root._userdata?.user_id);return Number.isSafeInteger(id)&&id>0?id:0;};
  const isStaff=()=>[1,2].includes(Number(root._userdata?.user_level));
  const doc=html=>new DOMParser().parseFromString(html,'text/html');
  async function getForm(){
    if(!member())throw Error('Compte non autorisé.');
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
    if(!member())throw Error('Compte non autorisé.');
    const {action,fields}=prepared;
    fields.set('subject','');fields.set('message',body);fields.set('post','Envoyer');
    const res=await fetch(action,{method:'POST',credentials:'same-origin',body:fields,redirect:'follow'});
    if(!res.ok||new URL(res.url).origin!==location.origin)throw Error('Confirmation indisponible.');
    const page=doc(await res.text());
    const success=/message (?:a été )?enregistré avec succès/i.test(page.body?.textContent||'');
    const link=[...page.querySelectorAll('a[href]')].find(a=>/voir (?:votre|le) message/i.test(a.textContent)&&topicId(a.getAttribute('href'),location.origin)===config.registry&&/^#(?:p)?\d+$/.test(new URL(a.getAttribute('href'),location.origin).hash));
    const main=page.querySelector('#main-content');
    const nativeSuccess=!!main&&/message (?:a été )?enregistré avec succès/i.test(main.textContent);
    if(!success||(!link&&(isStaff()||!nativeSuccess)))throw Error('Envoi non confirmé : aucun renvoi automatique.');
    return {post:link?Number(new URL(link.getAttribute('href'),location.origin).hash.replace(/\D/g,'')):null};
  }
  async function verifyRegistry(marker,expectedPost,uid){
    if(!uid||member()!==uid)throw Error('Session non autorisée.');const queue=['/t'+config.registry+'-'],seen=new Set();let hit=null;
    while(queue.length && seen.size<100){
      const path=queue.shift(),offset=path.match(/^\/t\d+(?:p(\d+))?-/)?.[1]||'0';
      if(seen.has(offset))continue;seen.add(offset);
      const res=await fetch(path,{credentials:'same-origin',cache:'no-store'});
      if(!res.ok||topicId(res.url,location.origin)!==config.registry)throw Error('Registre inaccessible.');
      const page=doc(await res.text());
      if(!page.querySelector('p a[href^="/f110-"]')||offset==='0'&&!page.querySelector('#p3279077 .content')?.textContent.includes('FDFSIGCONFIG1:'))throw Error('Registre non reconnu.');
      for(const post of page.querySelectorAll('.post[id^="p"]')){
        const id=Number(post.id.slice(1));if(!id||expectedPost&&id!==expectedPost)continue;
        if(!post.querySelector('.postprofile a[href="/u'+uid+'"]'))continue;
        if(post.querySelector('.content')?.textContent.includes(marker)){if(hit&&hit!==id)throw Error('Signalement en double.');hit=id;}
      }
      for(const a of page.querySelectorAll('.pagination a[href]')){const u=new URL(a.getAttribute('href'),location.origin);if(topicId(u.href,location.origin)===config.registry)queue.push(u.pathname);}
    }
    if(member()!==uid||!hit)throw Error('Envoi non confirmé dans le registre ; aucun renvoi automatique.');
    return {post:hit};
  }
  // Copie personnelle : le compte connecté reste le véritable expéditeur.
  async function sendCopy(r,comment,uid){
    if(!uid||member()!==uid)throw Error('Session non autorisée.');
    const name=String(root._userdata?.username||'').trim();if(!name)throw Error('Identité non confirmée.');const href='/privmsg?mode=post&u='+uid;
    const response=await fetch(href,{credentials:'same-origin',cache:'no-store',redirect:'follow'});
    const url=new URL(response.url);
    if(!response.ok||url.origin!==location.origin||url.pathname!=='/privmsg'||url.searchParams.get('mode')!=='post'||url.searchParams.get('u')!==String(uid))throw Error('Formulaire de copie inaccessible.');
    const page=doc(await response.text());
    const f=[...page.forms].find(f=>{try{return new URL(f.getAttribute('action'),location.origin).origin===location.origin&&new URL(f.getAttribute('action'),location.origin).pathname==='/privmsg'&&f.method.toLowerCase()==='post'&&f.querySelector('[name=mode]')?.value==='post'&&f.querySelector('textarea[name=message]')&&f.querySelector('[name=post]:not([disabled])');}catch{return false;}});
    if(!f)throw Error('Formulaire de copie indisponible.');
    const users=[...f.querySelectorAll('[name="username[]"],[name=username]')].filter(e=>!e.disabled);
    if(users.length!==1||users[0].value.trim()!==name||member()!==uid)throw Error('Destinataire personnel non confirmé.');
    const params=new URLSearchParams(new FormData(f));
    for(const k of ['username','username[]','userfriend','usergroup','preview','save','draft','delete','add_username','post_icon','attach_sig','disable_bbcode','notify'])params.delete(k);
    params.append(users[0].name,users[0].value);
    const safe=v=>String(v||'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/@/g,'＠');
    const date=new Date().toLocaleString('fr-FR',{timeZone:'Europe/Paris'});
    params.set('subject','Confirmation de votre signalement');
    params.set('message',['Bonjour '+safe(name)+',','','Votre signalement a bien été transmis à l’équipe du Forum des Forums. Voici votre copie personnelle.','','[b]Sujet :[/b] [url=https://forum.forumactif.com/t'+r.topic+'-]'+safe(r.title)+'[/url]','[b]Motif :[/b] '+safe(reasonLabel(r)),'[b]Commentaire :[/b] '+safe(comment),'[b]Date :[/b] '+date,'','Merci pour votre contribution.'].join('\n'));
    params.set('post',f.querySelector('[name=post]').value||'Envoyer');params.set('disable_html','1');params.set('disable_smilies','1');
    if(member()!==uid)throw Error('Session modifiée.');const res=await fetch('/privmsg',{method:'POST',credentials:'same-origin',body:params,redirect:'follow'});
    if(!res.ok||new URL(res.url).origin!==location.origin)throw Error('Copie non confirmée.');
    const result=doc(await res.text());const msg=(result.querySelector('#main-content')?.textContent||result.body?.textContent||'').replace(/\s+/g,' ');
    if(!/votre message (?:privé )?(?:a bien été|a été) (?:envoyé|posté|enregistré)(?: avec succès)?|message (?:privé )?envoyé avec succès/i.test(msg))throw Error('Copie non confirmée.');
  }
  async function locked(key,fn){
    if(!navigator.locks)throw Error('Verrouillage indisponible sur ce navigateur.');
    return navigator.locks.request(key,{ifAvailable:true},lock=>{if(!lock)throw Error('Un envoi est déjà en cours.');return fn();});
  }
  Object.assign(api,{member,doc,getForm,submit,locked});
  root.FDFSignalementsMemberPilot=Object.freeze(api);
  async function mount(){
    const t=topicId(location.href,location.origin),uid=member(),heading=(document.querySelector('h1.page-title') || Array.from(document.querySelectorAll('h1')).find(h=>h.getClientRects().length));
    if(!uid||!t||[config.registry,388679,401522,414318].includes(t)||!heading||document.getElementById('fdfsig-open'))return;
    const forumId=()=>{for(const selector of ['.sub-header-path a.nav','.pathname-box a.nav','.breadcrumbs a.nav','a.nav[href^="/f"]','p a[href^="/f"]']){const links=[...document.querySelectorAll(selector)].map(a=>Number(a.getAttribute('href')?.match(/^\/f(\d+)-/)?.[1])).filter(Boolean);if(links.length)return links.at(-1);}return 0;};
    const forum=forumId(),policy=policyFor(forum);if(!policy.enabled||!policy.reasons.length||member()!==uid)return;
    const type=[8,14].includes(forum)?'tutorial':'archive';
    const noun=forum===14?'tutoriel':forum===8?'astuce':'sujet';
    const panelTitle=forum===8?'Signaler cette astuce':'Signaler ce '+noun;
    const warning='<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg>';
    const button=document.createElement('button');button.type='button';button.id='fdfsig-open';button.title='Signaler le sujet';
    button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','fdfsig-dialog');
    button.innerHTML=warning+'<span>Signaler le sujet</span>';
    button.style.cssText='all:unset;display:flex;align-items:center;gap:6px;float:right;position:relative;margin:2px;padding:6px 9px;border:0;border-radius:3px;background:#3399cc;color:#fff;font:400 18px/normal "Noto Sans",Verdana,Arial,Helvetica,sans-serif;cursor:pointer;box-sizing:border-box;height:38px;text-decoration:none';
    const original=document.querySelector('#sigmod');
    if(original){
      const st=getComputedStyle(original),link=getComputedStyle(original.querySelector('.sigLink')||original);
      for(const k of ['backgroundColor','borderRadius','margin','padding'])button.style[k]=st[k];
      for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','color','textDecoration'])button.style[k]=link[k];
      button.style.height=original.getBoundingClientRect().height+'px';original.after(button);
    }else heading.before(button);
    const css=document.createElement('style');css.textContent=`
      #fdfsig-open:focus-visible{outline:2px solid #2d3134;outline-offset:2px}
      #fdfsig-open,#fdfsig-open span,#fdfsig-open:hover span{text-decoration:none!important} #fdfsig-open>svg{width:20px!important;height:20px!important;flex:0 0 20px;display:block;stroke:currentColor!important;stroke-width:2.5}
      #fdfsig-dialog[hidden]{display:none!important}
      #fdfsig-dialog{position:fixed;z-index:10001;width:350px;max-width:calc(100vw - 20px);max-height:calc(100vh - 70px);overflow:auto;border:1px solid #d5d5d5;border-radius:3px;background:#fff;color:#2d3134;box-shadow:0 4px 16px #0003;box-sizing:border-box;font:400 13px/1.5 "Noto Sans",Verdana,Arial,sans-serif;text-align:left}
      #fdfsig-dialog *{box-sizing:border-box}
      #fdfsig-dialog .sig-head{display:flex;align-items:center;gap:8px;background:#359fcd;color:white;padding:10px 12px;font-size:15px;font-weight:600}
      #fdfsig-dialog .sig-head button{all:unset;box-sizing:border-box;display:grid;place-items:center;flex:none;width:26px;height:26px;cursor:pointer;color:white;font-size:22px;line-height:1;margin-left:auto;border-radius:3px} #fdfsig-dialog .sig-head button:hover,#fdfsig-dialog .sig-head button:focus-visible{background:#e64832;color:#fff;outline:none!important;box-shadow:none!important}
      #fdfsig-dialog form{margin:0;padding:12px}
      #fdfsig-dialog [data-title]{margin:0 0 12px;font-weight:600;overflow-wrap:anywhere}
      #fdfsig-dialog label{display:block;font-weight:600;margin:0 0 10px;color:inherit}
      #fdfsig-dialog select,#fdfsig-dialog textarea{display:block;width:100%;margin:4px 0 0;padding:7px 8px;border:1px solid #d5d5d5;border-radius:2px;font:inherit;font-weight:400;background:#fff;color:#2d3134;min-height:32px}
      #fdfsig-dialog textarea{resize:vertical;min-height:76px}
      #fdfsig-dialog .sig-help{font-size:11px;color:#62676a;margin:0 0 10px}
      #fdfsig-dialog [role=status]{font-size:12px;color:#a52a20;min-height:0;margin:0;overflow-wrap:anywhere}
      #fdfsig-dialog [role=status]:not(:empty){margin:0 0 10px}
      #fdfsig-dialog .sig-actions{display:flex;justify-content:flex-end;gap:8px}
      #fdfsig-dialog .sig-actions button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:7px 10px;border-radius:3px;color:#fff;font:600 13px/1.3 "Noto Sans",Verdana,Arial,sans-serif;background:#e64832}
      #fdfsig-dialog .sig-actions button[type=submit]{background:#71be47;color:#fff}
      #fdfsig-dialog .sig-actions button:hover{filter:brightness(.93)}
      #fdfsig-dialog button:disabled{opacity:.6;cursor:wait}
      #fdfsig-dialog :focus{outline:none!important;box-shadow:none!important} #fdfsig-dialog select:focus,#fdfsig-dialog textarea:focus{border-color:#a6a6a6!important} #fdfsig-dialog.sig-dark select:focus,#fdfsig-dialog.sig-dark textarea:focus{border-color:#92999f!important} #fdfsig-dialog .sig-actions button:focus-visible{filter:brightness(.85)}
      #fdfsig-dialog.sig-dark{background:#2d3134;color:#f2f2f2;border-color:#51585d}
      #fdfsig-dialog.sig-dark select,#fdfsig-dialog.sig-dark textarea{background:#23272a;color:#f2f2f2;border-color:#596269}
      #fdfsig-dialog.sig-dark .sig-help{color:#d5d5d5}#fdfsig-dialog.sig-dark [role=status]{color:#ffb3a8}
      #fdfsig-toast{position:fixed;z-index:10002;top:60px;right:12px;width:350px;max-width:calc(100vw - 24px);background:#71be47;color:#fff!important;padding:12px 14px;border-radius:3px;box-shadow:0 4px 16px #0003;font:600 13px/1.5 "Noto Sans",Verdana,Arial,sans-serif}
      #fdfsig-toast.sig-copy-error{background:#e5ad1c;color:#2d3134!important}
      #fdfsig-toast button{all:unset;float:right;cursor:pointer;font-size:20px;line-height:1;margin-left:10px}
    `;document.head.append(css);
    const dialog=document.createElement('section');dialog.id='fdfsig-dialog';dialog.hidden=true;dialog.setAttribute('role','region');dialog.setAttribute('aria-labelledby','fdfsig-heading');
    dialog.innerHTML='<header class="sig-head">'+warning+'<span id="fdfsig-heading"></span><button type="button" data-close aria-label="Fermer">×</button></header><form><p data-title></p><label>Motif du signalement<select name="reason" required><option value="">Sélectionner un motif</option></select></label><label>Commentaire<textarea name="comment" required maxlength="1480" rows="3" placeholder="Précisez le motif de votre signalement…"></textarea></label><p class="sig-help">Votre signalement sera transmis à l’équipe du Forum des Forums. Une copie par message privé vous sera adressée si possible.</p><p role="status" aria-live="polite"></p><div class="sig-actions"><button type="button" data-close><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg> Annuler</button><button type="submit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 7 17M22 2l-5 20-10-5-5-10 20-5Z"/></svg> Envoyer</button></div></form>';
    const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=form.querySelector('button[type=submit]');
    dialog.querySelector('#fdfsig-heading').textContent=panelTitle;
    dialog.querySelector('[data-title]').textContent=heading.textContent.trim();
    const reasonSet=policy.reasons.map(r=>r.id);
    for(const r of policy.reasons)form.elements.reason.add(new Option(r.label,r.id));
    document.body.append(dialog);
    function position(){if(dialog.hidden)return;const rect=button.getBoundingClientRect();const width=dialog.offsetWidth;const top=Math.max(52,Math.min(rect.bottom+5,window.innerHeight-180));dialog.style.left=Math.max(10,Math.min(rect.left,window.innerWidth-width-10))+'px';dialog.style.top=top+'px';dialog.style.maxHeight=Math.max(126,window.innerHeight-top-10)+'px';}
    function close(){dialog.hidden=true;button.setAttribute('aria-expanded','false');}
    function toast(text,warning=false){
      document.querySelector('#fdfsig-toast')?.remove();const el=document.createElement('div');el.id='fdfsig-toast';el.setAttribute('role','status');if(warning)el.className='sig-copy-error';
      const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Fermer');x.onclick=()=>el.remove();el.append(x,document.createTextNode(text));document.body.append(el);setTimeout(()=>el.remove(),warning?13000:8000);
    }
    button.onclick=()=>{if(!dialog.hidden){if(!send.disabled)close();return;}const bg=getComputedStyle(heading.closest('#main-content')||document.body).backgroundColor.match(/[\d.]+/g)?.map(Number);const dark=bg&&bg.length>=3&&(!bg[3]&&bg.length===4?false:bg[0]*.299+bg[1]*.587+bg[2]*.114<100);dialog.classList.toggle('sig-dark',!!dark||document.documentElement.classList.contains('darkmode')||document.body.classList.contains('darkmode'));dialog.hidden=false;button.setAttribute('aria-expanded','true');position();form.elements.reason.focus({preventScroll:true});};
    for(const btn of dialog.querySelectorAll('[data-close]'))btn.onclick=()=>{if(!send.disabled){close();button.focus({preventScroll:true});}};
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape'&&!send.disabled){close();button.focus({preventScroll:true});}});
    window.addEventListener('scroll',position,{passive:true});window.addEventListener('resize',position);
    form.onsubmit=async e=>{
      e.preventDefault();if(send.disabled)return;send.disabled=true;
      if(forumId()!==forum||member()!==uid){status.textContent='Rubrique ou session non autorisée.';send.disabled=false;return;}
      const reason=form.elements.reason.value,comment=tidy(form.elements.comment.value,1480);
      if(!comment||!reasonSet.includes(reason)){status.textContent='Merci de préciser le motif.';send.disabled=false;return;}
      const key='FDFSIG390845:'+uid+':'+t+':'+reason;
      try{
        await locked('FDFSIG390845:'+uid,async()=>{
          if(member()!==uid)throw Error('Session modifiée.');
          const selected=policyFor(forum).reasons.find(r=>r.id===reason);if(!selected||forumId()!==forum)throw Error('Motif ou forum non autorisé.');
          let previous=JSON.parse(localStorage.getItem(key)||'null');
          if(previous?.state==='pending')throw Error('Une tentative précédente reste à vérifier par le staff. Référence : '+previous.id);
          if(previous?.state==='confirmed'&&Date.now()-previous.at<86400000)throw Error('Ce motif a déjà été signalé aujourd’hui. Référence : '+previous.id);
          const r={v:1,id:crypto.randomUUID(),topic:t,type:type,forum,reason,reasonText:selected.label,title:tidy(heading.textContent,150),comment};
          const body=message(r);status.textContent='Vérification du formulaire…';
          const prepared=await getForm();
          if(member()!==uid)throw Error('Session modifiée.');
          localStorage.setItem(key,JSON.stringify({state:'pending',id:r.id,at:Date.now()}));
          status.textContent='Envoi en cours…';
          let nativeReceipt;try{nativeReceipt=await submit(prepared,body);}catch(e){if(!isStaff())throw e;console.warn('[Signalements pilote] Confirmation native incertaine',e);}
          const receipt=isStaff()?await verifyRegistry(body.match(/FDFSIG2:[a-f0-9]+/)[0],nativeReceipt?.post,uid):nativeReceipt;
          if(receipt.post&&isStaff())try{window.FDFModNotifications?.notifySignal(receipt.post);}catch(e){console.warn('[Signalements pilote] Notification locale indisponible',e);}
          const confirmed={state:'confirmed',id:r.id,at:Date.now(),post:receipt.post,copy:'pending'};
          localStorage.setItem(key,JSON.stringify(confirmed));
          form.reset();status.textContent='';close();
          toast('Signalement enregistré. Votre signalement a bien été transmis à l’équipe.');
          try{
            await sendCopy(r,comment,uid);
            confirmed.copy='confirmed';
            toast('Signalement enregistré. Une copie vous a été envoyée par message privé.');
          }catch(e){
            confirmed.copy='unconfirmed';
            console.warn('[Signalements pilote] Copie MP non confirmée',e);
            toast('Signalement enregistré. La copie par message privé n’a pas été confirmée. Ne renvoyez pas le signalement.',true);
          }
          try{localStorage.setItem(key,JSON.stringify(confirmed));}catch(e){console.warn('[Signalements pilote] État de la copie non conservé',e);}
        });
      }catch(err){status.textContent=err.message||'La confirmation est incertaine ; contactez le staff.';}
      finally{send.disabled=false;}
    };
  }
  const boot=()=>mount().catch(e=>console.warn('[Signalements pilote]',e));if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window==='undefined'?globalThis:window);

