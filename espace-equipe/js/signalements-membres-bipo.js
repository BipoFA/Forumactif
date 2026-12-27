/* FdF V2027 — PILOTE FdF — exclusivement Bipo (112158). */
(function(root){
  'use strict';
  const config=Object.freeze({host:'forum.forumactif.com',registry:414318,forum:110,staff:[112158]});
  const reasons=Object.freeze({
    title:'Titre inexplicite',obsolete:'Sujet obsolète',useless:'Sujet sans utilité',
    duplicate:'Sujet doublon',wrong_section:'Mauvaise section d’archive',obsolete_tip:'Astuce obsolète',
    rule:'Non-respect du règlement',other:'Autre motif'
  });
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
      ['tutorial','archive'].includes(r.type)&&Object.hasOwn(reasons,r.reason)&&
      typeof r.title==='string'&&r.title.length<=150&&typeof r.comment==='string'&&r.comment.length<=1500;
  }
  function message(r){
    if(!valid(r))throw Error('Signalement invalide.');
    // Le contenu utilisateur est encodé pour empêcher toute injection de BBCode/HTML.
    const safe=v=>String(v||'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/@/g,'＠').replace(/FDFSIG(?:STATE)?[12]:/g,'Référence technique :');return '[b]Signalement FdF V2027 — TEST PILOTE BIPO[/b]\n[b]Sujet :[/b] [url=https://forum.forumactif.com/t'+r.topic+'-]'+safe(r.title)+'[/url]\n[b]Motif :[/b] '+reasons[r.reason]+'\n[b]Commentaire :[/b] '+safe(r.comment)+'\n[b]Statut :[/b] En attente\n[size=1][color=transparent]FDFSIG2:'+encode({...r,v:2,history:[]})+'[/color][/size]';
  }
  const api={config,reasons,topicId,encode,decode,valid,message};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.origin!=='https://'+config.host||Number(root._userdata?.user_id)!==112158||root.FDFSignalementsMemberPilot||root.top!==root)return;
  const member=()=>{const id=Number(root._userdata?.user_id);return id===112158?id:0;};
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
    if(!success||!link)throw Error('Envoi non confirmé : aucun renvoi automatique.');
    return {post:Number(new URL(link.getAttribute('href'),location.origin).hash.replace(/\D/g,''))};
  }
  async function verifyRegistry(marker,expectedPost){
    const queue=['/t'+config.registry+'-'],seen=new Set();let hit=null;
    while(queue.length && seen.size<100){
      const path=queue.shift(),offset=path.match(/^\/t\d+(?:p(\d+))?-/)?.[1]||'0';
      if(seen.has(offset))continue;seen.add(offset);
      const res=await fetch(path,{credentials:'same-origin',cache:'no-store'});
      if(!res.ok||topicId(res.url,location.origin)!==config.registry)throw Error('Registre inaccessible.');
      const page=doc(await res.text());
      if(!page.querySelector('p a[href^="/f110-"]')||offset==='0'&&!page.querySelector('#p3445526 .content')?.textContent.includes('Registre technique expérimental V2027'))throw Error('Registre non reconnu.');
      for(const post of page.querySelectorAll('.post[id^="p"]')){
        const id=Number(post.id.slice(1));if(!id||expectedPost&&id!==expectedPost)continue;
        if(!post.querySelector('.postprofile a[href="/u112158"]'))continue;
        if(post.querySelector('.content')?.textContent.includes(marker)){if(hit&&hit!==id)throw Error('Signalement en double.');hit=id;}
      }
      for(const a of page.querySelectorAll('.pagination a[href]')){const u=new URL(a.getAttribute('href'),location.origin);if(topicId(u.href,location.origin)===config.registry)queue.push(u.pathname);}
    }
    if(!hit)throw Error('Envoi non confirmé dans le registre ; aucun renvoi automatique.');
    return {post:hit};
  }
  async function locked(key,fn){
    if(!navigator.locks)throw Error('Verrouillage indisponible sur ce navigateur.');
    return navigator.locks.request(key,{ifAvailable:true},lock=>{if(!lock)throw Error('Un envoi est déjà en cours.');return fn();});
  }
  Object.assign(api,{member,doc,getForm,submit,locked});
  root.FDFSignalementsMemberPilot=Object.freeze(api);
  async function mount(){
    const t=topicId(location.href,location.origin),uid=member(),heading=(document.querySelector('h1.page-title') || Array.from(document.querySelectorAll('h1')).find(h=>h.getClientRects().length));
    if(!uid||!t||t===config.registry||!heading||document.getElementById('fdfsig-open'))return;
    // Liste publique issue de Gestion des archives (snapshot du 26/12/2026).
    // Exclut les archives internes staff f21, f93 et f94. Luzz doit maintenir cette liste côté public.
    const allowedForums=new Set([8,14]);
    const forumId=()=>{for(const selector of ['.sub-header-path a.nav','.pathname-box a.nav','.breadcrumbs a.nav','a.nav[href^="/f"]','p a[href^="/f"]']){const links=[...document.querySelectorAll(selector)].map(a=>Number(a.getAttribute('href')?.match(/^\/f(\d+)-/)?.[1])).filter(Boolean);if(links.length)return links.at(-1);}return 0;};
    const forum=forumId();if(![8,14].includes(forum)){try{const archiveData=await root.FATeamArchives.read();for(const m of archiveData.mappings)if([18,33,76,101,102,103,104].includes(m.archive))allowedForums.add(m.archive);}catch{return;}}if(!allowedForums.has(forum)||!member())return;
    const type=[8,14].includes(forum)?'tutorial':'archive';
    const button=document.createElement('button');button.type='button';button.id='fdfsig-open';button.title='Nouveau formulaire de signalement — test Bipo';
    button.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg><span>Signaler le sujet</span>';
    button.style.cssText='display:inline-flex;align-items:center;gap:7px;float:right;position:relative;margin:2px;padding:6px 9px;border:0;border-radius:3px;background:#3399cc;color:#fff;font:400 18px/normal "Noto Sans",Verdana,Arial,Helvetica,sans-serif;cursor:pointer;min-height:38px;box-sizing:border-box';
    const original=document.querySelector('#sigmod');if(original){const st=getComputedStyle(original);for(const k of ['backgroundColor','borderRadius','margin','padding','fontFamily','fontSize','fontWeight','color'])button.style[k]=st[k];original.after(button);}else heading.before(button);
    const dialog=document.createElement('dialog');dialog.id='fdfsig-dialog';
    dialog.style.cssText='max-width:min(520px,92vw);width:100%;border:1px solid #9ba8b5;border-radius:12px;padding:24px;color:CanvasText;background:Canvas;box-shadow:0 12px 45px #0005';
    dialog.innerHTML='<form><h2 style="margin:0 0 16px">Signaler ce sujet</h2><p data-title></p><label>Type de signalement<select name="type" style="display:block;width:100%;margin:8px 0 16px"><option value="tutorial">Tutoriel / astuce</option><option value="archive">Sujet d’archive</option></select></label><label>Motif<select name="reason" required style="display:block;width:100%;margin:8px 0 16px"><option value="">Sélectionner un motif</option></select></label><label>Commentaire<textarea name="comment" required maxlength="1480" rows="5" style="display:block;width:100%;margin:8px 0 16px;box-sizing:border-box"></textarea></label><p>Ce signalement de test sera transmis au registre de l’équipe. Utilisez uniquement des données fictives.</p><p role="status" aria-live="polite"></p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" data-close>Annuler</button><button type="submit" class="button">Envoyer</button></div></form>';
    const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=form.querySelector('button[type=submit]');
    dialog.querySelector('[data-title]').textContent=heading.textContent.trim();
    form.elements.type.value=type;form.elements.type.disabled=true;const reasonSet=type==='tutorial'?['obsolete_tip','obsolete','duplicate','other']:['title','obsolete','useless','duplicate','wrong_section','other'];for(const id of reasonSet)form.elements.reason.add(new Option(reasons[id],id));
    document.body.append(dialog);
    button.onclick=()=>{status.textContent='';dialog.showModal();};
    dialog.querySelector('[data-close]').onclick=()=>{if(!send.disabled)dialog.close();};
    dialog.addEventListener('cancel',e=>{if(send.disabled)e.preventDefault();});
    send.style.cssText='background:#25834d;color:white;border:0;border-radius:5px;padding:9px 16px;cursor:pointer';
    form.onsubmit=async e=>{
      e.preventDefault();if(send.disabled)return;send.disabled=true;
      if(!allowedForums.has(forumId())||forumId()!==forum||member()!==uid){status.textContent='Rubrique ou session non autorisée.';send.disabled=false;return;}
      const reason=form.elements.reason.value,comment=tidy(form.elements.comment.value,1480);
      if(!comment||!reasonSet.includes(reason)){status.textContent='Merci de préciser le motif.';send.disabled=false;return;}
      const key='FDFSIG1:'+uid+':'+t+':'+reason;
      try{
        await locked('FDFSIG1:'+uid,async()=>{
          if(member()!==uid)throw Error('Session modifiée.');
          let previous=JSON.parse(localStorage.getItem(key)||'null');
          if(previous?.state==='pending')throw Error('Une tentative précédente reste à vérifier par le staff. Référence : '+previous.id);
          if(previous?.state==='confirmed'&&Date.now()-previous.at<86400000)throw Error('Ce motif a déjà été signalé aujourd’hui. Référence : '+previous.id);
          const r={v:1,id:crypto.randomUUID(),topic:t,type:type,reason,title:tidy(heading.textContent,150),comment:'[TEST PILOTE BIPO] '+comment};
          const body=message(r);status.textContent='Vérification du formulaire…';
          const prepared=await getForm();
          if(member()!==uid)throw Error('Session modifiée.');
          localStorage.setItem(key,JSON.stringify({state:'pending',id:r.id,at:Date.now()}));
          status.textContent='Envoi en cours…';
          let nativeReceipt;try{nativeReceipt=await submit(prepared,body);}catch(e){console.warn('[Signalements pilote] Confirmation native incertaine',e);}
          const receipt=await verifyRegistry(body.match(/FDFSIG2:[a-f0-9]+/)[0],nativeReceipt?.post);
          localStorage.setItem(key,JSON.stringify({state:'confirmed',id:r.id,at:Date.now(),post:receipt.post}));
          status.textContent='Signalement enregistré. Référence : '+r.id;
          form.reset();form.elements.type.value=type;
        });
      }catch(err){status.textContent=err.message||'La confirmation est incertaine ; contactez le staff.';}
      finally{send.disabled=false;}
    };
  }
  const boot=()=>mount().catch(e=>console.warn('[Signalements pilote]',e));if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window==='undefined'?globalThis:window);
