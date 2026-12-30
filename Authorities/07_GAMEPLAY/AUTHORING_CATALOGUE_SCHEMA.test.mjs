import test from "node:test";
import assert from "node:assert/strict";
import {createEmptyCatalogue,createEmptyCustomClass,createEmptyCreature,SEED_CREATURES,validateCreature,validateCustomClass,validateCatalogue} from "./AUTHORING_CATALOGUE_SCHEMA.mjs";

test("seed catalogue includes animals and a non-animal creature category",()=>{
 const c=createEmptyCatalogue();
 assert.ok(c.creatures.some(x=>x.kind==="animal"&&x.id==="dog"));
 assert.ok(c.creatures.some(x=>x.kind==="creature"&&x.id==="yoma"));
 assert.ok(c.creatures.some(x=>x.companionEligible));
 assert.deepEqual(validateCatalogue(c),[]);
});
test("custom animal can be added as a world creature and Companion candidate",()=>{
 const c=createEmptyCreature();Object.assign(c,{id:"snow_fox",name:"Snow Fox",kind:"animal",description:"Arctic fox.",worldRoles:["wildlife","companion"],companionEligible:true});
 assert.deepEqual(validateCreature(c),[]);
});
test("creature validation rejects duplicate-shape or invalid definitions",()=>{
 const c=createEmptyCreature();Object.assign(c,{id:"Bad ID",name:"",kind:"monster",companionEligible:"yes"});
 assert.ok(validateCreature(c).length>=3);
});
test("custom class accepts canonical skill references and eligible creature IDs",()=>{
 const c=createEmptyCustomClass();Object.assign(c,{id:"pathfinder",name:"Pathfinder",description:"A field specialist.",classAbilities:["mark"],disciplines:[{id:"tracking",name:"Tracking",skillIds:["poach"]}],companionSpeciesIds:["wolf"]});
 assert.deepEqual(validateCustomClass(c,SEED_CREATURES),[]);
});
test("custom class rejects unknown skills, ineligible species and runtime claims",()=>{
 const c=createEmptyCustomClass();Object.assign(c,{id:"pathfinder",name:"Pathfinder",classAbilities:["not_a_skill"],disciplines:[],companionSpeciesIds:["bear"],runtimeReady:true});
 const errors=validateCustomClass(c,SEED_CREATURES);
 assert.ok(errors.some(x=>x.path==="classAbilities[0]"));
 assert.ok(errors.some(x=>x.path==="companionSpeciesIds[0]"));
 assert.ok(errors.some(x=>x.path==="runtimeReady"));
});
test("catalogue rejects duplicate creature and custom class IDs",()=>{
 const c=createEmptyCatalogue();c.creatures.push({...c.creatures[0]});c.customClasses=[{...createEmptyCustomClass(),id:"pathfinder",name:"Pathfinder"},{...createEmptyCustomClass(),id:"pathfinder",name:"Other"}];
 const errors=validateCatalogue(c);
 assert.ok(errors.some(x=>x.message==="Duplicate creature ID."));
 assert.ok(errors.some(x=>x.message==="Duplicate custom class ID."));
});
