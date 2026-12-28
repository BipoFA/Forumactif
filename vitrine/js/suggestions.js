/* vitrine Forumactif — suggestions V1. Transmission native conditionnée aux permissions. */
(function () {
  'use strict';
  const VERSION = 1;
  const RELATIONS = ['founder', 'staff', 'member', 'visitor'];
  const MAX = { title: 120, url: 300, reason: 1500 };

  function normalizeURL(value) {
    const raw = String(value || '').trim();
    if (!raw || raw.length > MAX.url) throw new Error('Renseignez une adresse valide.');
    let u;
    try { u = new URL(raw); } catch { throw new Error('Indiquez une adresse complète (https://…).'); }
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.port ||
        !u.hostname.includes('.') || !/^\/?(?:forum|portal|index\.php)?\/?$/i.test(u.pathname) ||
        u.search || u.hash) {
      throw new Error('Indiquez uniquement l’adresse d’accueil du forum (sans identifiant, paramètre ni ancre).');
    }
    return { url: u.origin + '/', key: u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '') };
  }

  function validate(values) {
    const title = String(values.title || '').trim();
    const reason = String(values.reason || '').trim();
    if (!title || title.length > MAX.title) return { field: 'title', error: 'Renseignez le nom du forum (120 caractères maximum).' };
    let address;
    try { address = normalizeURL(values.url); } catch (e) { return { field: 'url', error: e.message }; }
    if (!RELATIONS.includes(values.relation)) return { field: 'relation', error: 'Sélectionnez votre lien avec le forum.' };
    if (!reason || reason.length > MAX.reason) return { field: 'reason', error: 'Expliquez votre suggestion (1 500 caractères maximum).' };
    return { payload: { title, url: address.url, relation: values.relation, reason }, key: address.key };
  }

  function isReferenced(key, rows) {
    return rows.some(row => row.status === 'published' && [
      row.nativeUrl, row.customDomain, row.destinationUrl, row.effectiveUrl,
      ...(row.links || []).filter(l => l.kind === 'forum-link').map(l => l.href)
    ].filter(Boolean).some(value => {
      try { return new URL(value.includes('://') ? value : 'https://' + value).hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '') === key; }
      catch { return false; }
    }));
  }

  function createRecord(payload, id) {
    // L'auteur et la date de réception seront ceux du message natif Forumactif,
    // jamais des valeurs fournies par le client. Le statut initial est dérivé par le gestionnaire.
    if (!/^VIT-SUG-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new Error('Identifiant invalide.');
    const checked = validate(payload);
    if (!checked.payload) throw new Error(checked.error);
    return { version: VERSION, type: 'VIT-SUG', id, payload: checked.payload };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { normalizeURL, validate, isReferenced, createRecord };
    return;
  }
  const by = id => document.getElementById(id);
  const open = by('v-suggest-open'), dialog = by('v-suggest'), form = by('v-suggest-form');
  if (!open || !dialog || !form) return;
  const error = by('v-suggest-error'), notice = by('v-suggest-notice');
  const login = by('v-suggest-login'), submit = by('v-suggest-submit');
  let session = 'pending', rows = null, catalogueFailed = false;
  let timer, sending = false;
  function refresh() {
    const ready = session === 'member' && Array.isArray(rows);
    form.hidden = !ready;
    submit.disabled = !ready || sending || !window.VitrineRegistry?.allowed();
    login.hidden = session !== 'guest';
    notice.hidden = ready;
    notice.textContent = session === 'guest' ? 'Connectez-vous au forum pour suggérer un forum.' :
      session === 'unknown' ? 'Impossible de confirmer votre connexion. Rechargez la page pour réessayer.' :
      catalogueFailed ? 'Catalogue indisponible. Rechargez la page pour réessayer.' : !Array.isArray(rows) ? 'Chargement du catalogue…' : 'Vérification de votre connexion…';
  }
  document.addEventListener('vitrine:catalogue', e => { rows = e.detail; catalogueFailed = false; refresh(); });
  document.addEventListener('vitrine:session', e => { session = e.detail; refresh(); });
  document.addEventListener('vitrine:catalogue-error', () => { if (!rows) { catalogueFailed = true; refresh(); } });
  function clearError() {
    error.hidden = true; error.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
  }
  function showError(field, message) {
    error.textContent = message; error.hidden = false;
    if (!field) return;
    field.setAttribute('aria-invalid', 'true'); field.focus();
  }
  open.addEventListener('click', () => { clearError(); refresh(); if (session === "member" && !window.VitrineRegistry?.allowed()) showError(null,"Les envois sont actuellement indisponibles."); dialog.showModal(); });
  for (const id of ['v-suggest-close', 'v-suggest-cancel', 'v-suggest-guest-close']) {
    by(id).addEventListener('click', () => { if (!sending) dialog.close(); });
  }
  dialog.addEventListener('cancel', e => { if(sending) e.preventDefault(); });
  dialog.addEventListener('close', () => open.focus({ preventScroll: true }));
  form.addEventListener('input', clearError);
  form.addEventListener('submit', async e => {
    e.preventDefault(); clearError();
    if (sending || session !== 'member' || !Array.isArray(rows)) return;
    const values = Object.fromEntries(new FormData(form));
    const checked = validate(values);
    if (!checked.payload) return showError(form.elements[checked.field], checked.error);
    if (isReferenced(checked.key, rows)) return showError(form.elements.url, 'Ce forum figure déjà dans la vitrine.');
    if (!window.VitrineRegistry?.allowed()) return showError(null, 'Les envois sont actuellement indisponibles.');
    sending = true; submit.disabled = true; submit.textContent = 'Envoi en cours…';
    try {
      const entry = createRecord(checked.payload, 'VIT-SUG-' + crypto.randomUUID());
      await window.VitrineRegistry.send(entry);
      form.reset(); dialog.close();
      const toast = by('v-suggest-toast');
      clearTimeout(timer);
      toast.textContent = 'Merci pour votre suggestion ! L’équipe de Forumactif en prendra connaissance.';
      toast.hidden = false;
      timer = setTimeout(() => { toast.hidden = true; }, 6500);
    } catch (e) { showError(null, e.message || 'Impossible de transmettre la suggestion.'); }
    finally { sending = false; submit.textContent = 'Envoyer ma suggestion'; refresh(); }
  });
  refresh();
})();
