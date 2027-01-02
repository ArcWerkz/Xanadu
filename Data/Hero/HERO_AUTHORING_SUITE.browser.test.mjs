import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";

const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};

test("authoring suite navigation and Hero, Entity, and Yōma actions remain interactive",async()=>{
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
   const file=resolve(root,"."+pathname);
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream","access-control-allow-origin":"*"});
   res.end(await readFile(file));
  }catch{res.writeHead(404).end("Not found");}
 });
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const address=server.address(),browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
 try{
  const page=await browser.newPage({acceptDownloads:true});
  page.setDefaultTimeout(7000);page.setDefaultNavigationTimeout(12000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text())});
  await page.goto("http://127.0.0.1:"+address.port+"/Data/Hero/HERO_AUTHORING_SUITE.html");

  await page.getByRole("button",{name:"ENTITY WORKSHOP"}).click();
  assert.equal(await page.locator('[data-view="entity"]').isVisible(),true);
  await page.getByRole("button",{name:"3D CREATURE WORKSHOP"}).click();
  assert.equal(await page.locator('iframe[title="Three-dimensional creature modeling and sculpting workshop"]').isVisible(),true);
  const creature=page.frameLocator('iframe[title="Three-dimensional creature modeling and sculpting workshop"]');
  await creature.locator("#toggle-authoring-sidebar").click();
  assert.equal(await creature.locator("#toggle-authoring-sidebar").textContent(),"Expand");
  await creature.locator("#turntable-toggle").click();
  assert.match(await creature.locator("#status").textContent(),/rotation|viewport has not initialized/i);
  await page.getByRole("button",{name:"ENTITY REGISTRY"}).click();
  const entity=page.frameLocator('iframe[title="Non-player entity registration"]');
  await entity.locator('[data-tab="npc"]').click();
  await entity.locator("#npc-name").fill("Test Archivist");
  await entity.locator("#npc-id").fill("test_archivist");
  await entity.getByRole("button",{name:"ADD NPC TO ENTITY REGISTRY"}).click();
  await entity.locator("#npc-status").getByText("NPC added to the non-player authoring registry.").waitFor();

  await page.getByRole("button",{name:"YŌMA WORKSHOP"}).click();
  const yoma=page.frameLocator('iframe[title="Yōma and Charm authoring"]');
  await yoma.locator('[data-view="charms"]').click();
  assert.equal(await yoma.locator("#charms-view").isVisible(),true);
  await yoma.locator('[data-view="drafts"]').click();
  await yoma.locator("#draft-name").fill("Test Warden");
  await yoma.locator("#draft-id").fill("test_warden");
  await yoma.locator("#save-draft").click();
  await yoma.getByText("Draft saved locally. It is not registered with runtime authorities.").waitFor();
  await yoma.locator("#new-draft").click();
  assert.equal(await yoma.locator("#draft-name").inputValue(),"");

  await page.getByRole("button",{name:"HERO WORKSHOP"}).click();
  const hero=page.frameLocator('iframe[title="Hero character, lore, and flavor builder"]');
  await hero.locator("#hero").fill("dosa");
  await hero.locator("#name").fill("Test Dosa");
  await hero.locator("#class").selectOption("dosa");
  await hero.getByText("Occultism",{exact:true}).waitFor();
  await hero.getByText("Purification",{exact:true}).waitFor();
  assert.equal(await hero.locator("#preview-name").textContent(),"Test Dosa");
  assert.equal(await hero.locator("#preview-class").textContent(),"DOSA");
  await hero.locator('[data-work-tab="story"]').click();
  assert.equal(await hero.locator('[data-work-panel="story"]').isVisible(),true);
  await hero.locator('[data-work-tab="identity"]').click();
  await hero.locator("#appearance").fill("A distinctive silhouette.");
  await hero.locator("#premise").fill("A narrative premise.");
  await hero.locator("#save").click();
  await hero.getByText("Lore record saved locally.",{exact:false}).waitFor();
  assert.equal(await hero.locator("#hero").inputValue(),"dosa");
  assert.equal(await hero.locator("#name").inputValue(),"Test Dosa");
  assert.equal(await hero.locator("#appearance").inputValue(),"A distinctive silhouette.");

  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();
  server.closeAllConnections?.();
  await new Promise(done=>server.close(done));
 }
});
