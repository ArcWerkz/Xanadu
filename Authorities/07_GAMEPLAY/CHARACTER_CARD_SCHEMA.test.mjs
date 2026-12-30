import test from "node:test";
import assert from "node:assert/strict";
import {createEmptyCard,validateCard,normalizeImportedCard,getClassSkillOptions,CLASS_CATALOGUE,COMPANION_CATALOGUE,SCHEMA_VERSION} from "./CHARACTER_CARD_SCHEMA.mjs";

test("empty card has the current schema and four numeric base stats",()=>{
 const card=createEmptyCard();
 assert.equal(card.schemaVersion,SCHEMA_VERSION);
 assert.deepEqual(card.identityClassBuild.starting.stats,{wit:1,soul:1,humanity:1,might:1});
 assert.deepEqual(validateCard(card).map(x=>x.path),["id","lore.name"]);
});
test("all six classes expose only catalogue-backed skill references",()=>{
 assert.deepEqual(Object.keys(CLASS_CATALOGUE).sort(),["brawler","dosa","gambler","hunter","mercenary","soul_etcher"]);
 for(const id of Object.keys(CLASS_CATALOGUE)) {
  const card=createEmptyCard(); card.id="test"; card.lore.name="Test"; card.identityClassBuild.classId=id;
  assert.deepEqual(validateCard(card),[]);
  for(const item of getClassSkillOptions(id)) assert.ok(item.skillId);
 }
});
test("valid class skill references are accepted and cross-class references rejected",()=>{
 const card=createEmptyCard(); card.id="test"; card.lore.name="Test";
 card.identityClassBuild.skills=[{skillId:"lantern",source:{type:"class",id:"dosa"},notes:""}];
 assert.deepEqual(validateCard(card),[]);
 card.identityClassBuild.classId="hunter";
 assert.ok(validateCard(card).some(x=>x.message.includes("not registered for the selected class")));
});
test("duplicate skill and malformed stat/equipment values are rejected",()=>{
 const card=createEmptyCard(); card.id="test"; card.lore.name="Test";
 card.identityClassBuild.skills=[
  {skillId:"lantern",source:{type:"class",id:"dosa"},notes:""},
  {skillId:"lantern",source:{type:"class",id:"dosa"},notes:""}
 ];
 card.identityClassBuild.starting.stats.wit=-1;
 card.identityClassBuild.starting.equipment=[{id:"",quantity:0}];
 const paths=validateCard(card).map(x=>x.path);
 assert.ok(paths.some(x=>x.endsWith("skills[1].skillId")));
 assert.ok(paths.includes("identityClassBuild.starting.stats.wit"));
 assert.ok(paths.some(x=>x.endsWith("equipment[0].id")));
 assert.ok(paths.some(x=>x.endsWith("equipment[0].quantity")));
});
test("canonical companions are class-bound and custom companions remain drafts",()=>{
 const card=createEmptyCard(); card.id="test"; card.lore.name="Test";
 card.identityClassBuild.companion={enabled:true,source:"canonical",profileId:"dog"};
 assert.deepEqual(validateCard(card),[]);
 card.identityClassBuild.classId="hunter";
 assert.ok(validateCard(card).some(x=>x.message.includes("not compatible")));
 card.identityClassBuild.companion={enabled:true,source:"custom",name:"Ash",skillRefs:["gnash"]};
 assert.deepEqual(validateCard(card),[]);
});
test("imports reject unknown schemas and incompatible versions without mutating source",()=>{
 const card=createEmptyCard(); card.lore.name="Test";
 const copy=normalizeImportedCard(card); copy.lore.name="Changed";
 assert.equal(card.lore.name,"Test");
 assert.throws(()=>normalizeImportedCard({...card,schemaVersion:"0.1.0"}),/Only schema version/);
 assert.throws(()=>normalizeImportedCard({...card,schema:"other"}),/Unsupported/);
});

test("malformed nested data is reported instead of throwing",()=>{
 const card=createEmptyCard(); card.id="test"; card.lore.name="Test";
 card.identityClassBuild.starting.equipment=[null];
 card.identityClassBuild.companion=null;
 assert.doesNotThrow(()=>validateCard(card));
 const paths=validateCard(card).map(x=>x.path);
 assert.ok(paths.includes("identityClassBuild.starting.equipment[0]"));
 assert.ok(paths.includes("identityClassBuild.companion"));
});

test("Brawler Pummel remains a Player Action Command, not a class skill grant",()=>{
 const options=getClassSkillOptions("brawler").map(x=>x.skillId);
 assert.ok(options.includes("stinger"));
 assert.ok(options.includes("athletics"));
 assert.ok(!options.includes("pummel"));
 assert.deepEqual(CLASS_CATALOGUE.brawler.playerCommands,["pummel"]);
});

test("authoring cards cannot claim runtime readiness",()=>{
 const card=createEmptyCard(); card.id="test"; card.lore.name="Test";
 card.compiler.runtimeReady=true;
 assert.ok(validateCard(card).some(x=>x.path==="compiler.runtimeReady"));
});
