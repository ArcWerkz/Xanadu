import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {createEmptyCard} from "../../Authorities/07_GAMEPLAY/CHARACTER_CARD_SCHEMA.mjs";
import {createEmptyMovementCard,createMovementAssetReference} from "../../Authorities/07_GAMEPLAY/MOVEMENT_CARD_SCHEMA.mjs";

const root=resolve(fileURLToPath(new URL("../../",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};

test("profile assembly builds a runtime package and prepares associated skill publication",async()=>{
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
   const file=resolve(root,"."+pathname);
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   const bytes=await readFile(file);
   res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream"});res.end(bytes);
  }catch{res.writeHead(404).end("Not found");}
 });
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const address=server.address(),browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({acceptDownloads:true});page.setDefaultTimeout(5000);page.setDefaultNavigationTimeout(10000);
  const errors=[],downloads=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("download",download=>downloads.push(download));
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("http://127.0.0.1:"+address.port+"/Data/Hero/CHARACTER_PROFILE_BUILDER.html");

  const identity=createEmptyCard();
  identity.id="test_hero";identity.lore.name="Test Hero";
  identity.identityClassBuild.skills=[{skillId:"lantern",source:{type:"class",id:"dosa"},notes:""}];
  await page.locator("#identity-file").setInputFiles({name:"test-hero.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(identity))});

  const source={
   schema:"xanadu.movedata.character",version:4,
   parameters:{},cycles:{walk:"walk",jog:"jog"},cycleLengthSteps:1,
   runtimeCache:{schema:"xanadu.runtime.movement-cache",version:4,tracks:[]},
   compiler:{runtimeReady:false}
  };
  const card=createEmptyMovementCard();
  card.id="test_movement";card.name="Test Movement";
  card.assets=[createMovementAssetReference({id:"test_movement.base",uri:"embedded://movement/test_movement.base"})];
  card.profiles={default:{idle:{assetId:"test_movement.base",profile:"idle"},walk:{assetId:"test_movement.base",profile:"walk"},jog:{assetId:"test_movement.base",profile:"jog"},run:{assetId:"test_movement.base",profile:"run"},turnLeft:{assetId:"test_movement.base",profile:"turn-left"},turnRight:{assetId:"test_movement.base",profile:"turn-right"},turnBack:{assetId:"test_movement.base",profile:"turn-back"}}};
  const movement={schema:"xanadu.character-movement-package",schemaVersion:"1.0.0",card,sources:[{assetId:"test_movement.base",source}]};
  await page.locator("#movement-file").setInputFiles({name:"test-movement.xmove",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(movement))});

  const authoring={
   schema:"xanadu.character-authoring",schemaVersion:"2.0.0",
   heroes:[],companions:[],creatures:[],
   pendingSkills:[{id:"test_bolt",name:"Test Bolt",category:"yoma",domain:"combat",cost:{mp:1},target:"single_enemy",effect:{damage:2,appliesCondition:null,summary:"Test."}}],
   pendingConditions:[]
  };
  await page.locator("#authoring-file").setInputFiles({name:"authoring.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(authoring))});
  await page.getByLabel("Profile display name").fill("Published Test Hero");
  await page.getByRole("button",{name:"BUILD PROFILE PACKAGE"}).click();

  for(let i=0;i<80&&downloads.length<2;i++)await page.waitForTimeout(50);
  assert.equal(downloads.length,2,"expected skill publication package and profile package downloads");
  const downloaded=await Promise.all(downloads.map(async download=>JSON.parse(await readFile(await download.path(),"utf8"))));
  const skillPackage=downloaded.find(item=>item.schema==="xanadu.character-authoring");
  const profilePackage=downloaded.find(item=>item.schema==="xanadu.character-profile-package");
  assert.ok(skillPackage,"expected the skill publication package download");
  assert.ok(profilePackage,"expected the character profile package download");
  assert.equal(skillPackage.schema,"xanadu.character-authoring");
  assert.equal(skillPackage.pendingSkills[0].id,"test_bolt");
  assert.equal(skillPackage.profileAssociation.profileId,"test_hero.test_movement.default");
  assert.equal(profilePackage.schema,"xanadu.character-profile-package");
  assert.equal(profilePackage.compiler.runtimeReady,false);
  assert.equal(profilePackage.skillBindings[0].skillId,"lantern");
  assert.equal(profilePackage.associatedSkills[0].identity.id,"lantern");
  assert.equal(profilePackage.associatedSkills[0].rules.id,"lantern");
  assert.equal(profilePackage.skillPublication.status,"publication-package-created");
  assert.match(await page.locator("#status").textContent(),/separate skill-publication package was also downloaded/);
  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();
  server.closeAllConnections?.();
  await new Promise(done=>server.close(done));
 }
});
