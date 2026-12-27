/* FdF V2027 — protection ergonomique des sujets techniques (pas une ACL serveur). */
(function(root){
  'use strict';
  const topics=Object.freeze(['388679','390845','401522']);
  const posts=Object.freeze(['1786628','3263513','3279077','3350459']);
  // Maintenance manuelle : exclusivement le compte Bipo, pas les autres administrateurs.
  const canNativeEdit=user=>Number(user?.user_id)===112158&&[1,2].includes(Number(user?.user_level));
  const isProtected=id=>topics.includes(String(id));
  const isProtectedPost=id=>posts.includes(String(id));
  const pathId=path=>String(path||'').match(/^\/t([1-9]\d*)(?:p\d+)?(?:-|$)/)?.[1]||'';
  const api=Object.freeze({topics,posts,isProtected,isProtectedPost,pathId,canNativeEdit});
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  if(location.origin!=='https://forum.forumactif.com'||root.top!==root||root.FATeamProtect)return;
  root.FATeamProtect=api;
  if(![1,2].includes(Number(root._userdata?.user_level)))return;
  const origin=location.origin,doc=document;
  const url=v=>{try{const u=new URL(v,origin);return u.origin===origin?u:null;}catch{return null;}};
  const topicOf=v=>{const u=url(v);return u&&(pathId(u.pathname)||u.searchParams.get('t'))||'';};
  const targetKeys=/^(?:t|topic_id|topic_id_list(?:\[.*\])?|from_topic|to_topic)$/;
  const postKeys=/^(?:p|post_id|post_id_list(?:\[.*\])?)$/;
  const actionPath=/^\/(?:modcp|merge|post)(?:\.php|\.forum)?$/;
  const changingMode=/^(?:editpost|delete|lock|unlock|move|trash|split|merge|sticky|announce|normal|global|edit|rename)$/i;
  const nativePostPath=/^\/post(?:\.php|\.forum)?$/;
  const bipo=()=>canNativeEdit(root._userdata);
  const currentId=pathId(location.pathname);
  const params=new URLSearchParams(location.search);
  const protectedContext=()=>isProtected(currentId)||(
    actionPath.test(location.pathname)&&(
      [...params].some(([k,v])=>targetKeys.test(k)&&isProtected(v)||postKeys.test(k)&&isProtectedPost(v))||
      [...doc.querySelectorAll('form input[name=t],form input[name=p],form input[name=from_topic],form input[name=to_topic]')].some(e=>e.name==='p'?isProtectedPost(e.value):isProtected(e.value))||
      [...doc.querySelectorAll('h1.page-title a[href],.sub-header-path a.nav[href],.pathname-box a.nav[href],.breadcrumbs a.nav[href]')].some(a=>isProtected(topicOf(a.getAttribute('href'))))
    )
  );
  const currentAction=()=>actionPath.test(location.pathname)&&(location.pathname.startsWith('/merge')||location.pathname.startsWith('/modcp')||changingMode.test(params.get('mode')||'')||[...doc.querySelectorAll('form input[name=mode]')].some(e=>changingMode.test(e.value)));
  function mark(el){if(el&&!el.dataset.faProtectHidden)el.dataset.faProtectHidden='1';}
  function disable(el){if(!el)return;if(el.checked)el.checked=false;if(!el.disabled)el.disabled=true;el.title='Sujet technique protégé';}
  function protectedLink(a,context){
    const u=url(a.getAttribute('href'));if(!u||!actionPath.test(u.pathname))return false;
    const mode=u.searchParams.get('mode')||'';
    if(bipo()&&nativePostPath.test(u.pathname)&&mode==='editpost'&&/^[1-9]\d*$/.test(u.searchParams.get('p')||''))return false;
    const target=[...u.searchParams].some(([k,v])=>targetKeys.test(k)&&isProtected(v)||postKeys.test(k)&&isProtectedPost(v));
    return (target||context)&&(u.pathname.startsWith('/merge')||changingMode.test(mode));
  }
  function nativeEditForm(form,u,data,mode){
    return bipo()&&nativePostPath.test(u.pathname)&&mode==='editpost'&&/^[1-9]\d*$/.test(String(data.get('p')||u.searchParams.get('p')||params.get('p')||''))&&!!form.querySelector('textarea[name=message]');
  }
  function protectedForm(form,context,submitter){
    const u=url(form.getAttribute('action')||location.href);if(!u||!actionPath.test(u.pathname))return false;
    const data=new FormData(form);
    const mode=data.get('mode')||u.searchParams.get('mode')||params.get('mode')||'';
    const mutation=u.pathname.startsWith('/merge')||u.pathname.startsWith('/modcp')||changingMode.test(mode)||[...data.keys()].some(k=>k==='delete');
    if(!mutation)return false;
    const protectedTarget=context||[...data,...u.searchParams].some(([k,v])=>targetKeys.test(k)&&isProtected(v)||postKeys.test(k)&&isProtectedPost(v));
    if(protectedTarget&&nativeEditForm(form,u,data,mode)){
      // Autoriser seulement l’édition : aucune suppression depuis le formulaire natif.
      if(data.has('delete')||u.searchParams.has('delete')||submitter?.name==='delete')return true;
      if(submitter?.hasAttribute('formaction')){const destination=url(submitter.getAttribute('formaction'));if(!destination||!nativePostPath.test(destination.pathname)||destination.searchParams.has('delete')||destination.searchParams.has('mode')&&destination.searchParams.get('mode')!=='editpost')return true;}
      return false;
    }
    return protectedTarget;
  }
  const controlSelector='.outils-mod,.fa-qm,.fa-qm-reading,.fa-mm-edit,#itools,#fdf-intervention-launcher,#sigmod,#fdfsig-open';
  function banner(){
    if(doc.getElementById('fa-protected-topic'))return;
    const heading=doc.querySelector('h1.page-title,h1'),main=doc.querySelector('#main-content')||doc.body;if(!main)return;
    const el=doc.createElement('div');el.id='fa-protected-topic';el.setAttribute('role','status');
    el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3 4 6v6c0 5 5 8 8 9 3-1 8-4 8-9V6l-8-3Z"/><rect x="9" y="10" width="6" height="5" rx="1"/><path d="M10 10V8a2 2 0 0 1 4 0v2"/></svg><span><strong>Sujet technique protégé</strong> — '+(bipo()?'L’édition native est réservée à Bipo. Les autres opérations de modération restent désactivées.':'Les modifications et opérations de modération manuelles sont désactivées. Utilisez l’Espace équipe.')+'</span><a href="/h16-espace-equipe-forumactif">Ouvrir l’Espace équipe</a>';
    if(heading)heading.after(el);else main.prepend(el);
  }
  const style=doc.createElement('style');style.textContent='[data-fa-protect-hidden]{display:none!important}.fa-protected-row .outils-mod,.fa-protected-row .fa-qm{display:none!important}#fa-protected-topic{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0;padding:10px 12px;border:1px solid #e5a638;border-left:4px solid #e5a638;border-radius:5px;background:color-mix(in srgb,#e5a638 12%,transparent);font-size:13px;color:inherit}#fa-protected-topic svg{width:20px;height:20px;color:#d89013;flex:none}#fa-protected-topic a{margin-left:auto;font-weight:600;color:inherit}';
  (doc.head||doc.documentElement).append(style);
  function refresh(){
    const context=protectedContext();
    if(context){
      banner();
      doc.querySelectorAll(controlSelector).forEach(mark);
      doc.querySelectorAll('.quickmod').forEach(mark);
      // Ancien sélecteur d’icône Ea, sans nom de champ.
      for(const select of doc.querySelectorAll('select:not([name]),select[name=""]'))if([...select.options].some(o=>/^(?:Résolu|En cours|Important|Astuce|Tutoriel|En attente|Validé)$/i.test(o.textContent.trim())))mark(select);
      if(currentAction())for(const f of doc.forms){
        const u=url(f.getAttribute('action')||location.href),data=new FormData(f),mode=data.get('mode')||u?.searchParams.get('mode')||params.get('mode')||'';
        if(u&&nativeEditForm(f,u,data,mode))for(const e of f.querySelectorAll('[name=delete]')){disable(e);mark(e);if(e.closest('label'))mark(e.closest('label'));if(e.id)for(const label of f.querySelectorAll('label[for]'))if(label.htmlFor===e.id)mark(label);}
        if(protectedForm(f,true))mark(f);
      }
    }
    for(const a of doc.querySelectorAll('a[href]'))if(protectedLink(a,context))mark(a);
    for(const a of doc.querySelectorAll('a.topictitle[href],table a[href^="/t"]')){
      if(!isProtected(topicOf(a.getAttribute('href'))))continue;
      const row=a.closest('li.row,tr');if(!row||a.closest('.post')||(!a.matches('a.topictitle')&&!row.querySelector('input[type=checkbox][name^="topic_id_list"]')))continue;
      row.classList.add('fa-protected-row');
      row.querySelectorAll('.outils-mod,.fa-qm').forEach(mark);
      row.querySelectorAll('input[type=checkbox]').forEach(disable);
    }
    for(const e of doc.querySelectorAll('input[type=checkbox],input[type=radio]'))if(targetKeys.test(e.name)&&isProtected(e.value))disable(e);
    for(const s of doc.querySelectorAll('select'))if(targetKeys.test(s.name))for(const o of s.options)if(isProtected(o.value)){if(o.selected)o.selected=false;o.disabled=true;}
    for(const f of doc.forms)if(context&&protectedForm(f,true))mark(f);
  }
  function stop(e){e.preventDefault();e.stopImmediatePropagation();}
  root.addEventListener('click',e=>{
    const target=e.target instanceof Element?e.target:null;if(!target)return;
    if(target.closest('[data-fa-protect-hidden]')||target.closest('.fa-protected-row')&&target.closest(controlSelector)||protectedContext()&&target.closest(controlSelector)){stop(e);return;}
    const a=target.closest('a[href]');if(a&&protectedLink(a,protectedContext()))stop(e);
  },true);
  root.addEventListener('submit',e=>{if(e.target instanceof HTMLFormElement&&protectedForm(e.target,protectedContext(),e.submitter)){stop(e);refresh();}},true);
  let queued=false;
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}};
  refresh();
  new MutationObserver(schedule).observe(doc.documentElement,{childList:true,subtree:true});
})(typeof window==='undefined'?globalThis:window);
