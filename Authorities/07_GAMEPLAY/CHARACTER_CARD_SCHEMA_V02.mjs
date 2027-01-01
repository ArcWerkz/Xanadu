/**
 * Xanadu Character Card data contract.
 * Catalogue snapshot is grounded in PLAYER_CLASS_COMBAT_AUTHORITY 1.4.11,
 * SKILL_POOL 1.3.20, and GAME_STATE_AUTHORITY 1.5.16.
 * This module validates authoring data; it does not execute gameplay.
 */
export const SCHEMA_ID = "xanadu.character-card";
export const SCHEMA_VERSION = "0.2.0";
export const SOURCE_AUTHORITIES = Object.freeze({
  playerClassCombat: "1.4.11",
  skillPool: "1.3.20",
  skillLedger: "1.0.51",
  gameState: "1.5.16"
});

const freeze = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};

export const CLASS_CATALOGUE = freeze({
  dosa: { name:"Dosa", classAbilities:["lantern","mirror"], disciplines:{
    occultism:{name:"Occultism",skills:["embalm"]},
    purification:{name:"Purification",skills:["purify","osmose"]}
  }, combatActions:[] },
  mercenary: { name:"Mercenary", classAbilities:["shoot","grenade"], disciplines:{
    combat_stim:{name:"Combat Stim",skills:["adrenaline","sedative"]},
    bullet_arts:{name:"Bullet Arts",skills:["craft_bullet","fire_shot","ice_shot"]}
  }, combatActions:[] },
  hunter: { name:"Hunter", classAbilities:["mark","shot_correction","shoot","poach"], disciplines:{
    hound:{name:"Hound",skills:["eat","roar","swipe"]},
    hunt:{name:"Hunt",skills:["bodyguard","assault"]}
  }, combatActions:[] },
  brawler: { name:"Brawler", classAbilities:[], disciplines:{
    stance:{name:"Stance",skills:["guard_stance","release","killer_stance"]}
  }, combatActions:["stinger","athletics"], playerCommands:["pummel"] },
  gambler: { name:"Gambler", classAbilities:["shoot","coin_toss"], disciplines:{
    miser:{name:"Miser",skills:["haggle","bribe","extort"]},
    twelve_chambers:{name:"12 Chambers",skills:["twelve_chambers"]}
  }, combatActions:["take_cover"] },
  soul_etcher: { name:"Soul Etcher", classAbilities:["shoot","absorb","point","detonate"], disciplines:{
    homunculus_arts:{name:"Homunculus Arts",skills:["crystallize","process","prime","re_genesis"]},
    body_horror:{name:"Body Horror",skills:["body_horror_heart"]}
  }, combatActions:[] }
});

export const SKILL_CATALOGUE = freeze({
  lantern:["Lantern","dosa"], mirror:["Mirror","dosa"],
  shoot:["Shoot","class"], grenade:["Conditional Grenade","class"],
  purify:["Purify","discipline"], osmose:["Osmose","discipline"], embalm:["Embalm","discipline"],
  adrenaline:["Adrenaline","discipline"], sedative:["Sedative","discipline"],
  craft_bullet:["Craft Bullet","discipline"], fire_shot:["Fire Shot","discipline"], ice_shot:["Ice Shot","discipline"],
  mark:["Mark","class"], shot_correction:["Shot Correction","class"], bodyguard:["Bodyguard","discipline"],
  assault:["Assault","discipline"], poach:["Poach","class"],
  guard_stance:["Grit","class"], killer_stance:["Grin","class"], release:["Release","discipline"],
  pummel:["Pummel","class"], stinger:["Stinger","discipline"], athletics:["Athletics","class"],
  take_cover:["Take Cover","class"], eat:["Eat","companion"], revert:["Revert","companion"],
  coin_toss:["Coin Toss","class"], haggle:["Haggle","discipline"], bribe:["Bribe","discipline"],
  extort:["Extort","discipline"], twelve_chambers:["12 Chambers","discipline"],
  crystallize:["Crystallize","discipline"], process:["Process","discipline"], prime:["Prime","discipline"],
  re_genesis:["Re-Genesis","discipline"], absorb:["Absorb","class"], point:["Point","class"],
  detonate:["Detonate","class"], body_horror_heart:["Body Horror Heart","discipline"],
  embody:["Embody","companion"], gnash:["Gnash","yoma"], swipe:["Swipe","yoma"],
  pester:["Pester","yoma"], split:["Split","yoma"], devour:["Devour","yoma"],
  encrust:["Encrust","yoma"], roar:["Roar","yoma"], snipe:["Snipe","yoma"],
  needle_rain:["Needle Rain","yoma"], enshade:["Enshade","yoma"], reflex:["Reflex","yoma"],
  regenerate:["Regenerate","yoma"], burned:["Burned","condition"], befuddled:["Befuddled","condition"],
  confused:["Confused","condition"], stalwart:["Stalwart","condition"], frenzied:["Frenzied","condition"],
  bite:["Bite","autonomous"], scratch_fleas:["Scratch Fleas","autonomous"],
  shadewalk:["Shadewalk","spell"], falcon:["Falcon","spell"], quick_step:["Quickstep","spell"],
  safeguard:["Safeguard","spell"], samsara:["Samsara","spell"], refract:["Refract","spell"],
  temperance:["Temperance","condition"], curse_word:["Curse Word","condition"],
  instigate:["Instigate","spell"], dissonance:["Dissonance","condition"], subjugation:["Subjugation","spell"],
  subsume:["Subsume","spell"], entice:["Entice","spell"], embolden:["Embolden","spell"],
  enthrall:["Enthrall","spell"], vigilance:["Vigilance","spell"], inspired:["Inspired","spell"],
  inspire:["Inspire","spell"], restore:["Restore","spell"], renew:["Renew","spell"]
});

export const COMPANION_CATALOGUE = freeze({
  dog:{name:"Dog",ownerClass:"dosa",control:"player-commanded companion"},
  hound:{name:"Hunter's Hound",ownerClass:"hunter",control:"hunter-commanded companion"}
});

export function getClassSkillOptions(classId) {
  const definition = CLASS_CATALOGUE[classId];
  if (!definition) return [];
  const result = [
    ...definition.classAbilities.map(skillId => ({skillId, source:{type:"class",id:classId}})),
    ...definition.combatActions.map(skillId => ({skillId, source:{type:"combat_action",id:classId}})),
    ...Object.entries(definition.disciplines).flatMap(([disciplineId, discipline]) =>
      discipline.skills.map(skillId => ({skillId,source:{type:"discipline",id:disciplineId}})))
  ];
  return result.filter(item => SKILL_CATALOGUE[item.skillId]);
}

export function createEmptyCard() {
  return {
    schema:SCHEMA_ID, schemaVersion:SCHEMA_VERSION, id:"",
    lore:{name:"",title:"",summary:"",biography:"",traits:[]},
    identityClassBuild:{
      classId:"dosa", skills:[],
      starting:{level:1,resources:{hp:null,mp:null},
        stats:{wit:1,soul:1,humanity:1,might:1},equipment:[]},
      companion:{enabled:false,source:"none"}
    },
    presentationArt:{portrait:null,portraitPosition:"center",accent:"#b99b69",notes:""},
    compiler:{format:"XCHAR-GZIP",compression:"gzip",runtimeReady:false}
  };
}

export function validateCard(card) {
  const errors=[];
  const add=(path,message)=>errors.push({path,message});
  if (!card || typeof card!=="object" || Array.isArray(card)) return [{path:"$",message:"Character card must be an object."}];
  if(typeof card.id!=="string"||!card.id.trim()) add("id","Character card ID is required.");
  if(card.schema!==SCHEMA_ID) add("schema","Unsupported character-card schema.");
  if(card.schemaVersion!==SCHEMA_VERSION) add("schemaVersion","Unsupported schema version; import through a compatible migration before editing.");
  const lore=card.lore;
  if(!lore||typeof lore!=="object"||Array.isArray(lore)) { add("lore","Lore must be an object."); }
  const safeLore=lore&&typeof lore==="object"&&!Array.isArray(lore)?lore:{};
  if(typeof safeLore.name!=="string"||!safeLore.name.trim()) add("lore.name","Character name is required.");
  for(const key of ["title","summary","biography"]) if(typeof safeLore[key]!=="string") add("lore."+key,"Lore field must be text.");
  if(!Array.isArray(safeLore.traits)||safeLore.traits.some(x=>typeof x!=="string")) add("lore.traits","Traits must be an array of text values.");
  const build=card.identityClassBuild;
  if(!build||typeof build!=="object"||Array.isArray(build)) add("identityClassBuild","Identity / Class Build must be an object.");
  const safeBuild=build&&typeof build==="object"&&!Array.isArray(build)?build:{};
  const classId=safeBuild.classId;
  if(!CLASS_CATALOGUE[classId]) add("identityClassBuild.classId","Choose one of the six registered Player classes.");
  const allowed=new Map(getClassSkillOptions(classId).map(x=>[x.skillId,x]));
  if(!Array.isArray(safeBuild.skills)) add("identityClassBuild.skills","Skills must be an array.");
  else {
    const seen=new Set();
    safeBuild.skills.forEach((entry,index)=>{
      const path="identityClassBuild.skills["+index+"]";
      if(!entry||typeof entry!=="object"){add(path,"Skill entry must be an object.");return;}
      if(!SKILL_CATALOGUE[entry.skillId]) add(path+".skillId","Skill ID is not in the canonical Skill Pool.");
      if(!allowed.has(entry.skillId)) add(path+".skillId","Skill is not registered for the selected class.");
      else if(JSON.stringify(entry.source)!==JSON.stringify(allowed.get(entry.skillId).source)) add(path+".source","Skill source does not match the selected class catalogue.");
      if(seen.has(entry.skillId)) add(path+".skillId","Duplicate skill reference.");
      seen.add(entry.skillId);
      if(typeof entry.notes!=="string") add(path+".notes","Skill notes must be text.");
    });
  }
  const start=safeBuild.starting;
  if(!start||typeof start!=="object"||Array.isArray(start)) add("identityClassBuild.starting","Starting configuration must be an object.");
  const safeStart=start&&typeof start==="object"&&!Array.isArray(start)?start:{};
  const stats=safeStart.stats&&typeof safeStart.stats==="object"?safeStart.stats:{};
  const resources=safeStart.resources&&typeof safeStart.resources==="object"?safeStart.resources:{};
  if(!Number.isInteger(safeStart.level)||safeStart.level<1) add("identityClassBuild.starting.level","Starting level must be a whole number of at least 1.");
  for(const key of ["wit","soul","humanity","might"]) if(!Number.isFinite(stats[key])||stats[key]<0) add("identityClassBuild.starting.stats."+key,"Base stat must be a finite number of 0 or higher.");
  for(const key of ["hp","mp"]) if(resources[key]!==null && resources[key]!==undefined && (!Number.isFinite(resources[key])||resources[key]<0)) add("identityClassBuild.starting.resources."+key,"Starting resource override must be a non-negative number or null.");
  if(!Array.isArray(safeStart.equipment)) add("identityClassBuild.starting.equipment","Equipment must be an array of item references.");
  else {
    const seenItems=new Set();
    safeStart.equipment.forEach((item,index)=>{
      if(!item||typeof item!=="object"||Array.isArray(item)) { add("identityClassBuild.starting.equipment["+index+"]","Equipment entry must be an object."); return; }
      if(typeof item.id!=="string"||!item.id.trim()) add("identityClassBuild.starting.equipment["+index+"].id","Equipment needs a canonical item ID.");
      else if(seenItems.has(item.id)) add("identityClassBuild.starting.equipment["+index+"].id","Duplicate equipment item ID.");
      else seenItems.add(item.id);
      if(!Number.isInteger(item.quantity)||item.quantity<1) add("identityClassBuild.starting.equipment["+index+"].quantity","Quantity must be a whole number of at least 1.");
    });
  }
  const companion=safeBuild.companion;
  if(!companion||typeof companion!=="object"||Array.isArray(companion)) add("identityClassBuild.companion","Companion configuration must be an object.");
  const safeCompanion=companion&&typeof companion==="object"&&!Array.isArray(companion)?companion:{};
  if(safeCompanion.enabled){
    if(safeCompanion.source==="canonical"){
      const profile=COMPANION_CATALOGUE[safeCompanion.profileId];
      if(!profile) add("identityClassBuild.companion.profileId","Choose a registered canonical Companion.");
      else if(profile.ownerClass!==classId) add("identityClassBuild.companion.profileId","This Companion is not compatible with the selected class.");
      if(safeCompanion.notes!==undefined&&typeof safeCompanion.notes!=="string") add("identityClassBuild.companion.notes","Companion notes must be text.");
    } else if(safeCompanion.source==="custom"){
      if(typeof safeCompanion.name!=="string"||!safeCompanion.name.trim()) add("identityClassBuild.companion.name","A custom Companion draft requires a name.");
      if(!Array.isArray(safeCompanion.skillRefs)) add("identityClassBuild.companion.skillRefs","Custom Companion skill references must be an array.");
      else safeCompanion.skillRefs.forEach((id,index)=>{if(!SKILL_CATALOGUE[id])add("identityClassBuild.companion.skillRefs["+index+"]","Unknown canonical Skill Pool ID.");});
      if(safeCompanion.notes!==undefined&&typeof safeCompanion.notes!=="string") add("identityClassBuild.companion.notes","Companion notes must be text.");
    } else add("identityClassBuild.companion.source","Enabled Companion must be canonical or a custom definition draft.");
  }
  const compiler=card.compiler;
  if(!compiler||typeof compiler!=="object"||compiler.runtimeReady!==false) add("compiler.runtimeReady","Character-card source must remain marked as not runtime-ready.");
  const art=card.presentationArt||{};
  if(art.portrait!==null && art.portrait!==undefined && typeof art.portrait!=="string") add("presentationArt.portrait","Portrait must be a data URL string or null.");
  if(art.notes!==undefined&&typeof art.notes!=="string") add("presentationArt.notes","Presentation notes must be text.");
  if(art.portraitPosition!==undefined&&!["center","top","bottom","left","right"].includes(art.portraitPosition)) add("presentationArt.portraitPosition","Unknown portrait focal position.");
  if(typeof art.accent!=="string"||!/^#[0-9a-f]{6}$/i.test(art.accent)) add("presentationArt.accent","Accent must be a six-digit hex color.");
  return errors;
}

export function normalizeImportedCard(input) {
  if(!input||typeof input!=="object"||Array.isArray(input)) throw new TypeError("Imported character card must be a JSON object.");
  if(input.schema!==SCHEMA_ID) throw new TypeError("Unsupported character-card schema.");
  if(input.schemaVersion!==SCHEMA_VERSION) throw new TypeError("Only schema version "+SCHEMA_VERSION+" is supported by this prototype.");
  return structuredClone(input);
}
