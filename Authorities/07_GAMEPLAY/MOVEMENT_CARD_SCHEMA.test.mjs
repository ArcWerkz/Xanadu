import test from "node:test";
import assert from "node:assert/strict";
import {createEmptyMovementCard,createMovementAssetReference,validateMovementCard,validateMovementSource,normalizeImportedMovementCard,SCHEMA_ID,SCHEMA_VERSION,JOINT_MAP_VERSION,HUMANOID_SKELETON_ID} from "./MOVEMENT_CARD_SCHEMA.mjs";
function validCard(){
 const card=createEmptyMovementCard();card.id="hero.base";card.name="Hero Base";
 card.assets=[createMovementAssetReference({id:"hero-locomotion",uri:"Data/Hero/movement/hero.json"})];
 card.profiles.default.walk={assetId:"hero-locomotion",profile:"walk"};
 card.profiles.default.jog={assetId:"hero-locomotion",profile:"jog"};
 return card;
}
function validSource(){
 const cache={schema:"xanadu.runtime.movement-cache",version:4,tracks:[{track:"gait.cadence",section:"gait",parameter:"cadence",baseValue:1.65,impulses:{walk:[],jog:[]}}]};
 return {schema:"xanadu.movedata.character",version:4,character:"hero",parameters:{gait:{cadence:1.65,stride:.72}},cycles:{walk:"natural",jog:"brisk"},cycleLengthSteps:2,runtimeCache:cache,compiler:{runtimeReady:false}};
}
test("empty Movement Card has explicit rig, profile and non-runtime-ready compiler contract",()=>{
 const card=createEmptyMovementCard();assert.equal(card.schema,SCHEMA_ID);assert.equal(card.schemaVersion,SCHEMA_VERSION);
 assert.equal(card.compiler.runtimeReady,false);assert.deepEqual(validateMovementCard(card).map(x=>x.path),["id","name"]);
});
test("valid Movement Card accepts versioned source references and profile bindings",()=>{
 assert.deepEqual(validateMovementCard(validCard()),[]);
});
test("duplicate assets and dangling profile references are rejected",()=>{
 const card=validCard();card.assets.push({...card.assets[0]});card.profiles.default.run={assetId:"missing",profile:"run"};
 const paths=validateMovementCard(card).map(x=>x.path);
 assert.ok(paths.includes("assets[1].id"));assert.ok(paths.includes("profiles.default.run.assetId"));
});
test("rig declarations and compiler readiness are mandatory",()=>{
 const card=validCard();card.rig.skeletonId="";card.compiler.runtimeReady=true;
 const paths=validateMovementCard(card).map(x=>x.path);
 assert.ok(paths.includes("rig.skeletonId"));assert.ok(paths.includes("compiler"));
});
test("Movement Card rejects gameplay procedural modifiers at every depth",()=>{
 const card=validCard();card.profiles.default.modifiers={wounded:{weight:1}};
 assert.ok(validateMovementCard(card).some(x=>x.path.endsWith(".modifiers")));
 const source=validSource();source.runtimeCache.modifierActivation={source:"game-events"};
 assert.ok(validateMovementSource(source).some(x=>x.path.endsWith(".modifierActivation")));
});
test("clean version 4 tuner movement export is accepted as a source",()=>{
 assert.deepEqual(validateMovementSource(validSource()),[]);
});
test("legacy or modifier-bearing movement exports are rejected",()=>{
 const old=validSource();old.version=3;assert.ok(validateMovementSource(old).some(x=>x.path==="version"));
 const contaminated=validSource();contaminated.modifiers={wounded:{}};
 assert.ok(validateMovementSource(contaminated).some(x=>x.path==="$ .modifiers".replace(" ","")));
});
test("import validates and returns an isolated copy",()=>{
 const card=validCard();const copy=normalizeImportedMovementCard(card);copy.name="Changed";
 assert.equal(card.name,"Hero Base");assert.equal(copy.name,"Changed");
 assert.throws(()=>normalizeImportedMovementCard({...card,schemaVersion:"0.9.0"}),/Only Movement Card version/);
});


test("Movement Cards pin the current anatomical rig and joint-map version",()=>{
 const card=validCard();
 assert.equal(card.rig.skeletonId,HUMANOID_SKELETON_ID);
 assert.equal(card.rig.jointMapVersion,JOINT_MAP_VERSION);
 card.rig.jointMapVersion="1.0.0";
 assert.ok(validateMovementCard(card).some(x=>x.path==="rig.jointMapVersion"));
});

test("optional source content hashes are validated",()=>{
 const card=validCard();card.assets[0].sha256="not-a-hash";
 assert.ok(validateMovementCard(card).some(x=>x.path==="assets[0].sha256"));
});

test("modifier exclusion is case-insensitive",()=>{
 const card=validCard();card.profiles.default.ModifierActivation={enabled:true};
 assert.ok(validateMovementCard(card).some(x=>x.path.endsWith(".ModifierActivation")));
});
