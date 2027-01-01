import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8"};
test("integrated authoring creates heroes, companions, creatures, skills and conditions",async()=>{
 const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);const file=resolve(root,"."+pathname);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream","access-control-allow-origin":"*"});res.end(await readFile(file));}catch{res.writeHead(404).end("Not found");}});
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));const address=server.address();const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.goto("http://127.0.0.1:"+address.port+"/Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html");
  await page.locator("#creature-id").fill("snow_fox");await page.locator("#creature-name").fill("Snow Fox");await page.locator("#creature-hp").fill("6");await page.locator("#creature-damage").fill("2");await page.locator("#creature-eligible").selectOption("true");await page.getByRole("button",{name:"ADD CREATURE TO ROSTER"}).click();
  await page.getByRole("button",{name:"COMPANION",exact:true}).click();await page.locator("#comp-name").fill("Frost");await page.locator("#comp-id").fill("frost");await page.locator("#comp-species").selectOption("snow_fox");await page.locator("#comp-skill").selectOption("gnash");await page.locator("#comp-add-skill").click();await page.getByRole("button",{name:"ADD COMPANION TO ROSTER"}).click();
  await page.getByRole("button",{name:"CUSTOM CLASS",exact:true}).click();await page.locator("#class-name").fill("Wayfinder");await page.locator("#class-id").fill("wayfinder");await page.locator("#class-ability").selectOption("shoot");await page.locator("#class-add-ability").click();await page.locator("#class-action").selectOption("take_cover");await page.locator("#class-add-action").click();await page.locator("#class-discipline-name").fill("Trailcraft");await page.locator("#class-discipline-id").fill("trailcraft");await page.locator("#class-discipline-skill").selectOption("mark");await page.locator("#class-add-discipline-skill").click();await page.locator("#class-add-discipline").click();await page.locator("#save-class").click();  await page.getByRole("button",{name:"HERO",exact:true}).click();await page.locator("#hero-class").selectOption("wayfinder");await page.locator("#hero-name").fill("Mira");await page.locator("#hero-id").fill("mira");await page.locator("#hero-skill").selectOption("shoot");await page.locator("#hero-add-skill").click();await page.locator("#hero-companion").selectOption("frost");await page.getByRole("button",{name:"ADD HERO TO ROSTER"}).click();
  await page.getByRole("button",{name:"SKILLS & CONDITIONS"}).click();await page.locator("#new-skill-name").fill("Shadow Step");page.once("dialog",d=>d.accept());await page.locator("#confirm-skill").click();await page.locator("#new-condition-name").fill("Chilled");page.once("dialog",d=>d.accept());await page.locator("#confirm-condition").click();
  const download=page.waitForEvent("download");await page.locator("#export").click();const file=await download;const filePath=await file.path();const data=JSON.parse(await readFile(filePath,"utf8"));
  assert.equal(data.customClasses[0].id,"wayfinder");assert.deepEqual(data.customClasses[0].abilities,["shoot"]);assert.deepEqual(data.customClasses[0].combatActions,["take_cover"]);assert.equal(data.customClasses[0].disciplines.trailcraft.abilities[0],"mark");assert.equal(data.heroes[0].classId,"wayfinder");assert.equal(data.heroes[0].id,"mira");assert.equal(data.companions[0].skills[0],"gnash");assert.equal(data.creatures[0].id,"snow_fox");assert.equal(data.pendingSkills[0].id,"shadow_step");assert.equal(data.pendingConditions[0].id,"chilled");
  await page.locator("#file").setInputFiles({name:"authoring.json",mimeType:"application/json",buffer:await readFile(filePath)});await page.locator("#section-roster").waitFor({state:"attached"});
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(ok=>server.close(ok));}
});
