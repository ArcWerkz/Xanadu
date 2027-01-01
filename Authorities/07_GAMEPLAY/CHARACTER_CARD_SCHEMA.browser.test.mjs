import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,writeFile,unlink} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {resolve,extname,sep,join} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {validateCard} from "./CHARACTER_CARD_SCHEMA.mjs";

const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};

test("Hero Studio exports a validated Character Identity JSON card for the runtime profile bridge",async()=>{
 for(const [relative,label] of [
  ["Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html","Hero Studio"],
  ["Data/Hero/CHARACTER_PROFILE_BUILDER.html","Character Profile Builder"],
  ["Data/Hero/MOVEMENT_CARD_BUILDER.html","Movement Card Builder"],
  ["Data/Hero/LOCOMOTION_TUNER.html","Locomotion Tuner"],
  ["Data/Hero/Skill/SKILL_CHIP_DATABASE.html","Skill Chip Database"]
 ]){
  const html=await readFile(resolve(root,relative),"utf8");
  const moduleScript=html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(moduleScript,label+" module script was not found.");
  const syntaxFile=join(tmpdir(),"xanadu-"+label.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-check.mjs");
  await writeFile(syntaxFile,moduleScript[1]);
  const syntax=spawnSync(process.execPath,["--check",syntaxFile],{encoding:"utf8"});
  await unlink(syntaxFile);
  assert.equal(syntax.status,0,label+" module syntax failed: "+syntax.stderr);
 }
 const runtimeHtml=await readFile(resolve(root,"index.html"),"utf8");
 let runtimeScriptIndex=0;
 for(const match of runtimeHtml.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)){
  const attributes=match[1]||"",source=match[2]||"";
  if(!source.trim()||/type=["']application\\/json["']/i.test(attributes))continue;
  const extension=/type=["']module["']/i.test(attributes)?".mjs":".js";
  const syntaxFile=join(tmpdir(),"xanadu-runtime-launcher-"+runtimeScriptIndex+++"-check"+extension);
  await writeFile(syntaxFile,source);
  const syntax=spawnSync(process.execPath,["--check",syntaxFile],{encoding:"utf8"});
  await unlink(syntaxFile);
  assert.equal(syntax.status,0,"Published runtime launcher script syntax failed: "+syntax.stderr);
 }
 assert.ok(runtimeScriptIndex>0,"Published runtime launcher contains no inline script to validate.");
 for(const relative of [
  "Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js",
  "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js",
  "Authorities/07_GAMEPLAY/COMBAT/SPELLBOOK_CATALOGUE.js",
  "Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js"
 ]){
  const check=spawnSync(process.execPath,["--experimental-default-type=module","--check",resolve(root,relative)],{encoding:"utf8"});
  assert.equal(check.status,0,relative+" syntax failed: "+check.stderr);
 }
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
   const file=resolve(root,"."+pathname);
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   const bytes=await readFile(file);
   res.writeHead(200,{"content-type":mime[extname(file)]||"application/json; charset=utf-8","access-control-allow-origin":"*"});
   res.end(bytes);
  }catch{res.writeHead(404).end("Not found");}
 });
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 let browser=null;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({acceptDownloads:true});
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(10000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.stack||error.message));
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text()+" @ "+JSON.stringify(message.location()));});
  page.on("requestfailed",request=>errors.push("Request failed: "+request.url()+" "+(request.failure()?.errorText||"")));
  const address=server.address();
  await page.goto("http://127.0.0.1:"+address.port+"/Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html");
  await page.waitForTimeout(300);
  const classOptions=await page.locator("#hero-class option").allTextContents();
  assert.ok(classOptions.length>0,"Hero class catalogue did not initialize. Browser errors: "+errors.join(" | "));
  await page.locator("#hero-class").selectOption("dosa");
  await page.locator("#hero-name").fill("Prototype Dosa");
  await page.locator("#hero-id").fill("prototype_dosa");
  await page.locator("#hero-skill").selectOption("lantern");
  await page.locator("#hero-add-skill").click();
  await page.locator("#save-hero").click();
  await page.locator('[data-tab="roster"]').click();
  const download=page.waitForEvent("download",{timeout:5000}).catch(()=>null);
  await page.getByRole("button",{name:"EXPORT IDENTITY JSON"}).click();
  const file=await download;
  assert.ok(file,"Identity export did not download a card: "+await page.locator("#hero-status").textContent());
  const filePath=await file.path();
  const card=JSON.parse(await readFile(filePath,"utf8"));
  assert.equal(card.identityClassBuild.classId,"dosa");
  assert.equal(card.identityClassBuild.skills[0].skillId,"lantern");
  assert.equal(card.compiler.runtimeReady,false);
  assert.deepEqual(validateCard(card),[]);
  assert.deepEqual(errors,[]);
 }finally{
  if(browser)await browser.close();
  server.closeAllConnections?.();
  await new Promise(done=>server.close(done));
 }
});
