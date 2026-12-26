/* FdF V2027 — BROUILLON FdF pour Luzz — désactivé tant que FDFPublicSignalsEnabled !== true. */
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
    const safe=v=>String(v||'').replace(/\[/g,'［').replace(/\]/g,'］').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/@/g,'＠').replace(/FDFSIG(?:STATE)?[12]:/g,'Référence technique :');return '[b]Signalement FdF V2027[/b]\n[b]Sujet :[/b] [url=https://forum.forumactif.com/t'+r.topic+'-]'+safe(r.title)+'[/url]\n[b]Motif :[/b] '+reasons[r.reason]+'\n[b]Commentaire :[/b] '+safe(r.comment)+'\n[b]Statut :[/b] En attente\n[size=1][color=transparent]FDFSIG2:'+encode({...r,v:2,history:[]})+'[/color][/size]';
  }
  const api={config,reasons,topicId,encode,decode,valid,message};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.origin!=='https://'+config.host||root.FDFPublicSignalsEnabled!==true||root.FDFSignalements||root.top!==root)return;
  const member=()=>{const id=Number(root._userdata?.user_id);return Number.isSafeInteger(id)&&id>0?id:0;};
  const doc=html=>new DOMParser().parseFromString(html,'text/html');
  async function getForm(){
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
  async function locked(key,fn){
    if(!navigator.locks)throw Error('Verrouillage indisponible sur ce navigateur.');
    return navigator.locks.request(key,{ifAvailable:true},lock=>{if(!lock)throw Error('Un envoi est déjà en cours.');return fn();});
  }
  Object.assign(api,{member,doc,getForm,submit,locked});
  root.FDFSignalements=Object.freeze(api);
  function mount(){
    const t=topicId(location.href,location.origin),uid=member(),heading=(document.querySelector('h1.page-title') || Array.from(document.querySelectorAll('h1')).find(h=>h.getClientRects().length));
    if(!uid||!t||t===config.registry||!heading||document.getElementById('fdfsig-open'))return;
    // Liste publique issue de Gestion des archives (snapshot du 26/12/2026).
    // Exclut les archives internes staff f21, f93 et f94. Luzz doit maintenir cette liste côté public.
    const allowedForums=new Set([8,14,18,33,76,101,102,103,104]);
    const forumId=()=>{const links=[...document.querySelectorAll('p a[href^="/f"]')].map(a=>Number(a.getAttribute('href').match(/^\/f(\d+)-/)?.[1])).filter(Boolean);return links.at(-1)||0;};
    const forum=forumId();if(!allowedForums.has(forum))return;
    const type=[8,14].includes(forum)?'tutorial':'archive';
    const button=document.createElement('button');button.type='button';button.id='fdfsig-open';button.textContent='⚑ Signaler ce sujet (test)';
    button.className='button';button.style.cssText='margin:8px 0;padding:9px 14px;cursor:pointer';heading.after(button);
    const dialog=document.createElement('dialog');dialog.id='fdfsig-dialog';
    dialog.style.cssText='max-width:min(520px,92vw);width:100%;border:1px solid #9ba8b5;border-radius:12px;padding:24px;color:CanvasText;background:Canvas;box-shadow:0 12px 45px #0005';
    dialog.innerHTML='<form><h2 style="margin:0 0 16px">Signaler ce sujet</h2><p data-title></p><label>Type de signalement<select name="type" style="display:block;width:100%;margin:8px 0 16px"><option value="tutorial">Tutoriel / astuce</option><option value="archive">Sujet d’archive</option></select></label><label>Motif<select name="reason" required style="display:block;width:100%;margin:8px 0 16px"><option value="">Sélectionner un motif</option></select></label><label>Commentaire<textarea name="comment" required maxlength="1500" rows="5" style="display:block;width:100%;margin:8px 0 16px;box-sizing:border-box"></textarea></label><p>Ce signalement de test sera transmis au registre de l’équipe. Utilisez uniquement des données fictives.</p><p role="status" aria-live="polite"></p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" data-close>Annuler</button><button type="submit" class="button">Envoyer</button></div></form>';
    const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=form.querySelector('button[type=submit]');
    dialog.querySelector('[data-title]').textContent=heading.textContent.trim();
    form.elements.type.value=type;form.elements.type.disabled=true;const reasonSet=type==='tutorial'?['obsolete_tip','obsolete','duplicate','other']:['title','obsolete','useless','duplicate','wrong_section','other'];for(const id of reasonSet)form.elements.reason.add(new Option(reasons[id],id));
    document.body.append(dialog);
    button.onclick=()=>{status.textContent='';dialog.showModal();};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    form.onsubmit=async e=>{
      e.preventDefault();if(send.disabled)return;send.disabled=true;
      if(!allowedForums.has(forumId())||forumId()!==forum||member()!==uid){status.textContent='Rubrique ou session non autorisée.';send.disabled=false;return;}
      const reason=form.elements.reason.value,comment=tidy(form.elements.comment.value,1500);
      if(!comment||!reasonSet.includes(reason)){status.textContent='Merci de préciser le motif.';send.disabled=false;return;}
      const key='FDFSIG1:'+uid+':'+t+':'+reason;
      try{
        await locked('FDFSIG1:'+uid,async()=>{
          if(member()!==uid)throw Error('Session modifiée.');
          let previous=JSON.parse(localStorage.getItem(key)||'null');
          if(previous?.state==='pending')throw Error('Une tentative précédente reste à vérifier par le staff. Référence : '+previous.id);
          if(previous?.state==='confirmed'&&Date.now()-previous.at<86400000)throw Error('Ce motif a déjà été signalé aujourd’hui. Référence : '+previous.id);
          const r={v:1,id:crypto.randomUUID(),topic:t,type:type,reason,title:tidy(heading.textContent,150),comment};
          const body=message(r);status.textContent='Vérification du formulaire…';
          const prepared=await getForm();
          if(member()!==uid)throw Error('Session modifiée.');
          localStorage.setItem(key,JSON.stringify({state:'pending',id:r.id,at:Date.now()}));
          status.textContent='Envoi en cours…';
          const receipt=await submit(prepared,body);
          localStorage.setItem(key,JSON.stringify({state:'confirmed',id:r.id,at:Date.now(),post:receipt.post}));
          status.textContent='Signalement enregistré. Référence : '+r.id;
          form.reset();form.elements.type.value=type;
        });
      }catch(err){status.textContent=err.message||'La confirmation est incertaine ; contactez le staff.';}
      finally{send.disabled=false;}
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})(typeof window==='undefined'?globalThis:window);
