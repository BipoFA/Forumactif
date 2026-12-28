'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),dns=require('node:dns/promises'),net=require('node:net');
const WIDTH=1280,HEIGHT=800;
function safeURL(value){try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!u.hostname.includes('.'))return null;u.hash='';return u;}catch{return null;}}
const hostKey=u=>u.hostname.toLowerCase().replace(/^www\./,'');
const loginPath=u=>/^\/(login|connexion|sign-in|signin)(\/|$)/i.test(u.pathname);
function candidateURL(value){const u=safeURL(value);return u?u.origin+u.pathname:'';}
function eligible(catalogue,health,id){if(!id||typeof id!=='string')throw Error('Indiquez un identifiant public.');const matches=catalogue.forums.filter(f=>f.id===id&&f.status==='published');if(matches.length!==1)throw Error('Forum non publié ou identifiant inconnu.');const f=matches[0],links=f.links.filter(l=>l.kind==='forum-link'),u=links.length===1?safeURL(links[0].href):null;if(!u||u.protocol!=='https:')throw Error('Adresse HTTPS de catalogue invalide.');const h=health.forums[id];if(!Object.hasOwn(health.forums,id)||!h||h.status!=='accessible'||candidateURL(h.catalogueUrl)!==candidateURL(u.href)||!Number.isFinite(Date.parse(h.checkedAt))||Date.now()-Date.parse(h.checkedAt)>8*86400000)throw Error('Contrôle technique accessible et récent requis. Actualisez le contrôle du forum avant la capture.');return {id,url:u.href};}
const block=new net.BlockList();for(const [ip,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]])block.addSubnet(ip,bits,'ipv4');
const ipv6Blocked=new net.BlockList();for(const [ip,bits] of [['2001:db8::',32],['2001::',32],['2002::',16]])ipv6Blocked.addSubnet(ip,bits,'ipv6');
function publicIP(ip){const k=net.isIP(ip);return k===4?!block.check(ip,'ipv4'):k===6&&/^[23][0-9a-f]{3}:/i.test(ip)&&!ipv6Blocked.check(ip,'ipv6');}
async function publicHost(host){try{const records=await dns.lookup(host,{all:true});return records.length>0&&records.every(r=>publicIP(r.address));}catch{return false;}}
function validDestination(original,value){const a=safeURL(original),b=safeURL(value);return !!a&&!!b&&b.protocol==='https:'&&hostKey(a)===hostKey(b)&&!loginPath(b);}
function imageName(id,bytes){const digest=crypto.createHash('sha256').update(bytes).digest('hex');const key=crypto.createHash('sha256').update(id).digest('hex').slice(0,16);return {file:key+'-'+digest+'.jpg',sha256:digest};}
async function main(){
 const [cataloguePath,healthPath,id,outDir]=process.argv.slice(2);if(!outDir)throw Error('Paramètres manquants.');
 const row=eligible(JSON.parse(fs.readFileSync(cataloguePath,'utf8')),JSON.parse(fs.readFileSync(healthPath,'utf8')),id);
 if(!await publicHost(new URL(row.url).hostname))throw Error('Adresse publique non résolue.');
 const {chromium}=require('playwright');
 const browser=await chromium.launch({headless:true,chromiumSandbox:true,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8'}});
 try{
  const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false,ignoreHTTPSErrors:false});
  const page=await context.newPage();const verified=new Map();
  await context.route('**/*',async route=>{
   const request=route.request(),u=safeURL(request.url());
   if(!u||!['GET','HEAD'].includes(request.method()))return route.abort();
   if(request.isNavigationRequest()&&request.frame()===page.mainFrame()&&!validDestination(row.url,u.href))return route.abort();
   if(!verified.has(u.hostname))verified.set(u.hostname,publicHost(u.hostname));
   if(!await verified.get(u.hostname))return route.abort();
   return route.continue();
  });
  const result=await page.goto(row.url,{waitUntil:'commit',timeout:30000});
  if(!result||!result.ok()||!validDestination(row.url,page.url()))throw Error('Destination différente, inaccessible ou connexion requise.');
  await page.locator('body').waitFor({state:'visible',timeout:15000});
  await page.waitForLoadState('domcontentloaded',{timeout:12000}).catch(()=>{});
  await page.waitForFunction(()=>document.body&&document.body.innerText.trim().length>40,null,{timeout:10000});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2500))]));
  await page.waitForTimeout(1500);
  if(!validDestination(row.url,page.url()))throw Error('Redirection tardive : capture abandonnée.');
  const bytes=await page.screenshot({type:'jpeg',quality:86,animations:'disabled',timeout:12000});
  if(!validDestination(row.url,page.url()))throw Error('Destination modifiée pendant la capture.');
  if(bytes.length>4*1024*1024)throw Error('Capture trop volumineuse.');
  const {file,sha256}=imageName(id,bytes);
  fs.mkdirSync(outDir,{recursive:true});fs.writeFileSync(path.join(outDir,'capture.jpg'),bytes);
  fs.writeFileSync(path.join(outDir,'candidate.json'),JSON.stringify({schemaVersion:1,forumId:id,catalogueUrl:candidateURL(row.url),effectiveUrl:candidateURL(page.url()),file,sha256,width:WIDTH,height:HEIGHT,capturedAt:new Date().toISOString()},null,2)+'\n');
  console.log('Capture candidate créée : '+WIDTH+' × '+HEIGHT+' px.');
 }finally{await browser.close();}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1);});
module.exports={eligible,publicIP,validDestination,imageName,candidateURL};
