/* FdF uniquement : chargeur autonome du pilote Signalements V2027.
 * Installation : gestion des codes JavaScript du FdF, sur toutes les pages.
 * Ne jamais installer sur Xoumi. Le fichier fonctionne indépendamment du loader commun.
 */
(function () {
  'use strict';
  const uid=112158;
  const allowed=()=>location.origin==='https://forum.forumactif.com' &&
    window.top===window && Number(window._userdata?.user_id)===uid;
  if(location.origin!=='https://forum.forumactif.com'||window.top!==window)return;
  const hub=/^\/h16(?:-|$)/.test(location.pathname);
  const topic=/^\/t\d+(?:p\d+)?(?:-|$)/.test(location.pathname);
  if(!hub&&!topic)return;
  const src='https://bipofa.github.io/Forumactif/espace-equipe/js/signalements-bipo.js?v=169cbb3bbb05e2588ecac5c28b11366b86252870';
  const start=()=>{
    if(!allowed()||window.__FDFSignalementsPilotLoader)return;
    window.__FDFSignalementsPilotLoader=true;
    const script=document.createElement('script');
    script.src=src;script.async=true;
    script.onload=()=>{if(allowed()&&hub) attachHub(0);};
    script.onerror=()=>{console.warn('[Signalements Bipo] Module indisponible.');delete window.__FDFSignalementsPilotLoader;};
    if(window.FDFSignalements?.member()===uid){if(hub)attachHub(0);return;}
    (document.head||document.documentElement).append(script);
  };
  function attachHub(attempt){
    if(!allowed())return;
    const root=document.querySelector('#faTeamWorkspace')?.shadowRoot;
    const nav=root?.querySelector('[data-page="archives"]')||root?.querySelector('[data-page="trames"]');
    const card=root?.querySelector('#openArchives')||root?.querySelector('#openTrames');
    const main=root?.querySelector('main');
    if(!root||!nav||!card||!main||typeof window.FDFSignalementsMount!=='function'){
      if(attempt<40)setTimeout(()=>attachHub(attempt+1),250);
      return;
    }
    // Si le tableau de bord a chargé le module avant son montage, son intégration native suffit.
    if(root.querySelector('[data-page="signalements"]'))return;
    const flag='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V3m0 1h14l-3 5 3 5H5"/></svg>';
    const button=document.createElement('button');button.type='button';button.className='nav-item';
    button.dataset.page='signalements';button.title='Gestion des signalements';button.setAttribute('aria-label',button.title);
    button.innerHTML=flag+'<span>Gestion des signalements</span>';nav.after(button);
    const tile=document.createElement('button');tile.type='button';tile.id='openSignalements';tile.className='tool-card';
    tile.innerHTML='<span class="card-icon">'+flag+'</span><strong>Gestion des signalements</strong><span>Centralisez les signalements des sujets, tutoriels et archives.</span><span class="launch">Ouvrir l’outil</span>';card.after(tile);
    const pane=document.createElement('section');pane.id='signalementsPane';pane.className='tr-main';pane.hidden=true;
    const content=document.createElement('div');content.id='signalementsContent';content.className='tr-inner';pane.append(content);main.append(pane);
    function close(){
      pane.hidden=true;button.removeAttribute('aria-current');
    }
    // Les boutons existants conservent leurs gestionnaires de navigation.
    for(const control of root.querySelectorAll('.nav-item,.tool-card')){
      if(control!==button&&control!==tile)control.addEventListener('click',close);
    }
    function open(){
      if(!allowed())return;
      // Réinitialise proprement la route native avant d'afficher la vue indépendante.
      root.querySelector('[data-page="home"]')?.click();
      for(const el of main.children)if(el!==pane)el.hidden=true;
      for(const b of root.querySelectorAll('.nav-item'))b.removeAttribute('aria-current');
      button.setAttribute('aria-current','page');pane.hidden=false;
      window.FDFSignalementsMount(content);
    }
    button.addEventListener('click',open);tile.addEventListener('click',open);
    if(location.hash==='#signalements')open();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
