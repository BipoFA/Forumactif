(function(){
"use strict";
var root=document.getElementById("na-page");
if(!root||root.dataset.naInitialized==="1")return;
root.dataset.naInitialized="1";
/* Village Noëlactif : une scène par groupe de trois éditions. Les zones sont définies en pourcentages dans POSITIONS. */
var CONFIG={
  artBase:"https://raw.githubusercontent.com/BipoFA/Forumactif/main/",
  storyUrl:"https://forum.forumactif.com/t410845-noelactif-une-histoire-magique-sur-forumactif",
  activeEvent:{year:2026,start:"2026-12-01",end:"2026-12-25",gameUrl:"https://forum.forumactif.com/h15-noelactif-2026",topicUrl:"https://forum.forumactif.com/t413778-"},
  previewDate:"" // Laisser vide en utilisation normale. Exemple test : "2027-12-01".
};
var EDITIONS=[
 {year:2010,title:"La naissance d’une tradition",short:"Le Père Noël arrive dans les bureaux de Forumactif.",story:"Dans le récit des Lutins, Gizmo rencontre le Père Noël au siège de Forumactif. De cette rencontre naît une tradition festive pour la communauté.",sprite:0,icon:"????"},
 {year:2020,title:"Les Lutins envahissent Forumactif",short:"Les Lutins font leur grande entrée sur le Forum des Forums.",story:"Pour épauler le Père Noël, les Lutins rejoignent la communauté et apportent un peu de légèreté pendant les fêtes.",sprite:1,icon:"????"},
 {year:2021,title:"À la recherche des cadeaux perdus",short:"Cinq cadeaux disparaissent lors d’un vol d’essai.",story:"Après une mésaventure du traîneau, la communauté est appelée à retrouver cinq cadeaux tombés sur le forum.",sprite:2,icon:"????",topic:"https://forum.forumactif.com/t406366-"},
 {year:2022,title:"Les mots croisés du Père Noël",short:"Une grille de mots croisés attend les membres.",story:"Trop fatigué pour résoudre la grille, le Père Noël sollicite les Lutins, qui demandent à leur tour l’aide des membres.",sprite:3,icon:"????",topic:"https://forum.forumactif.com/t407929-"},
 {year:2023,title:"Les confiseries de la Mère Noël",short:"Trois tickets précieux, cachés dans des tablettes de chocolat.",story:"Les Lutins proposent des tablettes de chocolat à la communauté. Trois d’entre elles renferment des tickets d’or, d’argent ou de bronze.",sprite:4,icon:"????",topic:"https://forum.forumactif.com/t409570-"},
 {year:2024,title:"Le carnet magique perdu",short:"Un précieux carnet de vœux s’est volatilisé.",story:"Le Père Noël compte sur l’entraide des membres de Forumactif pour retrouver le carnet magique contenant les vœux de la communauté.",sprite:5,icon:"????",topic:"https://forum.forumactif.com/t410884-"},
 {year:2025,title:"Le calendrier de l’Avent !",short:"Une énigme par jour jusqu’au réveillon.",story:"Inspirés par Pinguino, les Lutins organisent un calendrier de l’Avent : chaque jour du 1er au 24 décembre révèle une nouvelle énigme.",sprite:6,icon:"????️",topic:"https://forum.forumactif.com/t412469-"},
 {year:2026,title:"La grande loterie de Noël",short:"Une roue, de précieux tickets et trois hottes.",story:"Chaque jour, les membres font tourner la roue pour obtenir des tickets, puis les répartissent dans les hottes pour les tirages au sort.",sprite:7,icon:"????",topic:"https://forum.forumactif.com/t413778-"},
 {year:2027,title:"La prochaine aventure",short:"Les Lutins préparent une nouvelle surprise…",story:"Le prochain chapitre de Noëlactif reste secret. Rendez-vous en décembre 2027 pour découvrir ce que les Lutins préparent.",sprite:8,icon:"????",future:true}
];
var $=function(id){return document.getElementById(id);};
var page=$("na-page"),map=$("na-map"),dialog=$("na-dialog");
var now=(function(){
  if(CONFIG.previewDate)return CONFIG.previewDate;
  try {var p=new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),d={};p.forEach(function(x){d[x.type]=x.value;});return d.year+"-"+d.month+"-"+d.day;}
  catch(e){var n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0");}
})();
var active=CONFIG.activeEvent && now>=CONFIG.activeEvent.start && now<=CONFIG.activeEvent.end;
var activeEdition=active?EDITIONS.find(function(e){return e.year===CONFIG.activeEvent.year;}):null;
var POSITIONS=[[3,10,46,22,25,29],[48,25,49,26,74,49],[2,50,48,30,25,78],[47,7,50,26,73,30],[2,27,51,31,26,56],[39,54,59,35,69,87],[2,4,50,34,25,32],[44,28,54,30,73,56],[2,54,59,35,31,86]];
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function sceneUrl(n){return CONFIG.artBase+'noelactif-village-forumactif-'+n+(n===3?'-lots':'')+'.png';}
function fallbackUrl(n){return 'https://bipofa.github.io/Forumactif/noelactif-village-forumactif-'+n+(n===3?'-lots':'')+'.png';}
var CROPS=[[0,6,60,30],[43,21,57,34],[0,46,57,39],[43,1,57,34],[0,22,60,40],[33,47,67,48],[0,1,60,37],[36,23,64,39],[0,50,67,42]];
function styleSprite(node,edition){var i=EDITIONS.indexOf(edition),n=Math.floor(i/3)+1;var focal=['0% 12%','100% 37%','0% 73%','100% 5%','0% 39%','100% 77%','0% 8%','100% 45%','0% 84%'];node.classList.add('na-sprite-ready');node.style.backgroundImage='url("'+sceneUrl(n)+'"),url("'+fallbackUrl(n)+'")';node.style.backgroundSize='132% auto';node.style.backgroundPosition=focal[i];var hero=node.parentElement;hero.style.setProperty('--na-hero-bg',node.style.backgroundImage);hero.style.setProperty('--na-hero-pos',focal[i]);hero.dataset.year=edition.year;}
var trigger=null,current=0;
function showEdition(index,button){
  current=index;if(button)trigger=button;var e=EDITIONS[index];
  $("na-modal-year").textContent=String(e.year);$("na-modal-year").parentElement.classList.toggle("na-sign-future",!!e.future);if($("na-dots")){Array.prototype.forEach.call($("na-dots").children,function(dot,k){dot.setAttribute("aria-current",k===index?"true":"false");});}
  $("na-modal-title").textContent=e.title;$("na-modal-desc").textContent=e.story;
  styleSprite($("na-modal-art"),e);$("na-modal-fallback").textContent=e.icon;
  var link=$("na-modal-link");var isActive=activeEdition===e;
  var games={2021:"https://forum.forumactif.com/h1-forumactif-fete-noel",2022:"https://forum.forumactif.com/h13-forumactif-fete-noel",2023:"https://forum.forumactif.com/h5-",2024:"https://forum.forumactif.com/t410884-",2025:"https://forum.forumactif.com/h10-",2026:CONFIG.activeEvent.gameUrl};
  var url=games[e.year]||null;
  link.hidden=!url;link.style.display=url?"":"none";
  if(url){link.href=url;link.textContent="Accéder au jeu";}
  var archive=$('na-archive'),content=$('na-archive-content'),source=$('na-story-'+e.year);
  if(archive&&content){archive.open=false;archive.hidden=!source;content.replaceChildren();if(source)content.appendChild(source.content.cloneNode(true));}
  else if($('na-modal-story')){$('na-modal-story').href=CONFIG.storyUrl;$('na-modal-story').style.display=e.future?'none':'';}
  $("na-prev").disabled=index===0;$("na-next").disabled=index===EDITIONS.length-1;
  if(!dialog.open){dialog.showModal();document.body.style.overflow="hidden";$("na-close").focus();}
  dialog.scrollTop=0;

}
map.classList.add('na-village');
for(var s=0;s<Math.ceil(EDITIONS.length/3);s++){
 var scene=el('section','na-village-scene');scene.setAttribute('aria-label','Village de Noëlactif : '+EDITIONS[s*3].year+' – '+EDITIONS[Math.min(EDITIONS.length-1,s*3+2)].year);
 var picture=el('img','na-village-image');picture.alt='Village de Noël enneigé, trois étapes de Noëlactif';picture.width=1024;picture.height=1536;picture.loading=s===0?'eager':'lazy';picture.src=sceneUrl(s+1);picture.onerror=(function(img,n){return function(){img.onerror=null;img.src=fallbackUrl(n);};})(picture,s+1);scene.appendChild(picture);
 EDITIONS.slice(s*3,s*3+3).forEach(function(e,k){var i=EDITIONS.indexOf(e),p=POSITIONS[i];var hit=el('button','na-chalet'+(e.future?' na-future':'')+(e===activeEdition?' na-live':''));hit.type='button';hit.id='na-'+e.year;hit.setAttribute('aria-label','Visiter '+e.year+' : '+e.title);hit.style.left=p[0]+'%';hit.style.top=p[1]+'%';hit.style.width=p[2]+'%';hit.style.height=p[3]+'%';hit.style.setProperty('--pin-x',((p[4]-p[0])/p[2]*100)+'%');hit.style.setProperty('--pin-y',((p[5]-p[1])/p[3]*100)+'%');var pin=el('span','na-chalet-pin');pin.appendChild(el('span','na-chalet-year',String(e.year)));pin.appendChild(el('span','na-chalet-action',e.future?'À venir':e===activeEdition?'En cours':'Entrer dans le chalet'));hit.appendChild(pin);hit.addEventListener('click',function(){showEdition(i,hit);});scene.appendChild(hit);});map.appendChild(scene);
}
page.classList.remove("na-no-art");
var hero=$("na-current-link");
if(activeEdition){
  hero.hidden=false;hero.href=CONFIG.activeEvent.gameUrl||"#na-"+activeEdition.year;
  hero.textContent=CONFIG.activeEvent.gameUrl?"Accéder à Noëlactif "+activeEdition.year:"Noëlactif "+activeEdition.year+" · En cours";
  if(!CONFIG.activeEvent.gameUrl)hero.addEventListener("click",function(ev){ev.preventDefault();showEdition(EDITIONS.indexOf(activeEdition),hero);});
}else{
  hero.hidden=false;hero.href="#na-history";hero.textContent="Remonter le fil des Noëls";
  document.querySelector(".na-hero-buttons .na-ghost").hidden=true;
}
var dots=$("na-dots");if(dots){EDITIONS.forEach(function(e,i){var dot=el("button","na-nav-dot");dot.type="button";dot.title=String(e.year);dot.setAttribute("aria-label","Visiter Noëlactif "+e.year);dot.addEventListener("click",function(){showEdition(i);});dots.appendChild(dot);});}
$("na-close").addEventListener("click",function(){dialog.close();});
dialog.addEventListener("click",function(e){if(e.target===dialog){var b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
dialog.addEventListener("close",function(){document.body.style.overflow="";if(trigger){trigger.focus();trigger=null;}});
$("na-prev").addEventListener("click",function(){if(current>0)showEdition(current-1);});
$("na-next").addEventListener("click",function(){if(current<EDITIONS.length-1)showEdition(current+1);});
var snow=$("na-snow"),toggle=$("na-snow-toggle");
if(snow&&toggle){
  var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var snowOn=!reduced;
  try{var savedSnow=localStorage.getItem("na-snow");if(savedSnow==="on"||savedSnow==="off")snowOn=savedSnow==="on";}catch(e){}
  var flakeCount=window.matchMedia&&window.matchMedia("(max-width:680px)").matches?48:80;
  for(var j=0;j<flakeCount;j++){var flake=el("i");flake.style.setProperty("--x",(Math.random()*100)+"%");flake.style.setProperty("--s",(Math.random()*3+1)+"px");flake.style.setProperty("--o",String(Math.random()*.5+.2));flake.style.setProperty("--t",(Math.random()*13+10)+"s");flake.style.setProperty("--d",(-Math.random()*23)+"s");flake.style.setProperty("--drift",(Math.random()*100-50)+"px");snow.appendChild(flake);}
  function updateSnow(){snow.hidden=!snowOn;toggle.setAttribute("aria-pressed",String(snowOn));toggle.title=snowOn?"Désactiver la neige":"Activer la neige";}
  toggle.addEventListener("click",function(){snowOn=!snowOn;try{localStorage.setItem("na-snow",snowOn?"on":"off");}catch(e){}updateSnow();});
  updateSnow();
}
})();