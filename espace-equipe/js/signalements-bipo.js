/* FdF V2027 — pilote FdF réservé à Bipo (112158). */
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
      ['support','tutorial','archive','other'].includes(r.type)&&Object.hasOwn(reasons,r.reason)&&
      typeof r.title==='string'&&r.title.length<=150&&typeof r.comment==='string'&&r.comment.length<=1500;
  }
  function message(r){
    if(!valid(r))throw Error('Signalement invalide.');
    // Le contenu utilisateur est encodé pour empêcher toute injection de BBCode/HTML.
    return '[b]Signalement FdF V2027 — '+reasons[r.reason]+'[/b]\nSujet : [url=/t'+r.topic+'-]Consulter le sujet[/url]\nRéférence : '+r.id+'\nFDFSIG1:'+encode(r);
  }
  const api={config,reasons,topicId,encode,decode,valid,message};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.hostname!==config.host||location.protocol!=='https:'||root.FDFSignalements||root.top!==root||Number(root._userdata?.user_id)!==112158)return;
  const member=()=>{const id=Number(root._userdata?.user_id);return Number.isSafeInteger(id)&&id===112158?id:0;};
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
    fields.set('notify','0');fields.set('attach_sig','0');fields.set('disable_html','1');fields.set('disable_smilies','1');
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
  async function locked(key,fn){
    if(!navigator.locks)throw Error('Verrouillage indisponible sur ce navigateur.');
    return navigator.locks.request(key,{ifAvailable:true},lock=>{if(!lock)throw Error('Un envoi est déjà en cours.');return fn();});
  }
  Object.assign(api,{member,doc,getForm,submit,locked});
  root.FDFSignalements=Object.freeze(api);
  function mount(){
    const t=topicId(location.href,location.origin),uid=member(),heading=(document.querySelector('h1.page-title') || Array.from(document.querySelectorAll('h1')).find(h=>h.getClientRects().length));
    if(!uid||!t||t===config.registry||!heading||document.getElementById('fdfsig-open'))return;
    const forumLinks=[...document.querySelectorAll('p a[href^="/f"]')].map(a=>Number(a.getAttribute('href').match(/^\/f(\d+)-/)?.[1])).filter(Boolean);
    const forum=forumLinks[forumLinks.length-1]||0;
    if(!forum||forum===110)return;
    const type=[101,102,103,104,76,18,115,116,9,11,33].includes(forum)?'archive':[8,14,91].includes(forum)?'tutorial':[71,74,72,79,7,75,12,53,63,19].includes(forum)?'support':'other';
    const button=document.createElement('button');button.type='button';button.id='fdfsig-open';button.textContent='⚑ Signaler ce sujet (test)';
    button.className='button';button.style.cssText='margin:8px 0;padding:9px 14px;cursor:pointer';heading.after(button);
    const dialog=document.createElement('dialog');dialog.id='fdfsig-dialog';
    dialog.style.cssText='max-width:min(520px,92vw);width:100%;border:1px solid #9ba8b5;border-radius:12px;padding:24px;color:CanvasText;background:Canvas;box-shadow:0 12px 45px #0005';
    dialog.innerHTML='<form><h2 style="margin:0 0 16px">Signaler ce sujet</h2><p data-title></p><label>Type de signalement<select name="type" style="display:block;width:100%;margin:8px 0 16px"><option value="support">Entraide</option><option value="tutorial">Tutoriel / astuce</option><option value="archive">Archive</option><option value="other">Autre sujet</option></select></label><label>Motif<select name="reason" required style="display:block;width:100%;margin:8px 0 16px"><option value="">Sélectionner un motif</option></select></label><label>Commentaire<textarea name="comment" required maxlength="1500" rows="5" style="display:block;width:100%;margin:8px 0 16px;box-sizing:border-box"></textarea></label><p>Ce signalement de test sera transmis au registre de l’équipe. Utilisez uniquement des données fictives.</p><p role="status" aria-live="polite"></p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" data-close>Annuler</button><button type="submit" class="button">Envoyer</button></div></form>';
    const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=form.querySelector('button[type=submit]');
    dialog.querySelector('[data-title]').textContent=heading.textContent.trim();
    const contextual={support:['title','duplicate','rule','other'],tutorial:['obsolete_tip','obsolete','duplicate','rule','other'],archive:['title','obsolete','useless','duplicate','wrong_section','rule','other'],other:['title','duplicate','rule','other']};
    const updateReasons=()=>{form.elements.reason.replaceChildren(new Option('Sélectionner un motif',''));for(const id of contextual[form.elements.type.value])form.elements.reason.add(new Option(reasons[id],id));};
    form.elements.type.value=type;form.elements.type.onchange=updateReasons;updateReasons();
    document.body.append(dialog);
    button.onclick=()=>{status.textContent='';dialog.showModal();};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    form.onsubmit=async e=>{
      e.preventDefault();if(send.disabled)return;send.disabled=true;
      const reason=form.elements.reason.value,comment=tidy(form.elements.comment.value,1500);
      if(!comment||!contextual[form.elements.type.value]?.includes(reason)){status.textContent='Merci de préciser le motif.';send.disabled=false;return;}
      const key='FDFSIG1:'+uid+':'+t+':'+reason;
      try{
        await locked('FDFSIG1:'+uid,async()=>{
          if(member()!==uid)throw Error('Session modifiée.');
          let previous=JSON.parse(localStorage.getItem(key)||'null');
          if(previous?.state==='pending')throw Error('Une tentative précédente reste à vérifier par le staff. Référence : '+previous.id);
          if(previous?.state==='confirmed'&&Date.now()-previous.at<86400000)throw Error('Ce motif a déjà été signalé aujourd’hui. Référence : '+previous.id);
          const r={v:1,id:crypto.randomUUID(),topic:t,type:form.elements.type.value,reason,title:tidy(heading.textContent,150),comment};
          const body=message(r);status.textContent='Vérification du formulaire…';
          const prepared=await getForm();
          if(member()!==uid)throw Error('Session modifiée.');
          localStorage.setItem(key,JSON.stringify({state:'pending',id:r.id,at:Date.now()}));
          status.textContent='Envoi en cours…';
          const receipt=await submit(prepared,body);
          localStorage.setItem(key,JSON.stringify({state:'confirmed',id:r.id,at:Date.now(),post:receipt.post}));
          status.textContent='Signalement enregistré. Référence : '+r.id;
          form.reset();form.elements.type.value=type;updateReasons();
        });
      }catch(err){status.textContent=err.message||'La confirmation est incertaine ; contactez le staff.';}
      finally{send.disabled=false;}
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})(typeof window==='undefined'?globalThis:window);

/* FdF V2027 — tableau de bord expérimental FdF — Bipo uniquement. */
(function(){
  'use strict';
  function mount(panel){
    const a=window.FDFSignalements;
    if(!a||location.hostname!==a.config.host||!a.config.staff.includes(a.member())||!panel||panel.dataset.initialized)return;
    panel.dataset.initialized='1';
    panel.style.cssText='padding:24px;color:var(--ink);background:var(--panel);border-radius:12px;';
    panel.innerHTML='<h2>Gestion des signalements</h2><p>Pilote Bipo · registre central · aucune action de modération automatique</p><div style="display:flex;gap:12px;flex-wrap:wrap"><button type="button" class="tr-btn" data-refresh>Actualiser</button><input type="search" data-search aria-label="Rechercher" placeholder="Rechercher un sujet ou un membre"><select data-category aria-label="Catégorie"><option value="">Toutes les catégories</option><option value="support">Entraide</option><option value="tutorial">Tutoriels et astuces</option><option value="archive">Archives</option><option value="other">Autres</option></select><select aria-label="Filtrer par statut"><option value="">Tous les statuts</option><option>En attente</option><option>En cours</option><option>Traité</option><option>Rejeté</option></select></div><p role="status" aria-live="polite"></p><div data-rows></div>';

    const status=panel.querySelector('[role=status]'),rows=panel.querySelector('[data-rows]'),filter=panel.querySelector('select[aria-label="Filtrer par statut"]'),search=panel.querySelector('[data-search]'),category=panel.querySelector('[data-category]'),refresh=panel.querySelector('[data-refresh]');
    const states=['En attente','En cours','Traité','Rejeté'];
    let records=[],ready=false,busy=false;
    const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
    function scan(page){
      const posts=[...page.querySelectorAll('.post[id^="p"]')].map(p=>{
        const body=p.querySelector('.content'),profile=p.querySelector('.postprofile');
        const author=profile?.querySelector('a[href^="/u"]');
        const uid=Number(author?.getAttribute('href')?.match(/^\/u(\d+)$/)?.[1])||0;
        return {post:Number(p.id.slice(1)),uid,name:author?.querySelector('img')?.alt||author?.textContent?.trim()||'Membre '+uid,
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
        if(!page.querySelector('.post a[href*="mode=editpost"]')||!page.querySelector('p a[href^="/f110-"]'))throw Error('Registre ou permission non confirmés.');
        if(offset==='0'&&!page.querySelector('#p3445526 .content')?.textContent.includes('Registre technique expérimental V2027'))throw Error('Registre non reconnu.');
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
        const matches=[...p.text.matchAll(/FDFSIG1:([a-f0-9]+)/g)];
        const decisions=[...p.text.matchAll(/FDFSIGSTATE1:([a-f0-9]+)/g)];
        if(matches.length+decisions.length>1){warnings.push('Message ambigu #'+p.post);continue;}
        try{
          if(matches.length){
            const r=a.decode(matches[0][1]);if(!a.valid(r))throw Error();
            if(p.uid!==112158){warnings.push('Signalement hors pilote #'+p.post);continue;}
            if(reports.has(r.id)){warnings.push('Référence répétée : '+r.id);continue;}
            reports.set(r.id,{...r,...p,state:'En attente',history:[]});
          }else if(decisions.length){
            if(!a.config.staff.includes(p.uid)){warnings.push('Décision sans auteur staff autorisé #'+p.post);continue;}
            const d=a.decode(decisions[0][1]);
            if(d.v!==1||!states.includes(d.state)||typeof d.id!=='string'||typeof d.note!=='string'||d.note.length>1000)throw Error();
            updates.push({...d,...p});
          }
        }catch{warnings.push('Message invalide #'+p.post);}
      }
      for(const d of updates){const r=reports.get(d.id);if(!r||d.post<=r.post){warnings.push('Décision sans signalement valide #'+d.post);continue;}r.state=d.state;r.history.push(d);}
      const list=[...reports.values()].reverse();
      for(const r of list)r.duplicate=list.some(x=>x.id!==r.id&&x.uid===r.uid&&x.topic===r.topic&&x.reason===r.reason);
      return {list,warnings};
    }
    function render(){
      rows.replaceChildren();
      for(const r of records.filter(r=>(!filter.value||r.state===filter.value)&&(!category.value||r.type===category.value)&&(!search.value||[r.title,r.name,r.comment,r.topic,a.reasons[r.reason]].join(' ').toLowerCase().includes(search.value.toLowerCase())))){
        const card=el('article','');card.style.cssText='border-top:1px solid #9ba8b5;padding:14px 0';
        card.append(el('strong',a.reasons[r.reason]+' · '+r.state+(r.duplicate?' · doublon possible':'')));
        const link=el('a',r.title||'Sujet '+r.topic);link.href='/t'+r.topic+'-';link.target='_blank';link.rel='noopener';link.style.display='block';card.append(link);
        card.append(el('p',({archive:'Archive',support:'Entraide',tutorial:'Tutoriel / astuce',other:'Autre sujet'})[r.type]),el('p',r.comment),el('p','Par '+r.name+' (ID '+r.uid+') · '+(r.date||'message #'+r.post)+' · '+r.id));
        const source=el('a','Message dans le registre');source.href='/t'+a.config.registry+'-#'+r.post;card.append(source);
        if(r.history.length){const h=el('details','');h.append(el('summary','Historique ('+r.history.length+')'));
          for(const d of r.history)h.append(el('p',d.state+' — '+d.name+' — '+d.note+' (#'+d.post+')'));card.append(h);}
        const form=el('form',''),select=el('select',''),note=el('input',''),button=el('button','Enregistrer');
        select.setAttribute('aria-label','Nouveau statut');note.placeholder='Note de traitement';note.maxLength=1000;note.required=true;button.type='submit';button.className='tr-btn';
        for(const s of states)select.add(new Option(s,s));select.value=r.state;
        form.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';form.append(select,note,button);card.append(form);
        form.onsubmit=async e=>{
          e.preventDefault();if(!ready||busy)return;
          if(!note.value.trim())return;
          if(!confirm('Enregistrer le statut « '+select.value+' » pour ce signalement ?'))return;
          busy=true;button.disabled=true;refresh.disabled=true;
          try{
            await a.locked('FDFSIG1:staff:'+a.member(),async()=>{
              const current=await readLedger(),fresh=current.list.find(x=>x.id===r.id);
              if(!fresh||fresh.state!==r.state||fresh.history.at(-1)?.post!==r.history.at(-1)?.post)throw Error('Le signalement a changé. Actualiser avant de traiter.');
              const key='FDFSIG1:decision:'+a.member()+':'+r.id;
              const old=JSON.parse(localStorage.getItem(key)||'null');
              if(old&&!fresh.history.some(d=>d.token===old.token))throw Error('Décision précédente incertaine : vérifier le registre.');
              const d={v:1,id:r.id,state:select.value,note:note.value.trim(),token:crypto.randomUUID()};
              const prepared=await a.getForm();localStorage.setItem(key,JSON.stringify(d));
              await a.submit(prepared,'[b]Traitement signalement FdF V2027[/b]\nFDFSIGSTATE1:'+a.encode(d));
              const verified=await readLedger();
              if(!verified.list.find(x=>x.id===r.id)?.history.some(x=>x.token===d.token))throw Error('Décision non confirmée. Pas de nouvel envoi.');
              localStorage.removeItem(key);
            });
          }catch(err){status.textContent=err.message;ready=false;return;}
          finally{busy=false;button.disabled=false;refresh.disabled=false;}
          await load();
        };
        rows.append(card);
      }
      if(!rows.children.length)rows.append(el('p','Aucun signalement correspondant.'));
    }
    async function load(){
      ready=false;refresh.disabled=true;status.textContent='Lecture du registre…';rows.replaceChildren();
      try{const ledger=await readLedger();records=ledger.list;ready=true;render();
        status.textContent=records.length+' signalement(s) — '+records.filter(r=>r.state==='En attente').length+' en attente.'+(ledger.warnings.length?' Anomalies : '+ledger.warnings.join(' ; '):'');
      }catch(err){status.textContent=err.message;}
      finally{refresh.disabled=false;}
    }
    refresh.onclick=load;filter.onchange=render;category.onchange=render;search.oninput=render;load();
  }
  if(window.FDFSignalements?.member()===112158)window.FDFSignalementsMount=mount;
})();
