import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8"};
test("class and creature authoring supports add, validate and catalogue export/import",async()=>{
 const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);const file=resolve(root,"."+pathname);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream"});res.end(await readFile(file));}catch{res.writeHead(404).end("Not found");}});
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));const address=server.address();const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:"+address.port+"/Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html");
  await page.getByLabel("Unique ID").first().fill("snow_fox");await page.getByLabel("Name").fill("Snow Fox");await page.getByLabel("Description").fill("Arctic fox.");
  await page.getByLabel("Companion eligible").selectOption("true");await page.getByRole("button",{name:"ADD CREATURE"}).click();
  await page.getByRole("button",{name:/02 · CUSTOM CLASS AUTHORING/}).click();
  await page.getByLabel("Unique ID").nth(1).fill("pathfinder");await page.getByLabel("Class name").fill("Pathfinder");await page.getByLabel("Description / class concept").fill("A field specialist.");
  await page.getByLabel("Class ability Skill IDs").fill("mark");await page.getByLabel("Disciplines (one per line: id | name | skill_id,skill_id)").fill("tracking | Tracking | poach");await page.getByLabel("Companion-eligible species IDs").fill("snow_fox");
  await page.getByRole("button",{name:"ADD CLASS"}).click();
  await page.getByText("Custom class definition saved (authoring-only).").waitFor();
  const download=page.waitForEvent("download");await page.getByRole("button",{name:"EXPORT CATALOGUE"}).click();const file=await download;const path=await file.path();const data=JSON.parse(await readFile(path,"utf8"));
  assert.ok(data.creatures.some(x=>x.id==="snow_fox"));assert.ok(data.customClasses.some(x=>x.id==="pathfinder"));
  await page.locator("#import-file").setInputFiles({name:"catalogue.json",mimeType:"application/json",buffer:await readFile(path)});
  await page.getByText("Catalogue imported and validated.").waitFor();assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(ok=>server.close(ok));}
});
