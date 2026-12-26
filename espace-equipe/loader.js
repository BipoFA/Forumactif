/* Chargement de l'espace équipe. La configuration et les permissions résident sur le forum. */
(function () {
  'use strict';
  let cfg = window.FATeamConfig;
  if (!cfg || cfg.enabled !== true || !['xoumi.forumactif.com','forum.forumactif.com'].includes(location.hostname) || /^\/admin(?:\/|$)/.test(location.pathname)) return;
  if (window.__faTeamLoaderStarted) return;
  window.__faTeamLoaderStarted = true;
  const loaderUrl = new URL(document.currentScript.src);
  const base = new URL('./', loaderUrl);
  const requestedVersion = loaderUrl.searchParams.get('v') || '';
  const version = /^[a-f0-9]{7,64}$|^\d{10,16}$/.test(requestedVersion) ? requestedVersion : String(Date.now());
  const assetUrl = path => {
    const url = new URL(path, base);
    url.searchParams.set('v', version);
    return url;
  };
  const allowedBase = 'https://bipofa.github.io/Forumactif/espace-equipe/';
  if (base.href !== allowedBase) return;
  // Évite le flash des anciens outils pendant l’initialisation de la liste des sujets.
  const forumList = location.hostname === 'forum.forumactif.com' && window.top === window && /^\/f\d+(?:p\d+)?(?:-|$)/.test(location.pathname);
  let qmMask, qmObserver, qmTimer;
  function releaseTopicMask(){clearTimeout(qmTimer);qmObserver?.disconnect();qmMask?.remove();qmMask=null;}
  function maskLegacyTools(){
    if(!forumList || qmMask || ![1,2].includes(Number(window._userdata?.user_level)))return;
    qmMask=document.createElement('style');qmMask.id='fa-qm-loading-mask';qmMask.textContent='li.row .outils-mod{display:none!important}';(document.head||document.documentElement).append(qmMask);
    // La règle définitive du module prend le relais dès l’insertion de sa première barre.
    qmObserver=new MutationObserver(()=>{if(document.querySelector('li.row .fa-qm'))releaseTopicMask();});qmObserver.observe(document.documentElement,{childList:true,subtree:true});
    qmTimer=setTimeout(releaseTopicMask,12000);
  }
  maskLegacyTools();
  const script = path => new Promise((resolve,reject) => {
    const el = document.createElement('script'); el.src = assetUrl(path).href;
    el.onload = resolve; el.onerror = () => reject(new Error('Module indisponible : '+path));
    document.head.appendChild(el);
  });


  // Messagerie : précharge le module dès le chargeur et réserve ses colonnes
  // sans masquer le contenu natif. La réservation est temporaire et échoue ouverte.
  const pmQuery = new URLSearchParams(location.search);
  const pmList = location.origin==='https://forum.forumactif.com' && window.top===window &&
    location.pathname==='/privmsg' && ['inbox','outbox','sentbox','savebox'].includes(pmQuery.get('folder')||'inbox') &&
    ['','read'].includes(pmQuery.get('mode')||'');
  const pmPath='js/mp-followup-bipo.js';
  let pmPreload,pmMask,pmPlaceholder,pmObserver,pmTimer,pmStarted=false,pmStageAttempted=false;
  function releasePMStage(){
    clearTimeout(pmTimer);pmObserver?.disconnect();pmObserver=null;
    pmPlaceholder?.remove();pmPlaceholder=null;pmMask?.remove();pmMask=null;
    document.documentElement.classList.remove('fdf-mp-staging');
  }
  function preparePM(){
    const uid=Number(window._userdata?.user_id);
    if(!pmList||!Number.isSafeInteger(uid)||uid<1||![1,2].includes(Number(window._userdata?.user_level)))return false;
    if(!pmPreload){
      pmPreload=document.createElement('link');pmPreload.rel='preload';pmPreload.as='script';pmPreload.href=assetUrl(pmPath).href;
      (document.head||document.documentElement).append(pmPreload);
    }
    if(pmStageAttempted||pmStarted||pmQuery.get('mode')==='read')return true;
    pmStageAttempted=true;
    let flags=[];try{const f=JSON.parse(localStorage.getItem('fdf-trames-personal-order-v1:'+uid)||'{}')?.[JSON.stringify(['global','options',''])];if(Array.isArray(f))flags=f;}catch{}
    const status=!flags.includes('disable-mp-followup'),star=!flags.includes('disable-mp-favorites');
    if(!status&&!star)return true;
    const width=(status?105:0)+(star?28:0)+(star&&status?6:0);
    const mobile=(status?92:0)+(star?24:0)+(star&&status?6:0);
    const row='.fdf-mp-staging #main-content li.row:not(.fdf-mp-grid) dl.icon:has(>dd.mark):has(a.topictitle)';
    pmMask=document.createElement('style');pmMask.id='fdf-mp-stage-style';
    pmMask.textContent=row+'{display:grid!important;grid-template-columns:minmax(0,1fr) '+width+'px 25px;align-items:center;column-gap:8px}'+
      row+'>dt{grid-column:1;grid-row:1;width:auto!important;min-width:0!important;float:none!important;overflow-wrap:anywhere;box-sizing:border-box}'+
      row+'>dd.mark{grid-column:3;grid-row:1;width:25px!important;float:none!important;margin:0!important;padding:0!important;align-self:center;justify-self:center;text-align:center}'+
      row+'::after{content:"";grid-column:2;grid-row:1;min-height:28px;pointer-events:none}'+
      (status?'.fdf-mp-staging #main-content img.slvd{display:none!important}':'')+
      '.fdf-mp-stage-toolbar{box-sizing:border-box;height:47px;margin:10px 0;border:1px solid #d5e0e5;border-radius:7px;background:#f4f8fa49;pointer-events:none}'+
      '@media(max-width:600px){'+row+'{column-gap:4px;grid-template-columns:minmax(0,1fr) '+mobile+'px 22px}'+row+'>dd.mark{width:22px!important}'+row+'::after{min-height:27px}}';
    (document.head||document.documentElement).append(pmMask);
    document.documentElement.classList.add('fdf-mp-staging');
    function reserveToolbar(){
      if(pmPlaceholder)return;
      const link=document.querySelector('#main-content li.row dl.icon a.topictitle');
      const list=link?.closest('li.row')?.parentElement;
      if(!list||!list.parentElement)return;
      pmPlaceholder=document.createElement('div');pmPlaceholder.className='fdf-mp-stage-toolbar';pmPlaceholder.setAttribute('aria-hidden','true');
      const header=list.previousElementSibling;if(header?.matches('ul.topiclist'))header.before(pmPlaceholder);else list.before(pmPlaceholder);
      pmObserver?.disconnect();pmObserver=null;
    }
    reserveToolbar();
    if(!pmPlaceholder){pmObserver=new MutationObserver(reserveToolbar);pmObserver.observe(document.documentElement,{childList:true,subtree:true});}
    // Aucun blocage de la messagerie en cas de réseau lent, script absent ou erreur.
    pmTimer=setTimeout(releasePMStage,3000);
    return true;
  }
  preparePM();
  function startPM(){
    if(pmStarted||!preparePM())return;
    pmStarted=true;
    // Le module n'a besoin que des données natives et des préférences locales.
    // Ne pas attendre config.js ni les outils du reste de l'espace équipe.
    document.addEventListener('fdf-mp-ready',releasePMStage,{once:true});
    return script(pmPath).catch(e=>console.warn('[Espace équipe] Suivi des MP indisponible',e)).finally(()=>{
      releasePMStage();document.removeEventListener('fdf-mp-ready',releasePMStage);pmPreload?.remove();
    });
  }

  /* Redirection anticipée, opt-in individuel : succès natif uniquement, sans action supplémentaire. */
  function autoRedirect() {
    if(location.origin!=='https://forum.forumactif.com'||window.top!==window||![1,2].includes(Number(window._userdata?.user_level)))return false;
    const uid=String(window._userdata?.user_id||'');
    if(!/^[1-9]\d*$/.test(uid)||!/^\/(?:post|privmsg|modcp)(?:\.forum)?$/.test(location.pathname))return false;
    try {
      const flags=JSON.parse(localStorage.getItem('fdf-trames-personal-order-v1:'+uid)||'{}')?.[JSON.stringify(['global','options',''])];
      if(!Array.isArray(flags)||!flags.includes('auto-redirect'))return false;
      const metas=[...document.head.querySelectorAll('meta[http-equiv="refresh" i][content]')];
      if(metas.length!==1)return false;
      const match=metas[0].getAttribute('content').match(/^\s*(\d+(?:\.\d+)?)\s*;\s*url\s*=\s*(?:"([^"]+)"|'([^']+)'|([^'"]+))\s*$/i);
      if(!match||Number(match[1])<=0)return false;
      const target=new URL((match[2]||match[3]||match[4]).trim(),location.href);
      if(target.origin!==location.origin||target.username||target.password)return false;
      const route=target.pathname;
      const safeTopic=/^\/[tf]\d+(?:p\d+)?(?:-[^/]*|\/)?$/.test(route);
      const safeIndex=route==='/'||route==='/forum';
      const params=[...target.searchParams];
      const safePm=route==='/privmsg'&&params.every(([k,v])=>k==='folder'&&['inbox','sentbox','outbox','savebox'].includes(v))&&params.length<=1;
      if(!(safePm||((safeTopic||safeIndex)&&params.length===0)))return false;
      const main=document.querySelector('#main-content')||document.querySelector('#content');
      if(!main||main.querySelector('textarea, form input[name="confirm"], form button[name="confirm"], form input[name="post"], form button[name="post"], form input[name="delete"], form button[name="delete"]'))return false;
      const body=main.textContent.replace(/\s+/g,' ').trim();
      if(/(?:erreur|information incorrecte|accès refusé|action impossible|vous devez|êtes-vous sûr|veuillez confirmer|n['’]a pas (?:été|pu))/i.test(body))return false;
      const success=/(?:votre message(?: privé)? a (?:bien )?été (?:envoyé|posté|enregistré|édité|modifié|supprimé)|message(?: privé)? (?:a été )?(?:envoyé|posté|enregistré|édité|modifié|supprimé) avec succès|(?:le|ce|les|ces) sujets?(?: sélectionnés?)? (?:a|ont) (?:bien )?été (?:déplacés?|verrouillés?|déverrouillés?|supprimés?|fusionnés?|divisés?|archivés?|envoyés? (?:à|dans) la corbeille)|sujets? (?:déplacés?|verrouillés?|déverrouillés?|supprimés?|fusionnés?|divisés?|archivés?) avec succès)/i.test(body);
      if(!success)return false;
      // Le lien de retour natif doit corroborer la cible du meta refresh.
      const linked=[...main.querySelectorAll('a[href]')].some(a=>{try{const u=new URL(a.getAttribute('href'),location.href);return u.origin===target.origin&&u.pathname===target.pathname&&u.search===target.search;}catch{return false;}});
      if(!linked)return false;
      location.replace(target.href);
      return true;
    } catch {return false;}
  }

  /* Préférences individuelles : le premier message reste exclusivement réservé aux trames. */
  function setupPreferences() {
    if(location.hostname!=='forum.forumactif.com' && cfg.personalPreferencesEnabled!==true) return;
    const u = window._userdata || {}, uid = String(u.user_id || ''), main = String(cfg.registryPostId || '');
    let registry;
    try { registry = new URL(cfg.registryUrl || '', location.origin); } catch (_) { return; }
    const topic = h => { try { const x = new URL(h,location.origin); return x.origin === location.origin && x.pathname.match(/^\/t(\d+)(?:p\d+)?(?:-|$)/)?.[1] || ''; } catch (_) { return ''; } };
    const tid = topic(registry.href);
    if (!/^[1-9]\d*$/.test(uid) || !/^[1-9]\d*$/.test(main) || !tid || window.top !== window) return;
    const key = 'fdf-trames-personal-order-v1:' + uid, dateKey = key + ':date-mode', pendingKey = key + ':sync:' + tid;
    const marker = 'FA_TEAM_PREFS_V1:', attemptKey = pendingKey + ':first-post-pending';
    const read = (k,f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch (_) { return f; } };
    const order = value => {
      const out = Object.create(null);
      if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
      for (const [k,v] of Object.entries(value).slice(0,200)) {
        let scope; try { scope=JSON.parse(k); } catch (_) { continue; }
        if (Array.isArray(scope) && scope.length===3 && scope[0]==='global' && scope[1]==='options' && scope[2]==='' && Array.isArray(v)) { out[k]=[...new Set(v.filter(x=>['mods7-links','mods7-emails','hide-date','hide-search','disable-quick-edit','disable-quick-pm','auto-redirect','disable-mp-followup','disable-mp-favorites'].includes(x)))]; continue; }
        if (!Array.isArray(scope) || scope.length !== 3 || !['support','creactif','redactif'].includes(scope[0]) || !['categories','entries','hidden-categories','hidden-entries'].includes(scope[1]) || typeof scope[2] !== 'string' || scope[2].length > 160 || !Array.isArray(v)) continue;
        out[k]=[...new Set(v.filter(x=>typeof x==='string' && x.length<=200))].slice(0,300);
      }
      return out;
    };
    const mode = v => v === 'today' ? 'today' : 'reference';
    const local = () => ({order:order(read(key,{})),date:mode(localStorage.getItem(dateKey))});
    const getPending = () => {const p=read(pendingKey,{});return p&&typeof p==='object'&&!Array.isArray(p)?p:{};};
    const put = (k,v) => { if(localStorage.getItem(k)===v)return; localStorage.setItem(k,v); window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:v})); };
    const apply = p => { put(key,JSON.stringify(p.order)); put(dateKey,p.date); };
    const merge = (base,p) => ({order:order(Object.hasOwn(p,'order')?p.order:base.order),date:mode(Object.hasOwn(p,'date')?p.date:base.date)});
    const encode = p => marker+btoa(Array.from(new TextEncoder().encode(JSON.stringify({v:1,uid,order:p.order,date:p.date})),x=>String.fromCharCode(x)).join(''));
    const decode = raw => { try { if(!raw.startsWith(marker)||raw.length>45000)return null; const p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.slice(marker.length)),c=>c.charCodeAt(0)))); return p.v===1&&p.uid===uid?{order:order(p.order),date:mode(p.date)}:null; } catch (_) { return null; } };
    const emit = (state,message) => window.dispatchEvent(new CustomEvent('fa-team-preferences-status',{detail:{state,message}}));
    async function request(h,params) {
      const url=new URL(h,location.origin);
      if(url.origin!==location.origin || (params && url.pathname!=='/post')) throw Error('Adresse native invalide.');
      const r=await fetch(url.href,{method:params?'POST':'GET',body:params||undefined,credentials:'same-origin',cache:'no-store',redirect:'follow'});
      if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Registre inaccessible.');
      return {url:r.url,doc:new DOMParser().parseFromString(await r.text(),'text/html')};
    }
    function own(post) {
      const links=post.querySelectorAll('p.author a[href],.postprofile dt a[href],.postprofile-name a[href],.postprofile .author a[href]');
      return [...links].some(a=>{try{const x=new URL(a.getAttribute('href'),location.origin);return x.origin===location.origin&&x.pathname==='/u'+uid;}catch(_){return false;}});
    }
    async function scan() {
      const queue=[registry.href], seen=new Set(), matches=[]; let first=true, total=1;
      while(queue.length){
        const h=queue.shift(), offset=new URL(h).pathname.match(/^\/t\d+p(\d+)/)?.[1]||'0';
        if(seen.has(offset))continue;
        if(seen.size>=60)throw Error('Pagination du registre trop longue.');
        const {doc,url}=await request(h); if(topic(url)!==tid)throw Error('Sujet de registre inaccessible.');
        if(first){if(!doc.querySelector('#p'+main+' .content code')?.textContent.trim().startsWith('FDF_TRAMES_V1')) throw Error('Registre principal non reconnu.');first=false;}
        seen.add(offset);
        for(const p of doc.querySelectorAll('.post[id]')){
          const id=p.id.match(/^p(\d+)$/)?.[1]; if(!id||id===main||(location.hostname==='forum.forumactif.com'&&id==='3263513')||!own(p))continue;
          const codes=p.querySelectorAll('.content code'); if(codes.length!==1)continue;
          const raw=codes[0].textContent.replace(/\s/g,''); const value=decode(raw); if(value)matches.push({id,raw,value});
        }
        for(const el of doc.querySelectorAll('.pagination')){
          const count=el.textContent.match(/Page\s*\d+\s*sur\s*(\d+)/i);if(count)total=Math.max(total,Number(count[1]));
          for(const a of el.querySelectorAll('a[href]')){const addr=new URL(a.getAttribute('href'),location.origin);if(topic(addr.href)!==tid)continue;const n=addr.pathname.match(/^\/t\d+p(\d+)/)?.[1]||'0';if(!seen.has(n)){addr.hash='';addr.search='';queue.push(addr.href);}}
        }
      }
      if(seen.size<total)throw Error('Indexation incomplète du registre.');
      const unique=[...new Map(matches.map(p=>[p.id,p])).values()];
      if(unique.length>1)throw Error('Plusieurs sauvegardes pour ce compte : vérification nécessaire.');
      return unique[0]||null;
    }
    async function send(existing,payload){
      const editing=!!existing, id=existing?.id;
      if(editing&&(id===main||(location.hostname==='forum.forumactif.com'&&id==='3263513')))throw Error('Le message principal est protégé.');
      const {doc}=await request(editing?'/post?p='+id+'&mode=editpost':'/post?t='+tid+'&mode=reply');
      const f=[...doc.forms].find(f=>new URL(f.getAttribute('action')||'',location.origin).pathname==='/post'&&f.method.toLowerCase()==='post'&&f.querySelector('[name=mode]')?.value===(editing?'editpost':'reply')&&f.querySelector(editing?'[name=p]':'[name=t]')?.value===(editing?id:tid)&&f.querySelector('textarea[name=message]')&&f.querySelector('[name=post]'));
      if(!f)throw Error('Formulaire natif indisponible.');
      if(editing&&(!f.querySelector('textarea[name=message]').value.replace(/\s/g,'').includes('[code]'+existing.raw+'[/code]')))throw Error('Le message de préférences a changé.');
      const params=new URLSearchParams(new FormData(f,f.querySelector('[name=post]')));
      params.set('message','Préférences individuelles de l’espace équipe. Ne pas modifier manuellement.\n\n[code]'+payload+'[/code]');
      if(!editing)params.set('subject','Préférences individuelles – Espace équipe');
      for(const field of ['modif_topic_title','disable_bbcode','disable_html','notify','post_icon','fileupload','filecomment','delete','preview','draft','add_file'])params.delete(field);
      if(!editing){if(localStorage.getItem(attemptKey))throw Error('Une première publication reste à vérifier dans le registre.');localStorage.setItem(attemptKey,String(Date.now()));}
      await request(f.getAttribute('action'),params);
    }
    let chain=Promise.resolve(),timer=0,lastRead=0;
    const locked=fn=>{const job=()=>navigator.locks?.request?navigator.locks.request(pendingKey,fn):fn();const next=chain.then(job,job);chain=next.catch(()=>{});return next;};
    async function sync(write){
      if(write)emit('saving','Enregistrement des préférences…');
      try{
        const remote=await scan();if(remote)localStorage.removeItem(attemptKey);const pending=getPending(), dirty=Object.hasOwn(pending,'order')||Object.hasOwn(pending,'date');
        const desired=merge(remote?.value||local(),pending);
        if(remote||dirty)apply(desired);
        if(write&&dirty){
          const payload=encode(desired);if(payload.length>25000)throw Error('Préférences trop volumineuses.');
          if(remote?.raw!==payload){await send(remote,payload); const verified=await scan();if(!verified||verified.raw!==payload)throw Error('Enregistrement non confirmé.');localStorage.removeItem(attemptKey);}
          const latest=getPending();for(const k of ['order','date'])if(Object.hasOwn(pending,k)&&JSON.stringify(pending[k])===JSON.stringify(latest[k]))delete latest[k];
          localStorage.setItem(pendingKey,JSON.stringify(latest));
          if(Object.keys(latest).length) schedule();
          emit('saved','Préférences enregistrées sur le forum.');
        }else if(remote){emit('loaded','Préférences synchronisées.');}
        lastRead=Date.now();
      }catch(e){emit('error','Préférences conservées dans ce navigateur. '+e.message);}
    }
    function schedule(){clearTimeout(timer);timer=setTimeout(()=>locked(()=>sync(true)),800);}
    window.FATeamPreferences={
      pull(force=false){if(!force&&Date.now()-lastRead<15000)return Promise.resolve();return locked(()=>sync(Object.keys(getPending()).length>0));},
      change(part,value){if(!['order','date'].includes(part))return;try{const p=getPending();p[part]=part==='order'?order(value):mode(value);localStorage.setItem(pendingKey,JSON.stringify(p));emit('saving','Enregistrement des préférences…');schedule();}catch(e){emit('error','Impossible de conserver les préférences.');}}
    };
  }

  const start = async () => {
    if (![1,2].includes(Number(window._userdata?.user_level))) {releaseTopicMask();releasePMStage();return;}
    if(autoRedirect()){releasePMStage();return;}
    const pmReady=startPM();
    maskLegacyTools();
    if(forumList){const forum=location.pathname.match(/^\/f(\d+)/)?.[1];const native=[...document.querySelectorAll('a[href]')].some(a=>{try{const u=new URL(a.getAttribute('href'),location.origin);return /^\/modcp(?:\.forum)?$/.test(u.pathname)&&u.searchParams.get('f')===forum;}catch(e){return false;}});if(!native)releaseTopicMask();}
    document.addEventListener('fa-qm-ready',releaseTopicMask,{once:true});
    const gate = document.getElementById('faTeamWorkspaceGate');
    const validHub = cfg.hubPath && new URL(cfg.hubPath,location.origin).pathname === location.pathname;
    const route = gate && validHub ? new URLSearchParams(location.search).get('faTeamTool') : null;
    try {
      await script('config.js');
      cfg = window.FATeamConfig;
      setupPreferences();
      await pmReady;
      if (gate && validHub && (route === 'diagnostic' || route === 'suggestions')) {
        const response = await fetch(assetUrl('html/'+route+'.html'),{credentials:'omit',cache:'default'});
        if (!response.ok) throw new Error('Page indisponible');
        const html = await response.text();
        const fragment = document.createElement('template'); fragment.innerHTML = html;
        gate.replaceWith(fragment.content);
        if (route === 'diagnostic') {
          for (const mod of ['diagnostic-selecteurs','diagnostic-html','diagnostic-conflits','diagnostic-ressources','diagnostic']) await script('js/'+mod+'.js');
        } else {
          await script('js/suggestions-statistiques.js'); await script('js/suggestions.js');
        }
      } else {
        if (gate && validHub) await script('js/espace-equipe.js');
        if (window.top === window && (/^\/f\d+(?:p\d+)?(?:-|$)/.test(location.pathname) || (location.hostname==='forum.forumactif.com' && (/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname)||(location.pathname==='/search'&&new URLSearchParams(location.search).get('search_id')==='newposts'))))) await script('js/moderation-sujets.js');
        if (window.top === window && location.hostname==='forum.forumactif.com' && (/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname) || location.pathname==='/post' || (location.pathname==='/privmsg' && document.querySelector('form[action="/privmsg"][method="post" i] textarea[name=message]')))) { try { await script('js/moderation-messages.js'); } catch (e) { console.warn('[Espace équipe] Messages rapides indisponibles', e); } }
        if (window.top === window && cfg.interventionsEnabled === true) await script('js/interventions.js');
      }
    } catch (e) {
      releaseTopicMask();
      const message = document.getElementById('faTeamWorkspaceMessage') || document.getElementById('faStaffToolGateMessage') || document.getElementById('faSuggestionsGate');
      if (message) message.textContent = 'Impossible de charger l’outil. Actualisez la page.';
      console.error('[Espace équipe]', e);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
