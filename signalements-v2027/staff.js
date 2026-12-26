/* FdF V2027 — tableau de bord expérimental, sur le registre Xoumi uniquement. */
(function(){
  'use strict';
  function mount(){
    const a=window.FDFSignalements;
    if(!a||location.hostname!==a.config.host||a.topicId(location.href,location.origin)!==a.config.registry||
      !a.config.staff.includes(a.member())||!document.querySelector('.post a[href*="mode=editpost"]'))return;
    if(document.getElementById('fdfsig-staff'))return;
    const panel=document.createElement('section');panel.id='fdfsig-staff';
    panel.style.cssText='padding:20px;margin:16px 0;border:1px solid #9ba8b5;border-radius:12px;background:Canvas;color:CanvasText';
    panel.innerHTML='<h2>Gestion des signalements — test V2027</h2><p>Registre central · aucune action de modération automatique</p><div style="display:flex;gap:12px;flex-wrap:wrap"><button type="button" class="button" data-refresh>Actualiser</button><select aria-label="Filtrer par statut"><option value="">Tous les statuts</option><option>En attente</option><option>En cours</option><option>Traité</option><option>Rejeté</option></select></div><p role="status" aria-live="polite"></p><div data-rows></div>';
    (document.querySelector('h1.page-title') || Array.from(document.querySelectorAll('h1')).find(h=>h.getClientRects().length))?.after(panel);
    const status=panel.querySelector('[role=status]'),rows=panel.querySelector('[data-rows]'),filter=panel.querySelector('select'),refresh=panel.querySelector('[data-refresh]');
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
      const queue=['/t'+a.config.registry+'-'],visited=new Set(),posts=new Map();
      while(queue.length){
        const path=queue.shift(),offset=path.match(/^\/t\d+(?:p(\d+))?-/)?.[1]||'0';
        if(visited.has(offset))continue;
        if(visited.size>=100)throw Error('Registre trop long : rotation à contrôler.');
        visited.add(offset);
        const res=await fetch(path,{credentials:'same-origin',cache:'no-store'});
        if(!res.ok||a.topicId(res.url,location.origin)!==a.config.registry)throw Error('Registre inaccessible ou déplacé.');
        const page=a.doc(await res.text());
        if(!page.querySelector('.post a[href*="mode=editpost"]'))throw Error('Permission de modération non confirmée.');
        for(const p of scan(page))posts.set(p.post,p);
        for(const link of page.querySelectorAll('.pagination a[href]')){
          const href=link.getAttribute('href'),path=clean(href);
          if(a.topicId(href,location.origin)===a.config.registry&&/^\/t\d+(?:p\d+)?-/.test(path))queue.push(path);
        }
        if([...page.querySelectorAll('a[href]')].some(l=>/suite du sujet|continuer la lecture/i.test(l.textContent)&&a.topicId(l.getAttribute('href'),location.origin)!==a.config.registry))throw Error('Continuation à vérifier.');
      }
      const reports=new Map(),updates=[],warnings=[];
      for(const p of [...posts.values()].sort((x,y)=>x.post-y.post)){
        const matches=[...p.text.matchAll(/FDFSIG1:([a-f0-9]+)/g)];
        const decisions=[...p.text.matchAll(/FDFSIGSTATE1:([a-f0-9]+)/g)];
        if(matches.length+decisions.length>1){warnings.push('Message ambigu #'+p.post);continue;}
        try{
          if(matches.length){
            const r=a.decode(matches[0][1]);if(!a.valid(r))throw Error();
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
      for(const r of records.filter(r=>!filter.value||r.state===filter.value)){
        const card=el('article','');card.style.cssText='border-top:1px solid #9ba8b5;padding:14px 0';
        card.append(el('strong',a.reasons[r.reason]+' · '+r.state+(r.duplicate?' · doublon possible':'')));
        const link=el('a',r.title||'Sujet '+r.topic);link.href='/t'+r.topic+'-';link.target='_blank';link.rel='noopener';link.style.display='block';card.append(link);
        card.append(el('p',r.type==='archive'?'Archive':'Sujet ordinaire'),el('p',r.comment),el('p','Par '+r.name+' (ID '+r.uid+') · '+(r.date||'message #'+r.post)+' · '+r.id));
        const source=el('a','Message dans le registre');source.href='/t'+a.config.registry+'-#'+r.post;card.append(source);
        if(r.history.length){const h=el('details','');h.append(el('summary','Historique ('+r.history.length+')'));
          for(const d of r.history)h.append(el('p',d.state+' — '+d.name+' — '+d.note+' (#'+d.post+')'));card.append(h);}
        const form=el('form',''),select=el('select',''),note=el('input',''),button=el('button','Enregistrer');
        select.setAttribute('aria-label','Nouveau statut');note.placeholder='Note de traitement';note.maxLength=1000;note.required=true;button.type='submit';button.className='button';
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
    refresh.onclick=load;filter.onchange=render;load();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
