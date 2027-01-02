/* FdF V2027 — habillage du tableau de bord et accessibilité adaptée de Chemin de Noëlactif. */
(function(){
'use strict';
if(window.FATeamWorkspaceShell)return;
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const accessIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.5" r="1.4" fill="currentColor"/><path d="m6 10 6 1 6-1M12 11v4m0-1-3.5 5m3.5-5 3.5 5"/></svg>';
const defaults={size:100,font:'original',spacing:0,align:'original',cursor:'normal',contrast:false,motion:false,links:false,guide:false,speech:false};
const options=[
 ['contrast','Contraste renforcé'],['size','Taille du texte',[[100,'100 %'],[125,'125 %'],[150,'150 %'],[175,'175 %'],[200,'200 %']]],
 ['font','Police de lecture',[['original','Par défaut'],['simple','Arial'],['dyslexia','OpenDyslexic']]],
 ['spacing','Espacement du texte',[[0,'Par défaut'],[1,'Léger'],[2,'Moyen'],[3,'Large']]],
 ['align','Alignement du texte',[['original','Par défaut'],['left','Gauche'],['center','Centré'],['right','Droite']]],
 ['cursor','Taille du curseur',[['normal','Par défaut'],['large-dark','Grand noir'],['large-light','Grand blanc'],['xl-dark','Très grand noir'],['xl-light','Très grand blanc']]],
 ['links','Souligner les liens'],['guide','Guide de lecture'],['motion','Réduire les animations'],['speech','Lecture vocale']
];
function mount({root,host,select,applyTheme,frames,livePrefs,uid}){
 if(root.getElementById('teamMemberMenu'))return;
 const q=id=>root.getElementById(id),top=root.querySelector('.top'),brand=root.querySelector('.brand'),logo=brand.querySelector('.brandmark'),member=root.querySelector('.member');
 const style=document.createElement('style');style.textContent=`
 :host{--group-contrast:#fff}
 .top{padding:0 18px 0 0;background:var(--panel);gap:12px}
 .top .team-logo{align-self:stretch;width:112px;flex:none;border:0;border-radius:0;background:var(--group);display:grid;place-items:center;padding:0;cursor:pointer}
 .team-logo img{width:39px;height:39px;object-fit:contain;filter:drop-shadow(0 1px 2px #0005)}
 .shell:has(.layout.collapsed) .team-logo{width:64px}
 .layout{grid-template-columns:112px minmax(0,1fr)}
 .sidebar{background:var(--group);color:var(--group-contrast);border:0;padding:12px 6px}
 .sidebar .nav-group{margin:0 0 12px}.sidebar .nav-label{color:inherit;opacity:.8;text-align:center;padding:8px 0 4px;letter-spacing:.04em}
 .sidebar .nav-item{color:inherit;flex-direction:column;justify-content:center;text-align:center;gap:4px;padding:8px 4px;font-size:12px;min-height:53px;line-height:1.25;border-radius:5px}
 .sidebar .nav-item svg{color:inherit;width:23px;height:23px}
 .sidebar .nav-item[aria-current=page]{background:color-mix(in srgb,var(--group-contrast) 17%,transparent);color:inherit;box-shadow:inset 3px 0 var(--group-contrast)}
 .sidebar .nav-item:not([aria-current=page]):hover{background:color-mix(in srgb,var(--group-contrast) 12%,transparent)}
 .sidebar .nav-item:focus-visible{outline-color:var(--group-contrast)}
 .home-inner{max-width:1180px}.home{padding:26px clamp(16px,3vw,36px)}.home h1{font-size:27px}
 .team-welcome{background:linear-gradient(115deg,#176c94,#2493ad);color:#fff;border-radius:8px;padding:20px;margin-top:20px}.team-welcome strong{display:block;font-size:20px}.home .team-welcome p{color:#eaf8ff;font-size:13px;margin-top:3px}
 .home .tool-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:16px;margin-top:16px;align-items:start}
 .team-tools-col{display:grid;gap:16px;min-width:0}.team-tool-section{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:15px;min-width:0}
 .team-tool-section h2{font-size:17px;margin:0 0 8px}
 .team-tool-section .tool-card{position:relative;display:grid;grid-template-columns:38px minmax(0,1fr) auto;grid-template-rows:auto auto;gap:3px 10px;padding:12px 0;border:0;border-top:1px solid var(--line);border-radius:0;box-shadow:none;background:transparent;width:100%;align-items:center}
 .team-tool-section .tool-card:first-of-type{border-top:0}.team-tool-section .tool-card:hover{background:var(--soft)}
 .team-tool-section .tool-card .card-icon{grid-row:1/3;align-self:start;width:36px;height:36px;border-radius:7px}.team-tool-section .tool-card strong{font-size:14px}.team-tool-section .tool-card>span:not(.card-icon):not(.launch){grid-column:2;grid-row:2;font-size:12px;line-height:1.4}
 .team-tool-section .tool-card .launch{grid-column:3;grid-row:1/3;margin:0;font-size:0}.team-tool-section .tool-card .launch svg{width:19px;height:19px}
 .team-card-count{display:inline-flex!important;font-size:11px!important;align-items:center;color:var(--blue)!important;margin-left:7px}
 .member{position:relative;max-width:none}.team-member-button{background:none;border:0;display:flex;align-items:center;gap:7px;color:var(--ink);padding:0;min-width:0}.team-member-button>svg{width:14px;height:14px}
 .team-popover{position:absolute;top:calc(100% + 13px);right:0;z-index:20;width:min(340px,calc(100vw - 20px));max-height:calc(100dvh - 83px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--group);border-radius:8px;box-shadow:0 12px 32px #0003;padding:10px;color:var(--ink)}
 .team-popover[hidden],.team-access-guide[hidden]{display:none!important}.team-popover h2{font-size:17px;margin:0}.team-popover .menu-line{display:flex;width:100%;gap:10px;align-items:center;text-align:left;background:none;border:0;border-radius:6px;color:var(--ink);text-decoration:none;padding:11px 8px;font-size:14px}.team-popover .menu-line:hover,.team-popover .menu-line:focus-visible{background:color-mix(in srgb,var(--group) 12%,var(--panel))}
 .team-popover .menu-line svg{color:var(--group-ink);width:19px;height:19px}
 .team-access-head{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px}.team-access-head button{border:0;background:none;color:var(--ink);padding:5px;display:grid;place-items:center}
 .team-a11y-item{border:1px solid var(--line);border-radius:7px;margin:7px 0;padding:7px;background:var(--panel)}.team-a11y-item summary{cursor:pointer;padding:5px;font-weight:650}.team-a11y-item summary small{display:block;color:var(--muted);font-weight:400;margin-left:15px}
 .team-a11y-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:7px 0 0}.team-a11y-options button,.team-access-reset{background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:7px;color:var(--ink);font-size:12px;cursor:pointer}
 .team-a11y-options button[aria-pressed=true]{border-color:var(--group);background:color-mix(in srgb,var(--group) 13%,var(--panel));color:var(--group-ink);font-weight:700}
 .team-access-reset{width:100%;margin-top:7px}.team-access-status{font-size:12px;color:var(--muted)}.team-access-guide{position:fixed;left:0;right:0;top:50%;height:4px;background:#efb316;box-shadow:0 0 0 1px #000;pointer-events:none;z-index:50}
 @media(max-width:900px){.home .tool-grid{grid-template-columns:1fr}}
 @media(max-width:760px){.top{padding:0 8px 0 0;gap:6px}.top .team-logo,.shell:has(.layout.collapsed) .team-logo{width:50px}.team-logo img{width:32px;height:32px}.layout,.layout.collapsed{grid-template-columns:minmax(0,1fr)}.sidebar{width:min(245px,82vw);padding:12px 9px}.sidebar .nav-item,.layout.collapsed .nav-item{flex-direction:row;justify-content:flex-start;text-align:left;gap:10px;font-size:14px}.sidebar .nav-label{text-align:left;padding-left:9px}.team-member-button>svg{display:none}.team-popover{position:fixed;top:65px;right:8px}.home .team-welcome{padding:15px}}
 @media(max-width:520px){.top .brand{display:none}.top .member-name{display:none}.top .back{display:none}}
 `;root.append(style);
 const logoButton=document.createElement('button');logoButton.type='button';logoButton.className='team-logo';logoButton.setAttribute('aria-label','Retour au tableau de bord');logoButton.append(logo.querySelector('img'));logo.remove();top.prepend(logoButton);logoButton.onclick=()=>select('home');
 function groupContrast(){const c=getComputedStyle(root.querySelector('.sidebar')).backgroundColor.match(/[\d.]+/g);if(!c||c.length<3)return;const lin=n=>{n=Number(n)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;};const l=.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);const value=l>.179?'#111':'#fff';if(host.style.getPropertyValue('--group-contrast')!==value)host.style.setProperty('--group-contrast',value);}
 new MutationObserver(groupContrast).observe(host,{attributes:true,attributeFilter:['style','data-theme']});groupContrast();
 const grid=root.querySelector('.tool-grid'),welcome=document.createElement('div');welcome.className='team-welcome';const w=document.createElement('strong');w.textContent='Bienvenue, '+q('memberName').textContent+' !';const wp=document.createElement('p');wp.textContent='Votre espace de travail sur le Forum des Forums.';welcome.append(w,wp);grid.before(welcome);
 const left=document.createElement('div'),right=document.createElement('div');left.className=right.className='team-tools-col';
 function group(col,title,ids){const nodes=ids.map(q).filter(Boolean);if(!nodes.length)return;const section=document.createElement('section');section.className='team-tool-section';const h=document.createElement('h2');h.textContent=title;section.append(h,...nodes);col.append(section);}
 group(left,'Signalements',['openSignalements']);group(left,'Vitrine',['openVitrine']);group(right,'Modération',['openArchives','openSuggestions','openTrames']);group(right,'Entraide',['openDiagnostic']);grid.append(left,right);
 const trigger=document.createElement('button');trigger.type='button';trigger.className='team-member-button';trigger.setAttribute('aria-label','Mon espace personnel');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','teamMemberMenu');trigger.append(...member.childNodes);trigger.insertAdjacentHTML('beforeend',svg('m6 9 6 6 6-6'));member.append(trigger);
 const menu=document.createElement('section');menu.id='teamMemberMenu';menu.className='team-popover';menu.hidden=true;member.append(menu);
 function item(label,icon,action){const b=document.createElement('button');b.type='button';b.className='menu-line';b.innerHTML=icon;const t=document.createElement('span');t.textContent=label;b.append(t);b.onclick=action;return b;}
 const menuItems=document.createElement('div');menu.append(menuItems);
 if(Number.isSafeInteger(uid)&&uid>0){const a=document.createElement('a');a.className='menu-line';a.href='/u'+uid;a.target='_blank';a.rel='noopener';a.innerHTML=svg('M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8');a.append('Mon profil');menuItems.append(a);}
 if(livePrefs)menuItems.append(item('Personnaliser mon menu',svg('M4 7h16M4 12h16M4 17h16M8 5v4M16 10v4M10 15v4'),()=>{show(false);select('preferences');}));
 menuItems.append(item('Accessibilité',accessIcon,()=>{menuItems.hidden=true;access.hidden=false;access.querySelector('button').focus();}));
 const access=document.createElement('div');access.hidden=true;access.innerHTML='<div class="team-access-head"><button type="button" aria-label="Retour au menu">'+svg('m15 18-6-6 6-6')+'</button><h2>Accessibilité</h2><button type="button" aria-label="Fermer">'+svg('m6 6 12 12M18 6 6 18')+'</button></div><div class="team-access-options"></div><button type="button" class="team-access-reset">Réinitialiser les réglages</button><p class="team-access-status" role="status"></p>';menu.append(access);
 const [back,close]=access.querySelectorAll('.team-access-head button');back.onclick=()=>{access.hidden=true;menuItems.hidden=false;menuItems.lastElementChild.focus();};close.onclick=()=>show(false);
 function show(open){menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open){access.hidden=true;menuItems.hidden=false;menuItems.firstElementChild?.focus();window.dispatchEvent(new Event('fdf:close-notifications'));}else trigger.focus();}
 trigger.onclick=()=>show(menu.hidden);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.stopPropagation();show(false);}});root.addEventListener('click',e=>{if(!menu.hidden&&!e.composedPath().includes(member)){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}});window.addEventListener('fdf:close-member-menu',()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');});
 const key='fdf-workspace-access-v1:'+uid,state={...defaults};try{const saved=JSON.parse(localStorage.getItem(key));for(const [k,,values] of options){if((values||[[true],[false]]).some(v=>v[0]===saved?.[k]))state[k]=saved[k];}}catch{}
 const guide=document.createElement('div');guide.className='team-access-guide';guide.hidden=true;root.append(guide);
 const list=access.querySelector('.team-access-options');
 for(const [k,label,values] of options){const d=document.createElement('details');d.className='team-a11y-item';d.dataset.key=k;const summary=document.createElement('summary');summary.textContent=label;summary.append(document.createElement('small'));d.append(summary);const controls=document.createElement('div');controls.className='team-a11y-options';for(const [value,title] of values||[[false,'Désactivé'],[true,'Activé']]){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.value=String(value);b.onclick=()=>{state[k]=value;update();};controls.append(b);}d.append(controls);list.append(d);}
 let selection='';function remember(win){try{const t=String(win.getSelection()||'');if(t.trim())selection=t;}catch{}}
 const synth=window.speechSynthesis;const speech=list.querySelector('[data-key=speech] .team-a11y-options'),listen=document.createElement('button'),stop=document.createElement('button');listen.textContent='Lire la sélection';stop.textContent='Arrêter';listen.type=stop.type='button';speech.append(listen,stop);
 listen.onclick=()=>{if(!state.speech||!synth)return;if(!selection.trim()){access.querySelector('.team-access-status').textContent='Sélectionnez un texte de l’espace équipe.';return;}synth.cancel();const u=new SpeechSynthesisUtterance(selection);u.lang='fr-FR';synth.speak(u);};stop.onclick=()=>synth?.cancel();
 const originals=new Map(),observed=new WeakSet(),styleMap=new WeakMap();let timer;
 function schedule(){clearTimeout(timer);timer=setTimeout(apply,100);}
 function watch(tree){if(observed.has(tree))return;observed.add(tree);new MutationObserver(records=>{if(!state.contrast&&state.size===100&&state.font==='original'&&!state.spacing&&!state.links&&state.align==='original')return;if(records.some(r=>!r.target.closest?.('#teamMemberMenu,.team-access-guide,#teamNotificationPanel')&&r.type==='childList'&&[...r.addedNodes].some(n=>n.nodeType===3&&n.textContent.trim()||n.nodeType===1&&!n.matches('style,script'))))schedule();}).observe(tree,{childList:true,subtree:true});}
 function frameRoots(){const res=[root],seen=new Set();function visit(f){try{const d=f.contentDocument;if(!d?.body||seen.has(d))return;seen.add(d);res.push(d);for(const n of d.querySelectorAll('*'))if(n.shadowRoot)res.push(n.shadowRoot);for(const n of d.querySelectorAll('iframe'))visit(n);if(!observed.has(d)){d.addEventListener('selectionchange',()=>remember(d.defaultView));d.addEventListener('pointermove',e=>{if(state.guide)guide.style.top=Math.min(innerHeight-4,f.getBoundingClientRect().top+e.clientY+16)+'px';});}}catch{}}for(const f of frames)visit(f);return res;}
 function restore(){for(const [el,props] of originals){for(const [k,[v,p]] of Object.entries(props)){if(v)el.style.setProperty(k,v,p);else el.style.removeProperty(k);}}originals.clear();}
 function apply(){restore();const roots=frameRoots();for(const tree of roots){watch(tree);let css=styleMap.get(tree);if(!css){css=document.createElement('style');styleMap.set(tree,css);(tree.head||tree).append(css);}
 let rules='@font-face{font-family:FDFDys;src:url("https://cdn.jsdelivr.net/gh/antijingoist/open-dyslexic@master/woff/OpenDyslexic-Regular.woff") format("woff");font-display:swap}';
 if(state.motion)rules+='*{animation:none!important;transition:none!important;scroll-behavior:auto!important}';
 if(state.cursor!=='normal'){const light=state.cursor.includes('light'),w=state.cursor.startsWith('xl')?64:40;const cursor='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+w+'" viewBox="0 0 40 40"><path d="M4 2v31l8-8 6 12 6-3-6-12h12z" fill="'+(light?'white':'black')+'" stroke="'+(light?'black':'white')+'" stroke-width="2"/></svg>';rules+='*{cursor:url("data:image/svg+xml,'+encodeURIComponent(cursor)+'") 4 2,auto!important}';}
 if(css.textContent!==rules)css.textContent=rules;
 if(!state.contrast&&state.size===100&&state.font==='original'&&!state.spacing&&!state.links&&state.align==='original')continue;
 const work=[];for(const e of tree.querySelectorAll('*')){if(!e.style||e.closest('#teamMemberMenu,#teamNotificationPanel,svg,pre,code,kbd,samp,iframe,.sceditor-container')||/^(IMG|I|SCRIPT|STYLE|VIDEO|AUDIO|CANVAS)$/.test(e.tagName))continue;const c=getComputedStyle(e);if(/Ionicons|Material Icons|Material Symbols|FontAwesome|Font Awesome/i.test(c.fontFamily))continue;const direct=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.matches('input,textarea,select,button'),props={};
 if(direct&&state.size!==100)props['font-size']=parseFloat(c.fontSize)*state.size/100+'px';if(direct&&state.font!=='original')props['font-family']=state.font==='dyslexia'?'FDFDys,Arial,sans-serif':'Arial,Verdana,sans-serif';if(state.spacing&&direct){props['line-height']=[1.4,1.65,1.85,2][state.spacing];props['letter-spacing']=[0,.04,.08,.12][state.spacing]+'em';props['word-spacing']=[0,.1,.18,.25][state.spacing]+'em';}
 if(state.align!=='original'&&e.matches('p,li,td,textarea'))props['text-align']=state.align;
 if(state.links&&e.closest('a')){props['text-decoration']='underline';props['text-underline-offset']='3px';}
 if(state.contrast){props.color=e.closest('a')?'#ffeb00':'#fff';if(c.backgroundColor!=='rgba(0, 0, 0, 0)'||e.matches('input,button,textarea,select'))props['background-color']='#000';if(c.backgroundImage!=='none'&&!c.backgroundImage.includes('url('))props['background-image']='none';props['border-color']='#fff';}
 if(Object.keys(props).length)work.push([e,props]);}for(const [e,props] of work){const saved={};for(const [k,v] of Object.entries(props)){saved[k]=[e.style.getPropertyValue(k),e.style.getPropertyPriority(k)];e.style.setProperty(k,v,'important');}originals.set(e,saved);}}
 guide.hidden=!state.guide;}
 function update(){for(const d of list.querySelectorAll('details')){for(const b of d.querySelectorAll('[data-value]')){const active=b.dataset.value===String(state[d.dataset.key]);b.setAttribute('aria-pressed',String(active));if(active)d.querySelector('small').textContent=b.textContent;}}listen.disabled=!state.speech||!synth;if(!state.speech)synth?.cancel();try{localStorage.setItem(key,JSON.stringify(state));}catch{}apply();}
 access.querySelector('.team-access-reset').onclick=()=>{Object.assign(state,defaults);selection='';update();};
 document.addEventListener('selectionchange',()=>{try{const t=String(root.getSelection?.()||window.getSelection());if(t.trim())selection=t;}catch{}});
 root.addEventListener('pointermove',e=>{if(state.guide)guide.style.top=Math.min(innerHeight-4,e.clientY+16)+'px';});
 root.addEventListener('keydown',e=>{if(state.guide&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)&&!e.target.matches('input,textarea,select,[contenteditable=true]')){e.preventDefault();guide.style.top=Math.max(0,Math.min(innerHeight-4,guide.getBoundingClientRect().top+(e.key==='ArrowUp'?-20:20)))+'px';}});
 for(const f of frames)f.addEventListener('load',()=>{schedule();setTimeout(schedule,800);setTimeout(schedule,2200);});
 update();
}
window.FATeamWorkspaceShell=Object.freeze({mount});
})();
