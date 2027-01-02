import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";

const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8"};

test("Class & Skill Foundry loads live vocabulary and completes guided skill and class drafts",async()=>{
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname),file=resolve(root,"."+pathname);
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream","access-control-allow-origin":"*"});
   res.end(await readFile(file));
  }catch{res.writeHead(404).end("Not found");}
 });
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const address=server.address(),browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});page.setDefaultTimeout(7000);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.goto("http://127.0.0.1:"+address.port+"/Data/Hero/CLASS_SKILL_FOUNDRY.html");
  await page.locator("#class-audit .class-card").first().waitFor();
  assert.equal(await page.locator("#class-audit .class-card").count(),6);
  assert.ok(await page.locator("#skill-audit .record").count()>50);
  assert.ok(await page.locator("#condition-list .record").count()>0);

  await page.locator('[data-view="skill"]').click();
  await page.locator("#s-name").fill("Test Counterstep");
  await page.locator("#skill-next").click();
  await page.locator("#s-role").selectOption("discipline_skill");
  await page.locator("#s-class").selectOption("dosa");
  assert.equal(await page.locator("#s-discipline option").count(),3);
  await page.locator("#s-discipline").selectOption("occultism");
  await page.locator("#s-category").selectOption("discipline");
  await page.locator("#skill-next").click();
  await page.locator("#s-target").selectOption({index:1});
  await page.locator("#s-gold").fill("125");
  await page.locator("#s-delay-unit").selectOption("turns");
  await page.locator("#s-delay").fill("2");
  await page.locator("#skill-next").click();
  await page.locator("#add-gambit").click();
  await page.locator('[data-rule-field="effect"]').last().selectOption({index:1});
  await page.locator('[data-rule-field="quantity"]').last().fill("2");
  await page.locator('[data-rule-field="damageAmount"]').last().fill("18");
  await page.locator('[data-rule-field="damageType"]').last().fill("fire");
  await page.locator("#add-gambit").click();
  await page.locator('[data-rule-field="effect"]').last().selectOption({index:1});
  await page.locator('[data-rule-up]').last().click();
  assert.equal(await page.locator(".gambit-rule").count(),2);
  await page.locator('[data-rule-toggle]').first().click();
  assert.ok((await page.locator(".gambit-rule").first().getAttribute("class")).includes("disabled"));
  await page.locator("#s-mechanics").fill("After a successful evade, gain a brief counter window.");
  await page.locator("#skill-next").click();
  assert.match(await page.locator("#skill-review").textContent(),/Gold 125/);
  assert.match(await page.locator("#skill-review").textContent(),/Delay: 2 turns/);
  assert.match(await page.locator("#skill-review").textContent(),/damage 18 fire/);
  await page.locator("#skill-save").click();
  assert.match(await page.locator("#skill-status").textContent(),/Skill draft saved locally/);

  await page.locator('[data-view="class"]').click();
  await page.locator("#c-name").fill("Test Vanguard");
  await page.locator("#class-next").click();
  await page.locator("#c-abilities input[value='lantern']").check();
  await page.locator("#class-next").click();
  await page.locator("#c-actions input[value='pummel']").check();
  await page.locator("#class-next").click();
  await page.locator("#d-name").fill("Test Guard");
  await page.locator("#d-id").fill("test_guard");
  await page.locator("#d-skills input[value='purify']").check();
  await page.locator("#add-discipline").click();
  await page.locator("#class-next").click();
  await page.locator("#class-next").click();
  await page.locator("#class-save").click();
  assert.match(await page.locator("#class-status").textContent(),/Class draft saved locally/);
  assert.equal(await page.locator("#draft-skills .record").count(),1);
  assert.equal(await page.locator("#draft-classes .record").count(),1);

  await page.locator('[data-view="mechanics"]').click();
  assert.ok(await page.locator("#handler-list tr").count()>0);
  assert.ok(await page.locator("#language-verbs .record").count()>0);
  assert.ok(await page.locator("#language-nouns .record").count()>0);
  assert.ok(await page.locator("#language-quantities .record").count()>0);
  assert.ok((await page.locator("#language-durations").textContent()).includes("Yōma rounds"));
  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();server.closeAllConnections?.();await new Promise(done=>server.close(done));
 }
});
