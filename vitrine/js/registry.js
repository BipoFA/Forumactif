/* Transport natif, vitrine Forumactif. Pas de publication sur un hôte inconnu. */
(function () {
  'use strict';
  const targets = Object.freeze({
    'https://xoumi.forumactif.com': { topic: 743, enabled: true },
    'https://forum.forumactif.com': { topic: 401522, enabled: false }
  });
  const uncertain = new Set(), completed = new Set();
  let active = false, session = 'pending';
  document.addEventListener('vitrine:session', e => { session = e.detail; });
  function allowed() {
    return session === 'member' && targets[location.origin]?.enabled === true;
  }
  function encode(record) {
    const bytes = new TextEncoder().encode(JSON.stringify(record));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function record(type, payload) {
    if (!['VIT-SUG','VIT-SIG'].includes(type)) throw new Error('Type invalide.');
    return {version:1,type,id:type+'-'+crypto.randomUUID(),payload};
  }
  function makeMessage(entry) {
    const clean = value => String(value || '').replace(/[\r\n]/g,' ').slice(0,120);
    const heading = entry.type === 'VIT-SIG' ? 'Signalement pour le forum : ' : 'Suggestion de forum : ';
    return heading + clean(entry.payload.title) + '\n\n' +
      'VITRINE-V1:' + encode(entry) + '\nFIN-VITRINE-V1';
  }
  function confirmed(doc, topic, responseURL) {
    // Réutilisation de la confirmation native des signalements V2027.
    const success=/message (?:a été )?enregistré avec succès/i;
    const native=doc.querySelector('#main-content');
    const exact=success.test(doc.body?.textContent||'');
    const legacy=/(?:Votre message a bien été entré|Votre message a bien été envoyé|Votre message a été enregistré|Votre message a bien été publié)/i.test(doc.body?.textContent||'');
    if (!exact && !legacy) return false;
    const link=Array.from(doc.querySelectorAll('a[href]')).some(a=>{
      try {
        const u=new URL(a.getAttribute('href'),responseURL);
        return /voir (?:votre|le) message/i.test(a.textContent) && u.origin===location.origin &&
          (topicURL(u.href,topic)||(/^\/viewtopic(?:\.php)?$/.test(u.pathname)&&u.searchParams.get('t')===String(topic))) && /^#(?:p)?\d+$/.test(u.hash);
      } catch {return false;}
    });
    // Les membres ordinaires n'ont pas accès en lecture au registre.
    return link || (!!native && success.test(native.textContent));
  }
  function topicURL(url, topic) {
    try {
      const u = new URL(url, location.origin);
      return u.origin===location.origin && new RegExp('^/t'+topic+'(?:p\\d+)?(?:-|$)').test(u.pathname);
    } catch { return false; }
  }
  function containsEntry(doc, url, topic, entry) {
    if (!topicURL(url,topic)) return false;
    const marker = 'VITRINE-V1:' + encode(entry);
    return Array.from(doc.querySelectorAll('.post[id^="p"] .content')).some(content => {
      const post = content.closest('.post[id^="p"]');
      const value = content.textContent;
      return /^p\d+$/.test(post?.id || '') && value.includes(marker) &&
        value.indexOf('FIN-VITRINE-V1',value.indexOf(marker)+marker.length)!==-1;
    });
  }
  async function verify(result, responseURL, topic, entry) {
    if (confirmed(result,topic,responseURL) || containsEntry(result,responseURL,topic,entry)) return true;
    // Lecture native uniquement : aucun deuxième POST, aucun contournement des droits.
    try {
      const page = await fetch('/t'+topic+'-', {credentials:'same-origin',cache:'no-store'});
      if (!page.ok || !topicURL(page.url,topic)) return false;
      const doc = new DOMParser().parseFromString(await page.text(),'text/html');
      return containsEntry(doc,page.url,topic,entry);
    } catch { return false; }
  }
  async function send(entry) {
    const target = targets[location.origin];
    if (!allowed()) throw new Error('L’envoi est actuellement indisponible pour votre compte.');
    const key = JSON.stringify([entry.type,entry.payload]);
    if (active) throw new Error('Un envoi est déjà en cours.');
    if (uncertain.has(key)) throw new Error('Un envoi identique reste à vérifier. Ne le renvoyez pas.');
    if (completed.has(key)) throw new Error('Cet envoi a déjà été enregistré.');
    active = true;
    let attempted = false;
    try {
      const page = await fetch('/post?t='+target.topic+'&mode=reply',{credentials:'same-origin',cache:'no-store'});
      if (!page.ok || new URL(page.url).origin!==location.origin) throw new Error('Le formulaire de réponse est inaccessible.');
      const doc = new DOMParser().parseFromString(await page.text(),'text/html');
      const form = Array.from(doc.forms).find(f=>f.querySelector('textarea[name=message]') && f.querySelector('[name=post]') && f.querySelector('[name=mode]')?.value==='reply' && f.querySelector('[name=t]')?.value===String(target.topic));
      if (!form || new URL(form.getAttribute('action'),location.origin).href!==location.origin+'/post' || form.method.toLowerCase()!=='post') throw new Error('Votre compte ne peut pas accéder au formulaire de réponse. Aucun message envoyé.');
      const fields = new URLSearchParams();
      for (const input of form.querySelectorAll('input[type=hidden][name]')) {
        if (['auth[]','mode','t','lt','tid'].includes(input.name) && !input.disabled) fields.append(input.name,input.value);
      }
      if (!fields.has('auth[]') && !fields.has('tid')) throw new Error('La validation native est indisponible. Aucun message envoyé.');
      fields.set('message',makeMessage(entry));
      fields.set('post',form.querySelector('[name=post]').value || 'Envoyer');
      fields.set('disable_html','1'); fields.set('disable_bbcode','1'); fields.set('disable_smilies','1');
      attempted = true;
      const response = await fetch('/post',{method:'POST',credentials:'same-origin',body:fields,cache:'no-store'});
      if (!response.ok || new URL(response.url).origin!==location.origin) throw Error();
      const result = new DOMParser().parseFromString(await response.text(),'text/html');
      if (!await verify(result,response.url,target.topic,entry)) throw Error();
      completed.add(key);
      return true;
    } catch (e) {
      if (attempted) {
        uncertain.add(key);
        throw new Error('Enregistrement non confirmé. Ne renvoyez pas ce message avant vérification.');
      }
      throw e;
    } finally { active=false; }
  }
  window.VitrineRegistry = Object.freeze({allowed,record,send});
})();
