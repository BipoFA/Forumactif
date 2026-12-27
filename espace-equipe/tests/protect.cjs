const assert=require('node:assert/strict');
const path=require('node:path');
const protection=require('../js/protect.js');
const members=require('../js/signalements-membres-bipo.js');
const staff=require('../js/signalements-staff-bipo.js');
assert.deepEqual(protection.topics,['388679','390845','401522']);
assert.equal(protection.pathId('/t390845p30-nouveau-titre'),'390845');
assert.equal(protection.isProtected('414318'),false);
assert.equal(protection.canNativeEdit({user_id:112158,user_level:1}),true);
assert.equal(protection.canNativeEdit({user_id:99999,user_level:1}),false);
assert.equal(protection.canNativeEdit({user_id:112158,user_level:0}),false);
assert.equal(members.config.registry,390845);
assert.equal(staff.config.registry,390845);
const report={v:1,id:'a'.repeat(8)+'-aaaa-aaaa-aaaa-'+'a'.repeat(12),topic:123,type:'tutorial',forum:14,reason:'other',title:'Tutoriel',comment:'Un problème'};
assert(members.valid(report));assert(staff.valid(report));
assert(!members.message(report).includes('TEST'));
assert(!members.valid({...report,topic:390845}));
console.log('Tests unitaires : OK');
if(process.argv.includes('--unit'))process.exit(0);
const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
try {
 const page=await browser.newPage();
 await page.route('https://forum.forumactif.com/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><main id="main-content"><h1 class="page-title">Test</h1></main>'}));
 async function setup(url,html,uid=99999){
  await page.goto('https://forum.forumactif.com'+url);
  await page.evaluate(({html,uid})=>{document.querySelector('main').insertAdjacentHTML('beforeend',html);window._userdata={user_level:1,user_id:uid};},{html,uid});
  await page.addScriptTag({path:path.join(__dirname,'../js/protect.js')});
 }
 await setup('/t390845-titre-modifie','<a id="edit" href="/post?p=3279077&mode=editpost">éditer</a><a id="delete" href="/post?p=3279077&mode=delete">supprimer</a><a id="merge" href="/merge?t=390845">fusion</a><a id="ip" href="/modcp?t=390845&mode=ip">IP</a><a id="reply" href="/post?t=390845&mode=reply">répondre</a><form action="/modcp"><input name="t" value="390845"><div class="quickmod"><select name="mode"><option value="lock">Lock</option></select></div></form><form id="quick_reply" action="/post"><input name="t" value="390845"><input name="mode" value="reply"></form><div id="itools">Ea</div><div class="fa-qm">V7</div>');
 for(const sel of ['#edit','#delete','#merge','.quickmod','#itools','.fa-qm'])assert.equal(await page.locator(sel).isVisible(),false,sel);
 for(const sel of ['#fa-protected-topic','#ip','#reply'])assert.equal(await page.locator(sel).isVisible(),true,sel);
 // Les formulaires automatiques utilisent du HTML détaché et fetch ; la protection ne modifie pas ces API.
 assert.equal(await page.evaluate(()=>document.querySelector('#quick_reply').hasAttribute('data-fa-protect-hidden')),false);
 await page.evaluate(()=>document.querySelector('main').insertAdjacentHTML('beforeend','<a id="late" href="/modcp?t=390845&mode=lock">Lock</a>'));
 await page.waitForFunction(()=>document.querySelector('#late').dataset.faProtectHidden==='1');
 await setup('/f110-archives','<ul><li class="row"><a class="topictitle" href="/t401522-vitrine">Vitrine</a><input type="checkbox" name="topic_id_list[]" value="401522" checked><div class="outils-mod">Ea</div></li><li class="row"><a class="topictitle" href="/t111-normal">Ordinaire</a><input id="ordinary" type="checkbox" name="topic_id_list[]" value="111"><div class="outils-mod">Ea</div></li></ul><form id="bulk" action="/modcp"><input type="checkbox" name="topic_id_list[]" value="390845"></form>');
 assert.equal(await page.locator('input[value="401522"]').isDisabled(),true);
 assert.equal(await page.locator('input[value="401522"]').isChecked(),false);
 assert.equal(await page.locator('#ordinary').isEnabled(),true);
 assert.equal(await page.locator('.row').nth(1).locator('.outils-mod').isVisible(),true);
 assert.equal(await page.locator('#fa-protected-topic').count(),0);
 assert.equal(await page.evaluate(()=>{const f=document.querySelector('#bulk'),e=f.querySelector('input');e.disabled=false;e.checked=true;return f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));}),false);
 await setup('/post?p=3279077&mode=editpost','<form id="post" action="/post"><input name="mode" value="editpost"><input name="p" value="3279077"><textarea name="message">Configuration</textarea><button>Envoyer</button></form>');
 assert.equal(await page.locator('#post').isVisible(),false);
 await setup('/t390845-titre-modifie','<a id="edit" href="/post?p=3279077&mode=editpost">éditer</a><a id="delete" href="/post?p=3279077&mode=delete">supprimer</a><a id="merge" href="/merge?t=390845">fusion</a><div class="fa-qm">V7</div>',112158);
 assert.equal(await page.locator('#edit').isVisible(),true);
 for(const sel of ['#delete','#merge','.fa-qm'])assert.equal(await page.locator(sel).isVisible(),false,sel);
 await setup('/post?p=3279077&mode=editpost','<form id="post" action="/post"><input name="mode" value="editpost"><input name="p" value="3279077"><textarea name="message">Configuration</textarea><label for="delete">Supprimer</label><input id="delete" type="checkbox" name="delete" value="1" checked><button name="post">Envoyer</button></form>',112158);
 assert.equal(await page.locator('#post').isVisible(),true);
 assert.equal(await page.locator('#delete').isDisabled(),true);
 assert.equal(await page.locator('#delete').isChecked(),false);
 assert.equal(await page.evaluate(()=>document.querySelector('#post').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))),true);
 assert.equal(await page.evaluate(()=>{const f=document.querySelector('#post'),d=f.querySelector('#delete');d.disabled=false;d.checked=true;return f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));}),false);
 await setup('/t123-normal','<a id="edit" href="/post?p=1234&mode=editpost">éditer</a><div id="itools">Ea</div><form action="/post"><input name="mode" value="editpost"><textarea name="message"></textarea></form>');
 assert.equal(await page.locator('#edit').isVisible(),true);
 assert.equal(await page.locator('#itools').isVisible(),true);
 assert.equal(await page.locator('#fa-protected-topic').count(),0);
 console.log('Protection UI, actions natives, listes, chargement tardif et registre : OK');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
