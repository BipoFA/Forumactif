'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),dns=require('node:dns/promises'),net=require('node:net'),https=require('node:https'),http=require('node:http');
const WIDTH=1280,HEIGHT=800;
function safeURL(value){try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!u.hostname.includes('.'))return null;u.hash='';return u;}catch{return null;}}
const hostKey=u=>u.hostname.toLowerCase().replace(/^www\./,'');
const loginPath=u=>/^\/(login|connexion|sign-in|signin)(\/|$)/i.test(u.pathname);
function candidateURL(value){const u=safeURL(value);return u?u.origin+u.pathname:'';}
function captureRequest(catalogue,input){
 if(!catalogue||catalogue.schemaVersion!==1||!Array.isArray(catalogue.forums))throw Error('Catalogue invalide.');
 if(typeof input!=='string'||input.length>2048||!input.trim())throw Error('Renseignez le code ou l’identifiant du forum.');
 const raw=input.trim();if(!raw.startsWith('{')){if(raw.length>120||/[<>\x00-\x1f\x7f]/.test(raw))throw Error('Identifiant invalide.');const matches=catalogue.forums.filter(f=>f.id===raw&&f.status==='published');if(matches.length!==1)throw Error('Forum non publié ou identifiant inconnu.');return {id:raw,draft:false,catalogue:{schemaVersion:1,forums:matches}};}
 let spec;try{spec=JSON.parse(raw);}catch{throw Error('Code de préparation invalide.');}
 if(!spec||Object.keys(spec).sort().join(',')!=='id,url'||typeof spec.id!=='string'||!spec.id.trim()||spec.id.length>120||/[<>\x00-\x1f\x7f]/.test(spec.id)||typeof spec.url!=='string'||spec.url.length>600||/[\s\\]/.test(spec.url))throw Error('Code de préparation invalide.');
 const u=safeURL(spec.url);if(!u||u.protocol!=='https:'||new URL(spec.url).hash||u.search||loginPath(u))throw Error('Adresse publique HTTPS sans paramètres ni connexion requise.');
 const key=x=>{const y=safeURL(x);return y?hostKey(y)+y.pathname.replace(/\/+$/,'').replace(/^\/forum$/i,''):'';};
 if(catalogue.forums.some(f=>f.id===spec.id||f.links?.some(l=>l.kind==='forum-link'&&key(l.href)===key(u.href))))throw Error('Le forum figure déjà au catalogue publié. Utilisez son identifiant seul.');
 return {id:spec.id,draft:true,catalogue:{schemaVersion:1,forums:[{id:spec.id,title:'Préparation de capture',status:'published',links:[{kind:'forum-link',href:u.href}]}]}};
}
function stage(cataloguePath,input,outDir){
 if(!outDir)throw Error('Répertoire temporaire manquant.');const request=captureRequest(JSON.parse(fs.readFileSync(cataloguePath,'utf8')),input);
 fs.mkdirSync(outDir,{recursive:true});fs.writeFileSync(path.join(outDir,'catalogue.json'),JSON.stringify(request.catalogue));fs.writeFileSync(path.join(outDir,'id.txt'),request.id+'\n');if(request.draft)fs.writeFileSync(path.join(outDir,'draft.flag'),'1');else fs.rmSync(path.join(outDir,'draft.flag'),{force:true});
}
function eligible(catalogue,health,id){if(!id||typeof id!=='string')throw Error('Indiquez un identifiant public.');const matches=catalogue.forums.filter(f=>f.id===id&&f.status==='published');if(matches.length!==1)throw Error('Forum non publié ou identifiant inconnu.');const f=matches[0],links=f.links.filter(l=>l.kind==='forum-link'),u=links.length===1?safeURL(links[0].href):null;if(!u||u.protocol!=='https:')throw Error('Adresse HTTPS de catalogue invalide.');const h=health.forums[id];if(!Object.hasOwn(health.forums,id)||!h||h.status!=='accessible'||candidateURL(h.catalogueUrl)!==candidateURL(u.href)||!Number.isFinite(Date.parse(h.checkedAt))||Date.now()-Date.parse(h.checkedAt)>8*86400000)throw Error('Contrôle technique accessible et récent requis. Actualisez le contrôle du forum avant la capture.');return {id,url:u.href};}
const block=new net.BlockList();for(const [ip,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]])block.addSubnet(ip,bits,'ipv4');
const ipv6Blocked=new net.BlockList();for(const [ip,bits] of [['2001:db8::',32],['2001::',32],['2002::',16]])ipv6Blocked.addSubnet(ip,bits,'ipv6');
function publicIP(ip){const k=net.isIP(ip);return k===4?!block.check(ip,'ipv4'):k===6&&/^[23][0-9a-f]{3}:/i.test(ip)&&!ipv6Blocked.check(ip,'ipv6');}
async function publicAddresses(host){const records=await dns.lookup(host,{all:true});if(!records.length||!records.every(r=>publicIP(r.address)))throw Error('Adresse non publique ou introuvable.');return records.slice(0,2);}
async function publicResponse(value,{document=false,original=value,accept='*/*',maxBytes=6*1024*1024}={}){
 let u=safeURL(value);
 for(let redirect=0;redirect<=4;redirect++){
  if(!u||document&&!validDestination(original,u.href))throw Error('Destination refusée.');
  const addresses=await publicAddresses(u.hostname);let result,last;
  for(const record of addresses){try{result=await new Promise((resolve,reject)=>{
   const transport=u.protocol==='https:'?https:http;
   const req=transport.request(u,{agent:false,family:record.family,lookup:(_host,options,cb)=>options.all?cb(null,[record]):cb(null,record.address,record.family),headers:{'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36','Accept':accept,'Accept-Encoding':'identity','Connection':'close'}},res=>{
    const status=res.statusCode,headers=res.headers;
    if([301,302,303,307,308].includes(status)){res.destroy();resolve({status,location:headers.location});return;}
    const chunks=[];let size=0;res.on('data',chunk=>{size+=chunk.length;if(size>maxBytes){res.destroy(Error('Ressource trop volumineuse.'));return;}chunks.push(chunk);});res.on('error',reject);res.on('end',()=>{const clean={};for(const k of ['content-type','content-encoding','access-control-allow-origin','access-control-allow-credentials','cross-origin-resource-policy','content-security-policy'])if(typeof headers[k]==='string')clean[k]=headers[k];resolve({status,headers:clean,body:Buffer.concat(chunks,size),url:u.href});});
   });const timer=setTimeout(()=>req.destroy(Error('Délai réseau dépassé.')),12000);req.on('close',()=>clearTimeout(timer));req.on('error',reject);req.end();
  });break;}catch(e){last=e;}}
  if(!result)throw last||Error('Réponse réseau indisponible.');
  if(!result.location)return result;
  u=safeURL(new URL(result.location,u.href).href);
 }
 throw Error('Trop de redirections.');
}
function validDestination(original,value){const a=safeURL(original),b=safeURL(value);return !!a&&!!b&&b.protocol==='https:'&&hostKey(a)===hostKey(b)&&!loginPath(b);}
function imageName(id,bytes){const digest=crypto.createHash('sha256').update(bytes).digest('hex');const key=crypto.createHash('sha256').update(id).digest('hex').slice(0,16);return {file:key+'-'+digest+'.jpg',sha256:digest};}
async function main(){
 const [cataloguePath,healthPath,id,outDir]=process.argv.slice(2);if(!outDir)throw Error('Paramètres manquants.');
 const row=eligible(JSON.parse(fs.readFileSync(cataloguePath,'utf8')),JSON.parse(fs.readFileSync(healthPath,'utf8')),id);
 const initial=await publicResponse(row.url,{document:true,original:row.url,accept:'text/html,application/xhtml+xml'});
 if(initial.status<200||initial.status>=300||!/(text\/html|application\/xhtml\+xml)/i.test(initial.headers['content-type']||'')||!initial.body.length)throw Error('La page publique ne renvoie pas de document HTML valide.');
 console.log('Document public reçu (HTTP '+initial.status+', '+initial.body.length+' octets).');
 const {chromium}=require('playwright');
 const browser=await chromium.launch({headless:true,chromiumSandbox:true,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8'}});
 try{
  const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false,ignoreHTTPSErrors:false});
  const page=await context.newPage();let requests=0,totalBytes=0,loadedAssets=0,failedAssets=0;
  await context.routeWebSocket('**/*',ws=>ws.close());
  await context.route('**/*',async route=>{
   try{
    const request=route.request(),u=safeURL(request.url()),isDocument=request.resourceType()==='document';
    if(!u||request.method()!=='GET'||++requests>180||totalBytes>50*1024*1024)return await route.abort();
    if(isDocument&&!validDestination(row.url,u.href))return await route.abort();
    const response=isDocument&&u.href===initial.url?initial:await publicResponse(u.href,{document:isDocument,original:row.url,accept:request.headers().accept||'*/*'});
    if(response.status<200||response.status>=300||!response.body)return await route.abort();
    totalBytes+=response.body.length;if(totalBytes>50*1024*1024)return await route.abort();
    if(!isDocument)loadedAssets++;
    await route.fulfill({status:response.status,headers:response.headers,body:response.body});
   }catch(e){failedAssets++;try{await route.abort();}catch{}}
  });
  const result=await page.goto(initial.url,{waitUntil:'commit',timeout:30000});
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
  console.log('Capture candidate créée : '+WIDTH+' × '+HEIGHT+' px ; ressources chargées : '+loadedAssets+', échecs : '+failedAssets+'.');
 }finally{await browser.close();}
}
if(require.main===module){if(process.argv[2]==='--stage'){try{stage(...process.argv.slice(3));}catch(e){console.error(e.message);process.exit(1);}}else main().catch(e=>{console.error(e.message);process.exit(1);});}
module.exports={eligible,publicIP,validDestination,imageName,candidateURL,captureRequest};
