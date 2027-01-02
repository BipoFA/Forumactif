/* FdF V2027 — habillage du tableau de bord et accessibilité adaptée de Chemin de Noëlactif. */
(function(){
'use strict';
if(window.FATeamWorkspaceShell)return;
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const accessIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.5" r="1.4" fill="currentColor"/><path d="m6 10 6 1 6-1M12 11v4m0-1-3.5 5m3.5-5 3.5 5"/></svg>';
const defaults={size:100,font:'original',spacing:0,align:'original',cursor:'normal',contrast:false,motion:false,links:false,guide:false,speech:false};
const options=[
 ['theme','Thème d’affichage',[['light','Clair'],['dark','Sombre']]],
 ['contrast','Contraste renforcé'],['size','Taille du texte',[[100,'100 %'],[125,'125 %'],[150,'150 %'],[175,'175 %'],[200,'200 %']]],
 ['font','Police de lecture',[['original','Par défaut'],['simple','Arial'],['dyslexia','OpenDyslexic']]],
 ['spacing','Espacement du texte',[[0,'Par défaut'],[1,'Léger'],[2,'Moyen'],[3,'Large']]],
 ['align','Alignement du texte',[['original','Par défaut'],['left','Gauche'],['center','Centré'],['right','Droite']]],
 ['cursor','Taille du curseur',[['normal','Par défaut'],['large-dark','Grand noir'],['large-light','Grand blanc'],['xl-dark','Très grand noir'],['xl-light','Très grand blanc']]],
 ['links','Souligner les liens'],['guide','Guide de lecture'],['motion','Réduire les animations'],['speech','Lecture vocale']
];
const welcomeHour=new Intl.DateTimeFormat('fr-FR',{hour:'numeric',hourCycle:'h23',timeZone:'Europe/Paris'});
const welcomeDay=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'});
function welcomeFor(now){const hour=Number(welcomeHour.formatToParts(now).find(part=>part.type==='hour')?.value),text=welcomeDay.format(now);return {greeting:hour>=18||hour<5?'Bonsoir, ':'Bonjour, ',date:text.charAt(0).toUpperCase()+text.slice(1)};}
function mount({root,host,select,applyTheme,frames,livePrefs,uid}){
 if(root.getElementById('teamMemberMenu'))return;
 const q=id=>root.getElementById(id),top=root.querySelector('.top'),brand=root.querySelector('.brand'),logo=brand.querySelector('.brandmark'),member=root.querySelector('.member');
 const style=document.createElement('style');style.textContent=`
 :host{--group-contrast:#fff;--sidebar-blue:#369fcf;--brand-actif:#2e3133;--toolbar-button:#2e3133;--toolbar-hover:#000;--welcome-bg:#e4e9ec;--welcome-line:#bdc9d0}
 :host([data-theme=dark]){--sidebar-blue:#1c2936;--brand-actif:#e5e7eb;--toolbar-button:#41474d;--toolbar-hover:#000;--welcome-bg:#20343f;--welcome-line:#39515e}
 .shell{grid-template-columns:94px minmax(0,1fr);grid-template-rows:66px minmax(0,1fr)}
 .shell:has(.layout.collapsed){grid-template-columns:58px minmax(0,1fr)}
 .layout,.layout.collapsed{display:contents}
 .top{grid-column:2;grid-row:1;padding:0 18px;background:var(--panel);gap:12px;border-bottom-color:transparent}
 .content{grid-column:2;grid-row:2;min-height:0;min-width:0}
 .top .brand{gap:9px}.top .brand strong{color:#369fcf}.top .brand strong .team-brand-actif{color:var(--brand-actif)}
 .top .back,.top #themeToggle,.top #teamNotificationToggle{background:var(--toolbar-button);color:#fff;border:0;border-radius:3px;height:36px}
 .top .back{padding:0 10px;font-weight:650}.top #themeToggle,.top #teamNotificationToggle{width:36px}
 .top .back:hover,.top #themeToggle:hover,.top #teamNotificationToggle:hover,.top .back:focus-visible,.top #themeToggle:focus-visible,.top #teamNotificationToggle:focus-visible{background:var(--toolbar-hover);color:#fff}
 .top .team-logo{display:grid;place-items:center;flex:none;width:38px;height:38px;padding:0;border:0;border-radius:0;background:transparent;cursor:pointer}
 .team-logo img{width:36px;height:36px;object-fit:contain}
 .team-mobile-toggle{display:none!important}
 .sidebar,.layout.collapsed .sidebar{grid-column:1;grid-row:1/3;min-height:0;min-width:0;background:var(--sidebar-blue);color:#fff;border:0;padding:5px 5px 8px;display:flex;flex-direction:column;overflow:hidden}
 .team-nav-list{display:flex;flex-direction:column;gap:3px;flex:1;min-height:0;overflow:auto;scrollbar-width:thin}
 .sidebar .nav-group{display:contents;margin:0}.sidebar .nav-label{display:none!important}
 .sidebar .nav-item,.layout.collapsed .sidebar .nav-item{width:100%;flex-direction:column;justify-content:center;text-align:center;gap:4px;padding:9px 3px;font-size:11px;min-height:63px;line-height:1.18;border-radius:0;color:#fff;background:transparent;text-shadow:0 1px 2px #16445d90}
 .sidebar .nav-item svg{color:#fff;width:23px;height:23px;filter:drop-shadow(0 1px 1px #0002)}
 .sidebar .nav-item[aria-current=page]{background:transparent;color:#fff;box-shadow:inset 3px 0 #fff;font-weight:700}
 :host([data-theme=dark]) .sidebar .nav-item[aria-current=page]{background:transparent;color:#78c9e8;box-shadow:inset 3px 0 #369fcf}
 .sidebar .nav-item[aria-current=page] svg{color:inherit}
 .sidebar .nav-item:not([aria-current=page]):hover{background:transparent;color:#16445d;box-shadow:none}.sidebar .nav-item:not([aria-current=page]):hover svg{color:inherit}.sidebar .nav-item span{text-decoration:none}
 :host([data-theme=dark]) .sidebar .nav-item:not([aria-current=page]):hover{color:#78c9e8;background:transparent}
 .sidebar .nav-item:focus-visible,.sidebar #menuToggle:focus-visible{outline-color:#fff;outline-offset:-2px}
 .sidebar #menuToggle{margin:8px auto 0;width:38px;height:36px;min-height:36px;background:transparent;color:#fff;border:0;border-radius:0}
 .sidebar #menuToggle:hover{background:transparent;color:#e5f4fc;opacity:.8}
 .layout.collapsed .sidebar .nav-item span{display:none}.layout.collapsed .sidebar .nav-item{min-height:48px}
 .sidebar #menuToggle svg{width:20px;height:20px}
 .shell:has(.layout.collapsed) .sidebar #menuToggle svg{transform:rotate(180deg)}
 .home-inner{max-width:1180px}.home{padding:26px clamp(16px,3vw,36px)}.home h1{font-size:27px;font-weight:680;letter-spacing:-.55px;line-height:1.2}

 .home .tool-grid{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);gap:14px;margin:0;align-items:start}
  .team-tools-col{display:grid;gap:14px;min-width:0}.team-tool-section{position:relative;isolation:isolate;overflow:hidden;background:var(--card-bg,var(--panel));border:1px solid color-mix(in srgb,var(--card-color,var(--line)) 22%,var(--line));border-radius:7px;padding:15px;min-width:0}
 .team-tool-section[data-tool=signalements]{--card-color:#ad610c;--card-bg:#f8eddf}
 .team-tool-section[data-tool=vitrine]{--card-color:#8253b4;--card-bg:#f1e9fa}
 .team-tool-section[data-tool=moderation]{--card-color:#84c754;--card-bg:#edf7e5}
 .team-tool-section[data-tool=entraide]{--card-color:#ecb520;--card-bg:#fcf4dc}
 .team-tool-section[data-tool=personal]{--card-color:#369fcf;--card-bg:#e3f2f9}
 :host([data-theme=dark]) .team-tool-section[data-tool]{--card-bg:color-mix(in srgb,var(--card-color) 12%,var(--panel))}
 :host([data-theme=dark]) .team-tool-section[data-tool=signalements]{--card-color:#ffb75a}
 :host([data-theme=dark]) .team-tool-section[data-tool=vitrine]{--card-color:#d2a8ff}
 .team-tool-section>.team-watermark{position:absolute;z-index:0;pointer-events:none;right:13px;bottom:4px;width:min(144px,40%);height:auto;max-height:88%;opacity:.11;color:var(--card-color);stroke-width:1.35;filter:none}
 .team-tool-section>:not(.team-watermark){position:relative;z-index:1}
 :host .team-tool-section[data-tool] .card-icon,:host .team-tool-section[data-tool] #openSignalements .card-icon,:host .team-tool-section[data-tool] #openVitrine .card-icon{color:var(--card-color);background:transparent}
 .team-tool-section[data-tool]>.team-panel-heading>svg,.team-tool-section[data-tool] .team-recent-icon,.team-tool-section[data-tool] .launch svg,.team-tool-section[data-tool] .team-heading-action>svg{color:var(--card-color)}
 .team-tool-section[data-tool] .tool-card:hover{background:color-mix(in srgb,var(--card-color) 9%,transparent)}
 :host([data-theme=dark]) .team-tool-section>.team-watermark{opacity:.13}

 .team-welcome{background:var(--welcome-bg);color:var(--ink);border-radius:7px;padding:18px;display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:12px 14px}
 .team-welcome strong{display:block;font-size:23px;letter-spacing:-.4px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.team-welcome-name{color:var(--group)}.home .team-welcome p{color:var(--ink);font-size:13px;margin-top:4px}
 .team-welcome-avatar{width:64px;height:64px;border-radius:50%;background:var(--panel);color:var(--group);display:grid;place-items:center;overflow:hidden;font-size:25px;font-weight:700;flex:none}.team-welcome-avatar img{width:100%;height:100%;object-fit:cover}
 .team-welcome-date{grid-column:1/-1;display:flex;align-items:center;gap:7px;padding-top:10px;border-top:1px solid var(--welcome-line);color:var(--muted);font-size:12px}.team-welcome-date svg{width:17px;height:17px}
 .team-panel-heading{display:flex;align-items:center;gap:9px;margin:0 0 11px}.team-panel-heading h2{flex:1;font-size:16px;letter-spacing:-.2px;font-weight:650;margin:0;color:var(--ink)}.team-panel-heading>svg{color:var(--blue);width:19px;height:19px}
 .team-tool-section .tool-card{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr) auto;grid-template-rows:auto auto;gap:3px 10px;padding:11px 0;border:0;border-top:1px solid var(--line);border-radius:0;box-shadow:none;background:transparent;width:100%;align-items:center}
 .team-tool-section .tool-card:first-of-type{border-top:0}.team-tool-section .tool-card:hover{background:var(--soft)}
 .team-tool-section .tool-card .card-icon{grid-row:1/3;align-self:start;width:32px;height:32px;border-radius:6px}.team-tool-section .tool-card .card-icon svg{width:18px;height:18px}
 .team-tool-section .tool-card strong{font-size:13px;font-weight:650}.team-tool-section .tool-card>span:not(.card-icon):not(.launch){grid-column:2;grid-row:2;font-size:12px;line-height:1.4}
 .team-tool-section .tool-card .launch{grid-column:3;grid-row:1/3;margin:0;font-size:0}.team-tool-section .tool-card .launch svg{width:17px;height:17px}
 .team-heading-action{display:flex;align-items:center;gap:8px;flex:1;min-width:0;color:var(--ink);border:0;background:none;padding:0;text-align:left;cursor:pointer;font:inherit}
 .team-heading-action .card-icon{width:19px;height:19px;color:var(--blue);display:grid;place-items:center;flex:none}.team-heading-action .card-icon svg{width:19px;height:19px}
 .team-heading-action strong{font-size:16px;letter-spacing:-.2px;font-weight:650;flex:1;min-width:0}.team-heading-action .launch{font-size:12px;font-weight:650;color:var(--card-color,var(--blue));display:flex;gap:4px;align-items:center;white-space:nowrap}.team-heading-action .launch svg{width:15px;height:15px}
 .team-card-count{display:none!important}
 .team-home-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;padding:7px 0 12px;border-bottom:1px solid color-mix(in srgb,var(--card-color) 20%,var(--line))}
 .team-home-stat{min-width:0;padding:5px 6px;background:transparent;text-align:center}
 .team-home-stat+.team-home-stat{border-left:1px solid color-mix(in srgb,var(--card-color) 20%,var(--line))}
 .team-home-stat-number{display:flex;align-items:center;justify-content:center;gap:7px;color:var(--stat-tone)}.team-home-stat-number svg{width:20px;height:20px;color:inherit;flex:none}
 .team-home-stat strong{font-size:25px;line-height:1.2;font-weight:700;display:block;color:inherit;font-variant-numeric:tabular-nums}
 .team-home-stat strong{position:relative;min-width:2ch;min-height:1.2em;text-align:center}
 .team-home-stat strong[data-loading]{color:transparent;width:2ch}
 .team-home-stat strong[data-loading]::after{content:'';position:absolute;inset:calc(50% - 9px) 0 auto;height:18px;border-radius:4px;background:color-mix(in srgb,var(--stat-tone) 20%,transparent);animation:team-skeleton 1.4s ease-in-out infinite alternate}
 @keyframes team-skeleton{from{opacity:.55}to{opacity:1}}
 @media(prefers-reduced-motion:reduce){.team-home-stat strong[data-loading]::after,.team-recent-skeleton .team-skeleton-bar{animation:none!important}}
 :host(.team-reduced-motion) .team-home-stat strong[data-loading]::after,:host(.team-reduced-motion) .team-recent-skeleton .team-skeleton-bar{animation:none!important}
 .team-home-stat span{font-size:11px;color:var(--muted);display:block;overflow-wrap:anywhere;line-height:1.3;margin-top:3px}
 .team-home-sub{font-size:12px;color:var(--muted);margin:11px 0 5px}
 .team-home-recent{min-width:0}.team-home-recent .team-recent-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line);min-width:0}
 .team-home-recent .team-recent-row:first-child{border-top:0}.team-recent-icon{width:32px;height:32px;border-radius:6px;display:grid;place-items:center;background:transparent;color:var(--card-color);flex:none}.team-recent-icon svg{width:18px;height:18px}
 .team-recent-copy{flex:1;min-width:0}.team-recent-copy strong{font-size:12px;font-weight:650;display:block;overflow-wrap:anywhere}.team-recent-copy small{color:var(--muted);font-size:11px;display:block;margin-top:2px}
 .team-recent-state{font-size:10px;font-weight:650;border-radius:4px;padding:3px 6px;white-space:nowrap;background:color-mix(in srgb,var(--stat-tone,var(--blue)) 15%,transparent);color:var(--stat-tone,var(--blue))}
 .team-home-status{font-size:11px;color:var(--muted);margin-top:7px;line-height:1.35}
 .team-home-status:empty,.team-home-status[data-loading]{position:absolute!important;width:1px;height:1px;padding:0;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
 .team-tool-section[data-tool=signalements] .team-home-recent{min-height:110px}
 .team-tool-section[data-tool=signalements] .team-recent-row{min-height:55px}
 .team-recent-skeleton .team-skeleton-bar{display:block;border-radius:3px;height:9px;background:color-mix(in srgb,var(--card-color) 20%,transparent);animation:team-skeleton 1.4s ease-in-out infinite alternate}
 .team-recent-skeleton .team-skeleton-bar+ .team-skeleton-bar{margin-top:7px;height:8px;width:40%}
 .team-recent-skeleton .team-recent-copy{max-width:70%}
 .team-recent-skeleton .team-recent-copy .team-skeleton-bar:first-child{width:75%}
 .member{position:relative;max-width:none}.team-member-button{background:none;border:0;display:flex;align-items:center;gap:7px;color:var(--ink);padding:0;min-width:0}.team-member-button>svg{width:14px;height:14px}
 .team-popover{position:absolute;top:calc(100% + 13px);right:0;z-index:20;width:min(240px,calc(100vw - 20px));max-height:calc(100dvh - 83px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--group);border-radius:8px;box-shadow:0 12px 32px #0003;padding:10px;color:var(--ink)}
 .team-popover[hidden],.team-access-guide[hidden]{display:none!important}.team-popover h2{font-size:17px;margin:0}.team-popover .menu-line{display:flex;width:100%;gap:10px;align-items:center;text-align:left;background:none;border:0;border-radius:6px;color:var(--ink);text-decoration:none;padding:11px 8px;font-size:14px}.team-popover .menu-line:hover,.team-popover .menu-line:focus-visible{background:color-mix(in srgb,var(--group) 12%,var(--panel))}
 .team-popover .menu-line svg{color:var(--group-ink);width:19px;height:19px}
 :host(.team-theme-in-access) .top #themeToggle{display:none!important}
 .team-popover.is-access{width:min(410px,calc(100vw - 20px));padding:0;border-top:1px solid var(--line);--access-blue:#369fcf;--access-hover:#267c9f}
 :host([data-theme=dark]) .team-popover.is-access{--access-blue:#246b8e;--access-hover:#307fa4}
 .team-access-head{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:7px;padding:10px 13px;background:var(--access-blue);color:#fff}
 .team-access-head h2{flex:1;color:#fff}.team-access-head button{border:0;background:transparent;color:#fff;padding:7px;border-radius:4px;display:grid;place-items:center;box-shadow:none}
 .team-access-head button svg{width:17px;height:17px}
 .team-access-head button:hover,.team-access-head button:focus-visible{background:var(--access-hover);outline:0}
 .team-access-head button:last-child:hover,.team-access-head button:last-child:focus-visible{background:#c65b5b}
 .team-access-options{padding:0 13px}
 .team-popover.is-access .team-a11y-item{border:0;border-bottom:1px solid var(--line);border-radius:0;margin:0;padding:7px 0;background:transparent}
 .team-popover.is-access .team-a11y-item:last-child{border-bottom:0}
 .team-popover.is-access .team-a11y-item summary{cursor:pointer;padding:7px 5px}
 .team-popover.is-access .team-a11y-item summary:focus-visible,.team-popover.is-access .team-a11y-options button:focus-visible{outline:2px solid #369fcf;outline-offset:1px}
 .team-a11y-item{border:1px solid var(--line);border-radius:7px;margin:7px 0;padding:7px;background:var(--panel)}.team-a11y-item summary{cursor:pointer;padding:5px;font-weight:650}.team-a11y-item summary small{display:block;color:var(--muted);font-weight:400;margin-left:15px}
 .team-a11y-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:7px 0 0}.team-a11y-options button,.team-access-reset{background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:7px;color:var(--ink);font-size:12px;cursor:pointer}
 .team-a11y-options button:hover:not(:disabled){background:color-mix(in srgb,#369fcf 16%,var(--panel));border-color:#369fcf}
 .team-a11y-options button[aria-pressed=true]{border-color:var(--access-blue);background:var(--access-blue);color:#fff;font-weight:700}
 .team-a11y-options button[aria-pressed=true]:hover{background:var(--access-hover);border-color:var(--access-hover)}
 .team-access-reset{width:100%;margin:0;border:0;border-radius:0;background:var(--access-blue);color:#fff;font-weight:700;padding:10px 13px}
 .team-access-reset:hover,.team-access-reset:focus-visible{background:var(--access-hover);outline-offset:-3px}
 .team-access-status{font-size:12px;color:var(--muted);margin:0;padding:7px 13px}.team-access-status:empty{display:none}.team-access-guide{position:fixed;left:0;right:0;top:50%;height:4px;background:#efb316;box-shadow:0 0 0 1px #000;pointer-events:none;z-index:50}
 @media(max-width:760px){.home .tool-grid{grid-template-columns:1fr}}
 @media(max-width:420px){.team-home-stats{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:8px}.team-home-stat:nth-child(odd){border-left:0}.team-panel-heading strong{font-size:14px}.team-recent-state{white-space:normal}}
 @media(max-width:760px){
 .shell,.shell:has(.layout.collapsed){grid-template-columns:minmax(0,1fr);grid-template-rows:60px minmax(0,1fr)}
 .top{grid-column:1;grid-row:1;padding:0 8px;gap:7px}.content{grid-column:1;grid-row:2}
 .team-mobile-toggle{display:grid!important;flex:none}
 .top .team-logo{width:33px;height:33px}.team-logo img{width:31px;height:31px}
 .sidebar,.layout.collapsed .sidebar{position:fixed;inset:0 auto 0 0;width:min(245px,82vw);padding:10px 8px;z-index:4}
 .layout.mobile-open .sidebar{visibility:visible;transform:translateX(0)}
 .layout.mobile-open .scrim{position:fixed;inset:0}
 .sidebar .nav-item,.layout.collapsed .sidebar .nav-item{flex-direction:row;justify-content:flex-start;text-align:left;gap:10px;font-size:14px;min-height:46px;padding:9px}
 .layout.collapsed .sidebar .nav-item span{display:block}
 .team-member-button>svg{display:none}.team-popover{position:fixed;top:65px;right:8px}.home .team-welcome{padding:15px}
 }
 @media(max-width:520px){.top .brand{display:flex;min-width:0;gap:5px}.top .brand>div:not(.brandmark){display:block}.top .brand strong{font-size:14px}.top .brand small{font-size:9px}.top .member-name{display:none}.top .back{display:none}.top .icon-button,.top #themeToggle,.top #teamNotificationToggle{width:33px;height:33px}}
 @media(max-width:350px){.top .brand small{display:none}.top .team-logo{width:27px}.team-logo img{width:25px;height:25px}.top{gap:4px}}
 `;root.append(style);
 const brandName=brand.querySelector('strong');const actif=document.createElement('span');actif.className='team-brand-actif';actif.textContent='actif';brandName.replaceChildren('Forum',actif);
 const logoButton=document.createElement('button');logoButton.type='button';logoButton.className='team-logo';logoButton.setAttribute('aria-label','Retour au tableau de bord');logoButton.append(logo.querySelector('img'));logo.replaceWith(logoButton);logoButton.onclick=()=>select('home');
 const sidebar=q('sidebar'),menuToggle=q('menuToggle'),navList=document.createElement('div');navList.className='team-nav-list';
 navList.append(...sidebar.querySelectorAll('.nav-group'));sidebar.append(navList);
 const shortLabels={home:'Accueil',preferences:'Mon menu',diagnostic:'Diagnostic',archives:'Archives',signalements:'Signalements',suggestions:'Suggestions',trames:'Trames',vitrine:'Vitrine'};
 for(const button of navList.querySelectorAll('.nav-item')){const label=shortLabels[button.dataset.page];if(label)button.querySelector('span').textContent=label;}
 sidebar.append(menuToggle);menuToggle.innerHTML=svg('M4 5h16v14H4zM10 5v14m7-10-3 3 3 3');
 const mobileToggle=document.createElement('button');mobileToggle.type='button';mobileToggle.className='icon-button team-mobile-toggle';mobileToggle.setAttribute('aria-controls','sidebar');mobileToggle.innerHTML=svg('M4 6h16M4 12h16M4 18h16');mobileToggle.onclick=()=>menuToggle.click();top.prepend(mobileToggle);
 function syncMobile(){for(const key of ['aria-expanded','aria-label'])mobileToggle.setAttribute(key,menuToggle.getAttribute(key)||'');}
 new MutationObserver(syncMobile).observe(menuToggle,{attributes:true,attributeFilter:['aria-expanded','aria-label']});syncMobile();
 const grid=root.querySelector('.tool-grid'),home=q('home'),inner=grid.parentElement;
 inner.querySelector('h1')?.remove();inner.querySelector('p')?.remove();
 const left=document.createElement('div'),right=document.createElement('div');left.className=right.className='team-tools-col';
 const welcome=document.createElement('div');welcome.className='team-welcome';
 const avatar=document.createElement('span');avatar.className='team-welcome-avatar';avatar.setAttribute('aria-hidden','true');
 const welcomeText=document.createElement('div'),w=document.createElement('strong'),greeting=document.createTextNode(''),username=document.createElement('span');username.className='team-welcome-name';w.append(greeting,username,' !');
 const wp=document.createElement('p');wp.textContent='Content de te retrouver sur le Forum des Forums.';welcomeText.append(w,wp);
 const date=document.createElement('div');date.className='team-welcome-date';date.innerHTML=svg('M4 5h16v16H4zM8 3v4M16 3v4M4 10h16');const dateText=document.createElement('time');date.append(dateText);
 const source=q('initial'),memberName=q('memberName');
 function syncWelcomeIdentity(){username.textContent=memberName.textContent;const initial=memberName.textContent.trim().charAt(0).toUpperCase();const src=source.querySelector('img')?.src;if(src){if(avatar.querySelector('img')?.src===src)return;const img=document.createElement('img');img.alt='';img.onerror=()=>{avatar.textContent=initial;};avatar.replaceChildren(img);img.src=src;}else avatar.textContent=initial;}
 const observer=new MutationObserver(syncWelcomeIdentity);observer.observe(source,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});observer.observe(memberName,{childList:true,subtree:true,characterData:true});syncWelcomeIdentity();
 function syncWelcomeDate(){const value=welcomeFor(new Date());if(greeting.nodeValue!==value.greeting)greeting.nodeValue=value.greeting;if(dateText.textContent!==value.date)dateText.textContent=value.date;}
 syncWelcomeDate();setInterval(syncWelcomeDate,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncWelcomeDate();});window.addEventListener('focus',syncWelcomeDate);window.addEventListener('pageshow',syncWelcomeDate);
 welcome.append(avatar,welcomeText,date);left.append(welcome);
 const panel=(col)=>{const section=document.createElement('section');section.className='team-tool-section';col.append(section);return section;};
 const uiIcons={mod:'M12 22c5-2 8-7 8-12V5l-8-3-8 3v5c0 5 3 10 8 12z',help:'M14.7 6.3a5 5 0 0 0-6.6 6.6l-5 5a2 2 0 1 0 2.8 2.8l5-5a5 5 0 0 0 6.6-6.6l-3.2 3.2-2.6-2.6z',user:'M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8',file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',globe:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20',arrow:'m9 18 6-6-6-6',sliders:'M4 7h16M4 12h16M4 17h16M8 5v4M16 10v4M10 15v4'};
 function decoratePanel(section,kind,source){section.dataset.tool=kind;if(!source)return;const mark=source.cloneNode(true);mark.classList.add('team-watermark');mark.setAttribute('aria-hidden','true');mark.setAttribute('focusable','false');mark.removeAttribute('id');section.prepend(mark);}
 function headingFor(section,title,icon){const head=document.createElement('div');head.className='team-panel-heading';head.innerHTML=svg(uiIcons[icon]);const h=document.createElement('h2');h.textContent=title;head.append(h);section.append(head);}
 function tile(section,id,description){const button=q(id);if(!button)return;const desc=button.querySelector('strong+span');if(desc)desc.textContent=description;section.append(button);}
 function group(title,icon,items){if(!items.some(x=>q(x[0])))return;const section=panel(right);headingFor(section,title,icon);decoratePanel(section,icon==='mod'?'moderation':'entraide',section.querySelector('.team-panel-heading>svg'));for(const [id,desc] of items)tile(section,id,desc);}
 function statPanel(id,options){const button=q(id);if(!button)return null;const section=panel(left),head=document.createElement('div');head.className='team-panel-heading';button.className='team-heading-action';const desc=button.querySelector('strong+span');if(desc)desc.remove();const launch=button.querySelector('.launch');if(launch){launch.textContent='Ouvrir';launch.insertAdjacentHTML('beforeend',svg('M4 12h16m-6-6 6 6-6 6'));}head.append(button);section.append(head);decoratePanel(section,id==='openSignalements'?'signalements':'vitrine',button.querySelector('.card-icon svg'));const statGrid=document.createElement('div');statGrid.className='team-home-stats';statGrid.setAttribute('aria-busy','true');const cells=new Map();for(const [key,label,color,iconPath] of options){const tile=document.createElement('div');tile.className='team-home-stat';tile.style.setProperty('--stat-tone',color);const count=document.createElement('strong');count.textContent='—';count.dataset.loading='';const text=document.createElement('span');text.textContent=label;const number=document.createElement('div');number.className='team-home-stat-number';number.innerHTML=svg(iconPath);number.append(count);tile.append(number,text);statGrid.append(tile);cells.set(key,count);}section.append(statGrid);const status=document.createElement('div');status.className='team-home-status';status.setAttribute('role','status');section.append(status);return {section,cells,status,statGrid};}
 // Statuts et tracés SVG repris des outils métier : sig-tone-0…3 / vg-tone-0…3.
 const sigOptions=[['En attente','En attente','#d69b24','M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2'],['En cours','En cours','#278ec0','M3 12a9 9 0 1 0 2.5-6.2L3 8M3 3v5h5M12 7v5l3 2'],['Traité','Traité','#70a83e','M4 12l5 5L20 6'],['Rejeté','Rejeté','#df6552','M6 6l12 12M18 6 6 18']];
 const sig=statPanel('openSignalements',sigOptions);
 const vit=statPanel('openVitrine',[['new','Nouvelles','#8253b4','M4 4h16l2 10v6H2v-6zM2 14h6l2 3h4l2-3h6'],['study','En cours d’étude','#278ec0','M3 12a9 9 0 1 0 2.5-6.2L3 8M3 3v5h5M12 7v5l3 2'],['done','Études terminées','#d69b24','M4 12l5 5L20 6'],['referenced','À référencer','#70a83e','M4 4h16v16H4zM8 12l3 3 5-6']]);
 const types={archive:'Archive',support:'Entraide',tutorial:'Tutoriels et astuces',other:'Autre sujet'};
 function recentRow(title,description,icon,state){const row=document.createElement('div');row.className='team-recent-row';const image=document.createElement('div');image.className='team-recent-icon';image.innerHTML=svg(icon);const copy=document.createElement('div');copy.className='team-recent-copy';const strong=document.createElement('strong');strong.textContent=title;const sub=document.createElement('small');sub.textContent=description;copy.append(strong,sub);row.append(image,copy);if(state){const badge=document.createElement('span');badge.className='team-recent-state';badge.dataset.state=state;const tone=sigOptions.find(([key])=>key===state)?.[2];if(tone)badge.style.setProperty('--stat-tone',tone);badge.textContent=state;row.append(badge);}return row;}
 const recent=document.createElement('div');recent.className='team-home-recent';
 if(sig){const label=document.createElement('div');label.className='team-home-sub';label.textContent='Signalements récents';recent.setAttribute('aria-busy','true');
 for(let i=0;i<2;i++){const row=recentRow('','','M5 21V3m0 1h14l-3 5 3 5H5');row.classList.add('team-recent-skeleton');row.setAttribute('aria-hidden','true');row.querySelector('.team-recent-copy').innerHTML='<span class="team-skeleton-bar"></span><span class="team-skeleton-bar"></span>';recent.append(row);}
 sig.section.append(label,recent);}
 if(vit){const row=recentRow('Suggestions de forums','Étudier les propositions et participer aux votes.','M4 4h16l2 10v6H2v-6zM2 14h6l2 3h4l2-3h6');row.classList.add('team-recent-row');const wrap=document.createElement('div');wrap.className='team-home-recent';const b=document.createElement('button');b.type='button';b.className='team-heading-action';b.style.width='100%';b.append(row);b.onclick=()=>select('vitrine');row.style.width='100%';b.insertAdjacentHTML('beforeend',svg(uiIcons.arrow));wrap.append(b);vit.section.append(wrap);}
 group('Outils de modération','mod',[['openArchives','Correspondances entre forums et archives.'],['openSuggestions','Suggestions à l’étude et sondages.'],['openTrames','Messages types et interventions rapides.']]);group('Entraide','help',[['openDiagnostic','HTML, CSS, JS, ressources et conflits.']]);
 if(livePrefs){const section=panel(right);headingFor(section,'Mon espace personnel','user');decoratePanel(section,'personal',section.querySelector('.team-panel-heading>svg'));const b=document.createElement('button');b.type='button';b.className='tool-card';const icon=document.createElement('span');icon.className='card-icon';icon.innerHTML=svg(uiIcons.sliders);const label=document.createElement('strong');label.textContent='Personnaliser mon menu';const desc=document.createElement('span');desc.textContent='Ordre et visibilité des interventions.';const launch=document.createElement('span');launch.className='launch';launch.innerHTML=svg(uiIcons.arrow);b.append(icon,label,desc,launch);b.onclick=()=>select('preferences');section.append(b);}
 grid.append(left,right);
 let latest=0,loading=false;
 function endLoading(panel){panel.statGrid.setAttribute('aria-busy','false');delete panel.status.dataset.loading;for(const cell of panel.cells.values())delete cell.dataset.loading;}
 function fill(panel,data){if(!panel||!data?.counts)return;for(const [k,cell] of panel.cells){const value=data.counts[k];cell.textContent=Number.isSafeInteger(value)&&value>=0?String(value):'—';}endLoading(panel);panel.status.textContent=Object.values(data.counts).some(v=>v===null)?'Certaines données sont indisponibles.':'';}
 function startLoading(panel){if([...panel.cells.values()].some(cell=>cell.hasAttribute('data-loading')))panel.statGrid.setAttribute('aria-busy','true');panel.status.dataset.loading='';panel.status.textContent='Lecture du registre…';}
 function failed(panel){endLoading(panel);panel.status.textContent='Statistiques indisponibles.';if(panel===sig&&recent.getAttribute('aria-busy')==='true'){recent.setAttribute('aria-busy','false');recent.replaceChildren();}}
 function fillSignals(data){if(!sig)return;fill(sig,data);if(!Array.isArray(data?.recent))return;recent.setAttribute('aria-busy','false');recent.replaceChildren();if(!data.recent.length){const empty=document.createElement('div');empty.className='team-home-status';empty.textContent='Aucun signalement enregistré.';recent.append(empty);}for(const item of data.recent)recent.append(recentRow(item.title,types[item.type]||'Signalement','M5 21V3m0 1h14l-3 5 3 5H5',item.state));}
 window.addEventListener('fdf:signal-summary',e=>fillSignals(e.detail));window.addEventListener('fdf:vitrine-summary',e=>fill(vit,e.detail));
 async function refreshDashboard(){if(home.hidden||loading||Date.now()-latest<60000)return;loading=true;const promises=[];if(sig){startLoading(sig);promises.push(Promise.resolve().then(()=>{if(!window.FDFSignalementsSummary)throw Error('Indisponible');return window.FDFSignalementsSummary();}).then(fillSignals).catch(()=>failed(sig)));}
 if(vit){startLoading(vit);promises.push(Promise.resolve().then(()=>{if(!window.FATeamVitrine?.summary)throw Error('Indisponible');return window.FATeamVitrine.summary();}).then(data=>fill(vit,data)).catch(()=>failed(vit)));}
 await Promise.allSettled(promises);latest=Date.now();loading=false;
 }
 new MutationObserver(()=>{if(!home.hidden)refreshDashboard();}).observe(home,{attributes:true,attributeFilter:['hidden']});
 if(!location.hash||location.hash==='#home')queueMicrotask(refreshDashboard);
 const trigger=document.createElement('button');trigger.type='button';trigger.className='team-member-button';trigger.setAttribute('aria-label','Mon espace personnel');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','teamMemberMenu');trigger.append(...member.childNodes);trigger.insertAdjacentHTML('beforeend',svg('m6 9 6 6 6-6'));member.append(trigger);
 const menu=document.createElement('section');menu.id='teamMemberMenu';menu.className='team-popover';menu.hidden=true;member.append(menu);
 function item(label,icon,action){const b=document.createElement('button');b.type='button';b.className='menu-line';b.innerHTML=icon;const t=document.createElement('span');t.textContent=label;b.append(t);b.onclick=action;return b;}
 const menuItems=document.createElement('div');menu.append(menuItems);
 if(Number.isSafeInteger(uid)&&uid>0){const a=document.createElement('a');a.className='menu-line';a.href='/u'+uid;a.target='_blank';a.rel='noopener';a.innerHTML=svg('M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8');a.append('Mon profil');menuItems.append(a);}
 if(livePrefs)menuItems.append(item('Personnaliser mon menu',svg('M4 7h16M4 12h16M4 17h16M8 5v4M16 10v4M10 15v4'),()=>{show(false);select('preferences');}));
 menuItems.append(item('Accessibilité',accessIcon,()=>{menuItems.hidden=true;access.hidden=false;menu.classList.add('is-access');access.querySelector('button').focus();}));
 const access=document.createElement('div');access.hidden=true;access.innerHTML='<div class="team-access-head"><button type="button" aria-label="Retour au menu">'+svg('m15 18-6-6 6-6')+'</button><h2>Accessibilité</h2><button type="button" aria-label="Fermer">'+svg('m6 6 12 12M18 6 6 18')+'</button></div><div class="team-access-options"></div><button type="button" class="team-access-reset">Réinitialiser les réglages</button><p class="team-access-status" role="status"></p>';menu.append(access);
 const [back,close]=access.querySelectorAll('.team-access-head button');back.onclick=()=>{access.hidden=true;menu.classList.remove('is-access');menuItems.hidden=false;menuItems.lastElementChild.focus();};close.onclick=()=>show(false);
 function show(open){menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open){access.hidden=true;menu.classList.remove('is-access');menuItems.hidden=false;menuItems.firstElementChild?.focus();window.dispatchEvent(new Event('fdf:close-notifications'));}else trigger.focus();}
 trigger.onclick=()=>show(menu.hidden);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.stopPropagation();show(false);}});root.addEventListener('click',e=>{if(!menu.hidden&&!e.composedPath().includes(member)){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}});window.addEventListener('fdf:close-member-menu',()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');});
 const key='fdf-workspace-access-v1:'+uid,state={...defaults};try{const saved=JSON.parse(localStorage.getItem(key));for(const [k,,values] of options){if(k==='theme')continue;if((values||[[true],[false]]).some(v=>v[0]===saved?.[k]))state[k]=saved[k];}}catch{}
 const guide=document.createElement('div');guide.className='team-access-guide';guide.hidden=true;root.append(guide);
 const list=access.querySelector('.team-access-options');
 for(const [k,label,values] of options){const d=document.createElement('details');d.className='team-a11y-item';d.dataset.key=k;const summary=document.createElement('summary');summary.textContent=label;summary.append(document.createElement('small'));d.append(summary);const controls=document.createElement('div');controls.className='team-a11y-options';for(const [value,title] of values||[[false,'Désactivé'],[true,'Activé']]){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.value=String(value);b.onclick=()=>{if(k==='theme')applyTheme(value);else state[k]=value;update();};controls.append(b);}d.append(controls);list.append(d);}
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
 function update(){host.classList.toggle('team-reduced-motion',state.motion);for(const d of list.querySelectorAll('details')){for(const b of d.querySelectorAll('[data-value]')){const current=d.dataset.key==='theme'?(host.dataset.theme==='dark'?'dark':'light'):state[d.dataset.key];const active=b.dataset.value===String(current);b.setAttribute('aria-pressed',String(active));if(active)d.querySelector('small').textContent=b.textContent;}}listen.disabled=!state.speech||!synth;if(!state.speech)synth?.cancel();try{localStorage.setItem(key,JSON.stringify(state));}catch{}apply();}
 access.querySelector('.team-access-reset').onclick=()=>{Object.assign(state,defaults);selection='';update();};
 document.addEventListener('selectionchange',()=>{try{const t=String(root.getSelection?.()||window.getSelection());if(t.trim())selection=t;}catch{}});
 root.addEventListener('pointermove',e=>{if(state.guide)guide.style.top=Math.min(innerHeight-4,e.clientY+16)+'px';});
 root.addEventListener('keydown',e=>{if(state.guide&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)&&!e.target.matches('input,textarea,select,[contenteditable=true]')){e.preventDefault();guide.style.top=Math.max(0,Math.min(innerHeight-4,guide.getBoundingClientRect().top+(e.key==='ArrowUp'?-20:20)))+'px';}});
 for(const f of frames)f.addEventListener('load',()=>{schedule();setTimeout(schedule,800);setTimeout(schedule,2200);});
 update();
 host.classList.add('team-theme-in-access');
}
window.FATeamWorkspaceShell=Object.freeze({mount});
})();
