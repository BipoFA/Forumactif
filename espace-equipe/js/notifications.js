/* FdF V2027 — centre de notifications personnel de l'Espace Équipe.
 * Consomme le cache et le polling existants, sans accès supplémentaire aux registres.
 */
(function(){
'use strict';
if(window.FATeamNotificationCenter)return;
const paths={bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',pm:'M3 5h18v14H3zM3 6l9 7 9-7',reports:'M5 21V3m0 1h14l-3 5 3 5H5',signalements:'M12 3 2 20h20L12 3zM12 9v4m0 3h.01',vitrine:'M3 9l2-5h14l2 5M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 15v6h14v-6M10 21v-6h4v6',check:'m5 12 4 4L19 6',close:'m6 6 12 12M18 6 6 18'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const count=v=>v==='?'?1:Number.parseInt(v,10)||0;
const labels={pm:'Messagerie privée',reports:'Rapports de modération',signalements:'Signalements',vitrine:'Vitrine'};
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function safeAvatar(value){try{if(typeof value!=='string'||!value.trim())return '';const u=new URL(value,location.origin);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function memberLink(member){if(!member?.name||typeof member.name!=='string')return null;const a=element(/^\/u[1-9]\d*$/.test(member.href||'')?'a':'strong','tn-name',member.name.slice(0,100));if(a.tagName==='A'){a.href=member.href;a.target='_blank';a.rel='noopener';}if(typeof member.color==='string'&&/^(#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\))$/i.test(member.color)&&CSS.supports('color',member.color))a.style.setProperty('--tn-member',member.color);return a;}
function mount({root,host,select}){
 if(root.getElementById('teamNotificationToggle')||location.hostname!=='forum.forumactif.com')return;
 const top=root.querySelector('.top'),slot=element('div','tn-slot'),toggle=element('button','icon-button tn-toggle');toggle.type='button';toggle.id='teamNotificationToggle';toggle.setAttribute('aria-label','Notifications');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','teamNotificationPanel');toggle.innerHTML=icon('bell');const badge=element('span','staff-counter');badge.hidden=true;toggle.append(badge);slot.append(toggle);
 const panel=element('section','tn-panel');panel.id='teamNotificationPanel';panel.hidden=true;panel.setAttribute('aria-label','Centre de notifications');slot.append(panel);top.querySelector('.member').before(slot);slot.hidden=true;
 const style=document.createElement('style');style.textContent=`
 .tn-slot{position:relative;flex:none}.tn-slot[hidden],.tn-panel[hidden]{display:none!important}.tn-toggle{position:relative}.tn-toggle.has-unread{color:var(--group-ink)}.tn-toggle .staff-counter{background:#e9553c}
 :host(.tn-ready) .top #staffPm,:host(.tn-ready) .top #staffReports,:host(.tn-ready) .top .fdf-notice{display:none!important}
 .tn-panel{position:absolute;top:calc(100% + 13px);right:0;width:min(410px,calc(100vw - 20px));max-height:calc(100dvh - 85px);overflow:auto;overscroll-behavior:contain;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--group);border-radius:8px;box-shadow:0 12px 32px #0003;z-index:25}
 .tn-head{display:flex;align-items:center;gap:7px;justify-content:space-between;padding:13px;border-bottom:1px solid var(--line)}.tn-head h2{margin:0;font-size:17px}
 .tn-control{border:0;background:transparent;color:var(--blue);font:inherit;font-size:12px;cursor:pointer;padding:6px;display:inline-flex;align-items:center;gap:5px;text-align:left}.tn-control svg{width:17px;height:17px}.tn-control:disabled{opacity:.5;cursor:default}
 .tn-tabs{display:flex;gap:8px;padding:8px 13px;border-bottom:1px solid var(--line)}.tn-tabs button{border:0;background:none;color:var(--muted);font:inherit;font-size:13px;padding:5px 10px;border-radius:4px;cursor:pointer}.tn-tabs button[aria-pressed=true]{color:var(--group-ink);background:color-mix(in srgb,var(--group) 13%,var(--panel));font-weight:700}
 .tn-row{padding:11px 13px;display:flex;align-items:flex-start;gap:10px;border-bottom:1px solid var(--line);min-width:0}.tn-row.unread{background:color-mix(in srgb,var(--group) 7%,var(--panel))}
 .tn-avatar{width:36px;height:36px;flex:none;border-radius:50%;background:var(--soft);display:grid;place-items:center;overflow:hidden;color:var(--blue);font-weight:700}.tn-avatar img{width:100%;height:100%;object-fit:cover}.tn-avatar[data-kind=signalements]{color:var(--team-signal,#ad610c)}.tn-avatar[data-kind=vitrine]{color:var(--team-vitrine,#8253b4)}.tn-avatar[data-kind=reports]{color:#e9553c}
 .tn-text{min-width:0;flex:1;font-size:13px;line-height:1.45;overflow-wrap:anywhere}.tn-text p{margin:0 0 3px}.tn-text small{color:var(--muted);font-size:11px}.tn-name{color:var(--tn-member,var(--ink));font-weight:700;text-decoration:none}:host([data-theme=dark]) .tn-name{color:color-mix(in srgb,var(--tn-member,var(--ink)) 73%,#fff)}:host(:not([data-theme=dark])) .tn-name{color:color-mix(in srgb,var(--tn-member,var(--ink)) 82%,#000)}
 .tn-dot{width:8px;height:8px;border-radius:50%;background:var(--blue);margin-top:5px;flex:none}.tn-empty{padding:20px;text-align:center;color:var(--muted);font-size:13px}.tn-footer{padding:10px 13px;font-size:11px;color:var(--muted)}
 @media(max-width:760px){.tn-panel{position:fixed;right:8px;top:65px}.tn-head{flex-wrap:wrap}}
 `;root.append(style);
 let filter='all',state=null,visibleLimit=40;
 const api=()=>window.FDFModNotifications;
 function open(v){panel.hidden=!v;toggle.setAttribute('aria-expanded',String(v));if(v){window.dispatchEvent(new Event('fdf:close-member-menu'));api()?.refresh?.(true);render();panel.querySelector('button')?.focus();}else toggle.focus();}
 toggle.onclick=()=>open(panel.hidden);window.addEventListener('fdf:close-notifications',()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');});root.addEventListener('click',e=>{if(!panel.hidden&&!e.composedPath().includes(slot)){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}});root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();open(false);}});
 function go(entry){
  if(entry.kind==='signalements'){api()?.markSeen?.([entry.id]);open(false);select('signalements');return;}
  if(entry.kind==='vitrine'){api()?.markVitrineSeen?.([entry.id]);if(state.vitrineAccess&&entry.type!=='legacy'){const target=new URL(location.pathname,location.origin);target.searchParams.set('vitrinePost',entry.id);target.hash='vitrine';location.assign(target.href);}else window.open('/viewtopic?p='+entry.id+'#'+entry.id,'_blank','noopener');open(false);return;}
  window.open(entry.kind==='pm'?'/privmsg?folder=inbox':'/report','_blank','noopener');open(false);
 }
 function textFor(entry){if(entry.kind==='signalements')return ['Nouveau signalement',' a déposé un signalement.'];if(entry.type==='suggestion')return ['Nouvelle suggestion de forum',' a proposé '+(entry.title?'« '+entry.title+' »':'un forum')+'.'];if(entry.type==='report'||entry.type==='legacy')return ['Signalement de la vitrine',' a signalé '+(entry.title?'« '+entry.title+' »':'un forum référencé')+'.'];return ['Vitrine',''];}
 function refresh(){const next=api()?.snapshot?.();if(!next){return;}state=next;slot.hidden=false;host.classList.add('tn-ready');const vals=Object.values(state.counts),n=vals.reduce((s,v)=>s+count(v),0),lower=vals.some(v=>typeof v==='string');badge.hidden=n===0;badge.textContent=n>99?'99+':lower?n+'+':String(n);toggle.classList.toggle('has-unread',n>0);toggle.setAttribute('aria-label','Notifications'+(n?' ('+badge.textContent+')':''));
  for(const [kind,id] of [['signalements','openSignalements'],['vitrine','openVitrine']]){const title=root.getElementById(id)?.querySelector('strong');if(!title)continue;let label=title.querySelector('.team-card-count');if(!label){label=element('span','team-card-count');title.append(label);}label.textContent=count(state.counts[kind])?'· '+state.counts[kind]+' non lu(s)':'';}
  if(!panel.hidden)render();
 }
 function render(){if(!state)return;const focused=panel.getRootNode().activeElement;const focusKey=focused?.dataset?.focusKey;panel.replaceChildren();const head=element('div','tn-head'),title=element('h2','', 'Notifications'),mark=element('button','tn-control');mark.type='button';mark.dataset.focusKey='mark';mark.innerHTML=icon('check');mark.append('Marquer les alertes outils comme lues');const close=element('button','tn-control');close.type='button';close.dataset.focusKey='close';close.setAttribute('aria-label','Fermer');close.innerHTML=icon('close');close.onclick=()=>open(false);mark.disabled=!state.entries.some(e=>e.unread);mark.onclick=()=>{api()?.markSeen?.(state.entries.filter(e=>e.kind==='signalements'&&e.unread).map(e=>e.id));api()?.markVitrineSeen?.(state.entries.filter(e=>e.kind==='vitrine'&&e.unread).map(e=>e.id));};head.append(title,mark,close);panel.append(head);
 const tabs=element('div','tn-tabs');for(const [v,label] of [['all','Toutes'],['unread','Non lues']]){const b=element('button','',label);b.type='button';b.dataset.focusKey='filter-'+v;b.setAttribute('aria-pressed',String(filter===v));b.onclick=()=>{filter=v;visibleLimit=40;render();};tabs.append(b);}panel.append(tabs);
 const rows=[...['pm','reports'].filter(k=>count(state.counts[k])>0).map(k=>({kind:k,unread:true,aggregate:true})),...state.entries.filter(e=>filter==='all'||e.unread)];
 if(!rows.length)panel.append(element('p','tn-empty',Object.values(state.counts).every(v=>v===null)?'Chargement des notifications…':'Aucune notification'+(filter==='unread'?' non lue.':'.')));
 for(const entry of rows.slice(0,visibleLimit)){const row=element('div','tn-row'+(entry.unread?' unread':'')),avatar=element('span','tn-avatar');avatar.dataset.kind=entry.kind;const url=safeAvatar(entry.member?.avatar);avatar.innerHTML=icon(entry.kind);if(url){const img=document.createElement('img');img.src=url;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{avatar.innerHTML=icon(entry.kind);};avatar.replaceChildren(img);}const body=element('div','tn-text'),p=element('p'),link=memberLink(entry.member);
  if(entry.aggregate){p.textContent=state.counts[entry.kind]==='?'?'Nouveaux messages privés':state.counts[entry.kind]+' '+(entry.kind==='pm'?'message(s) privé(s) non lu(s)':'rapport(s) non lu(s)');}else{const [generic,phrase]=textFor(entry);if(link)p.append(link,document.createTextNode(phrase));else p.textContent=generic+(entry.title?' · '+entry.title:'');}
  const actions=element('div');const goButton=element('button','tn-control','Consulter');goButton.type='button';goButton.dataset.focusKey='go-'+entry.kind+'-'+entry.id;goButton.onclick=()=>go(entry);actions.append(goButton);if(entry.unread&&!entry.aggregate){const read=element('button','tn-control','Marquer comme lu');read.type='button';read.dataset.focusKey='read-'+entry.kind+'-'+entry.id;read.onclick=()=>entry.kind==='signalements'?api()?.markSeen?.([entry.id]):api()?.markVitrineSeen?.([entry.id]);actions.append(read);}body.append(p,element('small','',labels[entry.kind]),actions);row.append(avatar,body);if(entry.unread)row.append(element('span','tn-dot'));panel.append(row);
 }
 if(rows.length>visibleLimit){const more=element('button','tn-control','Afficher plus');more.type='button';more.onclick=()=>{visibleLimit+=40;render();};panel.append(more);}
 panel.append(element('div','tn-footer','Les MP et rapports restent non lus jusqu’à leur consultation native. La lecture d’une alerte ne modifie pas son traitement.'));
 if(focusKey)[...panel.querySelectorAll('[data-focus-key]')].find(e=>e.dataset.focusKey===focusKey)?.focus();
 }
 window.addEventListener('fdf:notifications-update',refresh);refresh();
}
window.FATeamNotificationCenter=Object.freeze({mount});
})();
