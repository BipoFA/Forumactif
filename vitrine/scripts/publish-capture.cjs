'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {candidateURL,validDestination,imageName}=require('./capture-forum.cjs');
function validate(catalogue,candidate,bytes){
 const rows=catalogue.forums.filter(f=>f.id===candidate.forumId&&f.status==='published');
 if(candidate.schemaVersion!==1||rows.length!==1||!Number.isFinite(Date.parse(candidate.capturedAt))||candidate.width!==1280||candidate.height!==800)throw Error('Métadonnées invalides.');
 const urls=rows[0].links.filter(l=>l.kind==='forum-link');
 if(urls.length!==1||candidateURL(urls[0].href)!==candidate.catalogueUrl||!validDestination(urls[0].href,candidate.effectiveUrl))throw Error('Adresse du catalogue modifiée ou destination invalide.');
 if(bytes.length<4||bytes.length>4*1024*1024||bytes[0]!==0xff||bytes[1]!==0xd8||bytes.at(-2)!==0xff||bytes.at(-1)!==0xd9)throw Error('Image JPEG invalide.');
 const expected=imageName(candidate.forumId,bytes);if(candidate.sha256!==expected.sha256||candidate.file!==expected.file)throw Error('Empreinte de la capture incorrecte.');
 return {forumId:candidate.forumId,catalogueUrl:candidate.catalogueUrl,effectiveUrl:candidate.effectiveUrl,file:expected.file,sha256:expected.sha256,width:1280,height:800,capturedAt:candidate.capturedAt};
}
function main(){const [cataloguePath,reportPath,assets,artifact]=process.argv.slice(2);const bytes=fs.readFileSync(path.join(artifact,'capture.jpg')),candidate=validate(JSON.parse(fs.readFileSync(cataloguePath,'utf8')),JSON.parse(fs.readFileSync(path.join(artifact,'candidate.json'),'utf8')),bytes);
 const report=fs.existsSync(reportPath)?JSON.parse(fs.readFileSync(reportPath,'utf8')):{schemaVersion:1,forums:{}};
 if(report.schemaVersion!==1||!report.forums||typeof report.forums!=='object'||Array.isArray(report.forums))throw Error('Rapport existant invalide.');
 const dest=path.join(assets,candidate.file);fs.mkdirSync(assets,{recursive:true});if(fs.existsSync(dest)){if(crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex')!==candidate.sha256)throw Error('Image existante incohérente.');}else fs.writeFileSync(dest,bytes,{flag:'wx'});
 Object.defineProperty(report.forums,candidate.forumId,{value:candidate,writable:true,enumerable:true,configurable:true});report.generatedAt=new Date().toISOString();fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log(candidate.file);
}
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exit(1);}}
module.exports={validate};
