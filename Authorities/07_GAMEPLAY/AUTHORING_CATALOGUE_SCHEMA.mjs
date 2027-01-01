import {SKILL_CATALOGUE} from "./CHARACTER_CARD_SCHEMA.mjs";

export const CATALOGUE_SCHEMA_ID="xanadu.authoring-catalogue";
export const CATALOGUE_SCHEMA_VERSION="1.0.0";

export const SEED_CREATURES=Object.freeze([
 {id:"dog",name:"Dog",kind:"animal",description:"Domestic canine.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"cat",name:"Cat",kind:"animal",description:"Domestic feline.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"wolf",name:"Wolf",kind:"animal",description:"Wild canine.",worldRoles:["wildlife","enemy","companion"],companionEligible:true},
 {id:"fox",name:"Fox",kind:"animal",description:"Wild canine.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"deer",name:"Deer",kind:"animal",description:"Hoofed mammal.",worldRoles:["wildlife","mount"],companionEligible:true},
 {id:"horse",name:"Horse",kind:"animal",description:"Domesticated equine.",worldRoles:["wildlife","mount","companion"],companionEligible:true},
 {id:"bear",name:"Bear",kind:"animal",description:"Large wild mammal.",worldRoles:["wildlife","enemy"],companionEligible:false},
 {id:"boar",name:"Boar",kind:"animal",description:"Wild pig.",worldRoles:["wildlife","enemy"],companionEligible:false},
 {id:"raven",name:"Raven",kind:"animal",description:"Large corvid.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"owl",name:"Owl",kind:"animal",description:"Nocturnal bird of prey.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"snake",name:"Snake",kind:"animal",description:"Reptile.",worldRoles:["wildlife","enemy","companion"],companionEligible:true},
 {id:"rabbit",name:"Rabbit",kind:"animal",description:"Small mammal.",worldRoles:["wildlife","companion"],companionEligible:true},
 {id:"yoma",name:"Yōma",kind:"creature",description:"Supernatural creature category; define individual entries separately.",worldRoles:["hostile","supernatural"],companionEligible:false}
].map(x=>Object.freeze({...x,worldRoles:Object.freeze([...x.worldRoles])})));

export function createEmptyCreature(){
 return {id:"",name:"",kind:"animal",description:"",worldRoles:["wildlife"],companionEligible:false};
}
export function createEmptyCustomClass(){
 return {id:"",name:"",description:"",classAbilities:[],disciplines:[],combatActions:[],companionSpeciesIds:[],runtimeReady:false};
}
export function createEmptyCatalogue(){
 return {schema:CATALOGUE_SCHEMA_ID,schemaVersion:CATALOGUE_SCHEMA_VERSION,creatures:SEED_CREATURES.map(x=>({...x,worldRoles:[...x.worldRoles]})),skillDefinitions:[],verbs:[],adjectives:[],customClasses:[]};
}
const idPattern=/^[a-z][a-z0-9_]*$/;
const unique=(values)=>new Set(values).size===values.length;
export function validateCreature(entry){
 const errors=[];
 if(!entry||typeof entry!=="object"||Array.isArray(entry))return [{path:"$",message:"Creature entry must be an object."}];
 if(typeof entry.id!=="string"||!idPattern.test(entry.id))errors.push({path:"id",message:"ID must be lowercase snake_case and start with a letter."});
 if(typeof entry.name!=="string"||!entry.name.trim())errors.push({path:"name",message:"Name is required."});
 if(!["animal","creature"].includes(entry.kind))errors.push({path:"kind",message:"Choose animal or creature."});
 if(typeof entry.description!=="string")errors.push({path:"description",message:"Description must be text."});
 if(!Array.isArray(entry.worldRoles)||entry.worldRoles.some(x=>typeof x!=="string"||!x.trim()))errors.push({path:"worldRoles",message:"World roles must be an array of non-empty labels."});
 if(typeof entry.companionEligible!=="boolean")errors.push({path:"companionEligible",message:"Companion eligibility must be true or false."});
 return errors;
}
export function validateCustomClass(entry,creatures=SEED_CREATURES,skillDefinitions=[]){
 const customSkillIds=new Set((Array.isArray(skillDefinitions)?skillDefinitions:[]).map(x=>x?.id));
 const errors=[];
 if(!entry||typeof entry!=="object"||Array.isArray(entry))return [{path:"$",message:"Class definition must be an object."}];
 if(typeof entry.id!=="string"||!idPattern.test(entry.id))errors.push({path:"id",message:"ID must be lowercase snake_case and start with a letter."});
 if(typeof entry.name!=="string"||!entry.name.trim())errors.push({path:"name",message:"Name is required."});
 if(typeof entry.description!=="string")errors.push({path:"description",message:"Description must be text."});
 for(const key of ["classAbilities","combatActions","companionSpeciesIds"]){
  if(!Array.isArray(entry[key]))errors.push({path:key,message:key+" must be an array."});
  else if(entry[key].some(x=>typeof x!=="string"||!x.trim()))errors.push({path:key,message:key+" entries must be non-empty IDs."});
  else if(!unique(entry[key]))errors.push({path:key,message:key+" contains duplicate IDs."});
 }
 if(Array.isArray(entry.classAbilities))entry.classAbilities.forEach((id,i)=>{if(!SKILL_CATALOGUE[id]&&!customSkillIds.has(id))errors.push({path:"classAbilities["+i+"]",message:"Unknown skill ID. Add it to the Custom Skill Library or select a canonical Skill Pool entry."});});
 if(Array.isArray(entry.combatActions))entry.combatActions.forEach((id,i)=>{if(!SKILL_CATALOGUE[id]&&!customSkillIds.has(id))errors.push({path:"combatActions["+i+"]",message:"Unknown skill ID. Add it to the Custom Skill Library or select a canonical Skill Pool entry."});});
 if(!Array.isArray(entry.disciplines))errors.push({path:"disciplines",message:"Disciplines must be an array."});
 else{
  const seen=new Set();
  entry.disciplines.forEach((d,i)=>{
   if(!d||typeof d!=="object"||Array.isArray(d)){errors.push({path:"disciplines["+i+"]",message:"Discipline must be an object."});return;}
   if(typeof d.id!=="string"||!idPattern.test(d.id))errors.push({path:"disciplines["+i+"].id",message:"Discipline ID must be lowercase snake_case."});
   if(seen.has(d.id))errors.push({path:"disciplines["+i+"].id",message:"Duplicate Discipline ID."});seen.add(d.id);
   if(typeof d.name!=="string"||!d.name.trim())errors.push({path:"disciplines["+i+"].name",message:"Discipline name is required."});
   if(!Array.isArray(d.skillIds))errors.push({path:"disciplines["+i+"].skillIds",message:"Discipline skill IDs must be an array."});
   else d.skillIds.forEach((id,j)=>{if(!SKILL_CATALOGUE[id]&&!customSkillIds.has(id))errors.push({path:"disciplines["+i+"].skillIds["+j+"]",message:"Unknown skill ID. Add it to the Custom Skill Library or select a canonical Skill Pool entry."});});
  });
 }
 if(Array.isArray(entry.companionSpeciesIds)){
  const known=new Set(creatures.filter(x=>x.companionEligible).map(x=>x.id));
  entry.companionSpeciesIds.forEach((id,i)=>{if(!known.has(id))errors.push({path:"companionSpeciesIds["+i+"]",message:"Species is missing or not marked Companion-eligible."});});
 }
 if(entry.runtimeReady!==false)errors.push({path:"runtimeReady",message:"Custom class definitions must remain authoring-only (runtimeReady false)."});
 return errors;
}
export function validateSkillDefinition(entry){
 const errors=[];
 if(!entry||typeof entry!=="object"||Array.isArray(entry))return [{path:"$",message:"Skill definition must be an object."}];
 if(typeof entry.id!=="string"||!idPattern.test(entry.id))errors.push({path:"id",message:"Skill ID must be lowercase snake_case and start with a letter."});
 if(typeof entry.name!=="string"||!entry.name.trim())errors.push({path:"name",message:"Skill name is required."});
 if(!["passive","action","discipline","companion","general"].includes(entry.category))errors.push({path:"category",message:"Choose a supported skill type."});
 if(typeof entry.description!=="string")errors.push({path:"description",message:"Description must be text."});
 if(SKILL_CATALOGUE[entry.id])errors.push({path:"id",message:"This ID belongs to the canonical Skill Pool and cannot be overridden."});
 return errors;
}
export function validateVocabularyEntry(entry,kind){
 const errors=[];
 if(!entry||typeof entry!=="object"||Array.isArray(entry))return [{path:"$",message:"Vocabulary entry must be an object."}];
 if(typeof entry.id!=="string"||!idPattern.test(entry.id))errors.push({path:"id",message:"ID must be lowercase snake_case and start with a letter."});
 if(typeof entry.name!=="string"||!entry.name.trim())errors.push({path:"name",message:"Name is required."});
 if(typeof entry.group!=="string"||!entry.group.trim())errors.push({path:"group",message:"Group is required."});
 if(typeof entry.description!=="string")errors.push({path:"description",message:"Description must be text."});
 return errors;
}
export function validateCatalogue(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return [{path:"$",message:"Catalogue must be an object."}];
 const errors=[];
 if(value.schema!==CATALOGUE_SCHEMA_ID)errors.push({path:"schema",message:"Unsupported catalogue schema."});
 if(value.schemaVersion!==CATALOGUE_SCHEMA_VERSION)errors.push({path:"schemaVersion",message:"Unsupported catalogue version."});
 if(!Array.isArray(value.creatures))errors.push({path:"creatures",message:"Creatures must be an array."});
 else{
  const seen=new Set();
  value.creatures.forEach((x,i)=>{validateCreature(x).forEach(e=>errors.push({path:"creatures["+i+"]."+e.path,message:e.message}));if(x?.id&&seen.has(x.id))errors.push({path:"creatures["+i+"].id",message:"Duplicate creature ID."});if(x?.id)seen.add(x.id);});
 }
 for(const kind of ["verbs","adjectives"]){
  if(value[kind]!==undefined&&!Array.isArray(value[kind]))errors.push({path:kind,message:kind+" must be an array."});
  else if(Array.isArray(value[kind])){const seen=new Set();value[kind].forEach((x,i)=>{validateVocabularyEntry(x,kind).forEach(e=>errors.push({path:kind+"["+i+"]."+e.path,message:e.message}));if(x?.id&&seen.has(x.id))errors.push({path:kind+"["+i+"].id",message:"Duplicate "+kind+" ID."});if(x?.id)seen.add(x.id)});}
 }
 if(value.skillDefinitions!==undefined&&!Array.isArray(value.skillDefinitions))errors.push({path:"skillDefinitions",message:"Custom skill definitions must be an array."});
 else if(Array.isArray(value.skillDefinitions)){
  const seenSkills=new Set();
  value.skillDefinitions.forEach((x,i)=>{validateSkillDefinition(x).forEach(e=>errors.push({path:"skillDefinitions["+i+"]."+e.path,message:e.message}));if(x?.id&&seenSkills.has(x.id))errors.push({path:"skillDefinitions["+i+"].id",message:"Duplicate custom skill ID."});if(x?.id)seenSkills.add(x.id);});
 }
 if(!Array.isArray(value.customClasses))errors.push({path:"customClasses",message:"Custom classes must be an array."});
 else{
  const seen=new Set();
  value.customClasses.forEach((x,i)=>{validateCustomClass(x,value.creatures||[],value.skillDefinitions||[]).forEach(e=>errors.push({path:"customClasses["+i+"]."+e.path,message:e.message}));if(x?.id&&seen.has(x.id))errors.push({path:"customClasses["+i+"].id",message:"Duplicate custom class ID."});if(x?.id)seen.add(x.id);});
 }
 return errors;
}
