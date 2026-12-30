import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";

const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};

test("Character Builder supports class selection, validation, and JSON/.xchar round trips",async()=>{
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
   const file=resolve(root,"."+pathname);
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   const bytes=await readFile(file);
   res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream"});res.end(bytes);
  }catch{res.writeHead(404).end("Not found");}
 });
 await new Promise(resolveListen=>server.listen(0,"127.0.0.1",resolveListen));
 const address=server.address();
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto("http://127.0.0.1:"+address.port+"/Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html");
  await page.getByLabel("Character name").fill("Prototype Hunter");
  await page.getByRole("button",{name:/02 · IDENTITY \/ BUILD/}).click();
  await page.getByLabel("Canonical class").selectOption("hunter");
  await page.locator("#skill-select").selectOption("mark");
  await page.getByRole("button",{name:"ADD SKILL"}).click();
  await page.getByLabel("Include Companion").check();
  await page.getByLabel("Canonical Companion").selectOption("hound");
  await page.getByRole("button",{name:"VALIDATE CARD"}).click();
  await page.getByText("Character card passes schema 0.2.0 validation.").waitFor();
  const jsonDownload=page.waitForEvent("download");
  await page.getByRole("button",{name:"EXPORT JSON"}).click();
  const jsonFile=await jsonDownload;const jsonPath=await jsonFile.path();
  const card=JSON.parse(await readFile(jsonPath,"utf8"));
  assert.equal(card.identityClassBuild.classId,"hunter");
  assert.equal(card.identityClassBuild.skills[0].skillId,"mark");
  assert.equal(card.identityClassBuild.companion.profileId,"hound");
  const packageDownload=page.waitForEvent("download");
  await page.getByRole("button",{name:"COMPILE .XCHAR"}).click();
  const packageFile=await packageDownload;const packagePath=await packageFile.path();
  assert.ok((await readFile(packagePath)).length>0);
  await page.locator("#import-file").setInputFiles({name:"roundtrip.xchar",mimeType:"application/gzip",buffer:await readFile(packagePath)});
  await page.getByText("Character card imported and validated.").waitFor();
  assert.equal(await page.locator("#preview-name").textContent(),"Prototype Hunter");
  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
 }
});
