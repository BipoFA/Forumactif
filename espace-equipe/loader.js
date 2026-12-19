/* Chargement de l'espace équipe. La configuration et les permissions résident sur le forum. */
(function () {
  'use strict';
  const cfg = window.FATeamConfig;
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
  const script = path => new Promise((resolve,reject) => {
    const el = document.createElement('script'); el.src = assetUrl(path).href;
    el.onload = resolve; el.onerror = () => reject(new Error('Module indisponible : '+path));
    document.head.appendChild(el);
  });
  const start = async () => {
    if (![1,2].includes(Number(window._userdata?.user_level))) return;
    const gate = document.getElementById('faTeamWorkspaceGate');
    const validHub = cfg.hubPath && new URL(cfg.hubPath,location.origin).pathname === location.pathname;
    const route = gate && validHub ? new URLSearchParams(location.search).get('faTeamTool') : null;
    try {
      await script('config.js');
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
        if (window.top === window && cfg.interventionsEnabled === true) await script('js/interventions.js');
      }
    } catch (e) {
      const message = document.getElementById('faTeamWorkspaceMessage') || document.getElementById('faStaffToolGateMessage') || document.getElementById('faSuggestionsGate');
      if (message) message.textContent = 'Impossible de charger l’outil. Actualisez la page.';
      console.error('[Espace équipe]', e);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
