"use strict";

/**
 * Xanadu canonical Player Character Card contract.
 * Authoring data only: cards reference gameplay authorities and never execute mechanics.
 * Migrated from Performance/garbage-collection Character Select and live authorities.
 */
export const SCHEMA_ID = "xanadu.character-card";
export const SCHEMA_VERSION = "0.3.0";
export const SOURCE_AUTHORITIES = Object.freeze({
  playerClassCombat: "1.4.11",
  skillPool: "1.3.20",
  skillLedger: "1.0.51",
  gameState: "1.5.16",
  interface: "1.27.27"
});

export const PLAYER_CLASS_CATALOGUE = Object.freeze({
  dosa: { name:"Dosa", classAbilities:["lantern","mirror"], combatActions:[], playerActionCommands:[], disciplines:{occultism:["embalm"],purification:["purify","osmose"]}, companion:"dog" },
  mercenary: { name:"Mercenary", classAbilities:["shoot","grenade"], combatActions:[], playerActionCommands:[], disciplines:{combat_stim:["adrenaline","sedative"],bullet_arts:["craft_bullet","fire_shot","ice_shot"]}, companion:null },
  hunter: { name:"Hunter", classAbilities:["mark","shot_correction","shoot","poach"], combatActions:[], playerActionCommands:[], disciplines:{hunt:["bodyguard","assault"]}, companion:"hound" },
  brawler: { name:"Brawler", classAbilities:[], combatActions:["stinger","athletics"], playerActionCommands:["pummel"], disciplines:{stance:["guard_stance","release","killer_stance"]}, companion:null },
  gambler: { name:"Gambler", classAbilities:["shoot","coin_toss"], combatActions:["take_cover"], playerActionCommands:[], disciplines:{miser:["haggle","bribe","extort"],twelve_chambers:["twelve_chambers"]}, companion:null },
  soul_etcher: { name:"Soul Etcher", classAbilities:["shoot","absorb","point","detonate"], combatActions:[], playerActionCommands:[], disciplines:{homunculus_arts:["crystallize","process","prime","re_genesis"],body_horror:["body_horror_heart"]}, companion:null }
});

export const COMPANION_CATALOGUE = Object.freeze({
  dog: { name:"Dog", ownerClass:"dosa" },
  hound: { name:"Hunter's Hound", ownerClass:"hunter" }
});

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const uniqueStrings = value => Array.isArray(value) && value.every(x => typeof x === "string") && new Set(value).size === value.length;

export function validateCard(card) {
  const errors = [];
  const add = (path, message) => errors.push({path, message});
  if (!isRecord(card)) return [{path:"$",message:"Character card must be an object."}];
  if (card.schema !== SCHEMA_ID) add("schema","Unsupported character-card schema.");
  if (card.schemaVersion !== SCHEMA_VERSION) add("schemaVersion","Unsupported schema version.");
  if (typeof card.id !== "string" || !/^[a-z0-9_]+$/.test(card.id)) add("id","Card ID must be a lowercase stable identifier.");
  if (!isRecord(card.player)) add("player","Player identity is required.");
  else {
    if (typeof card.player.name !== "string" || !card.player.name.trim()) add("player.name","Player name is required.");
    for (const key of ["title","summary","biography"]) if (typeof card.player[key] !== "string") add("player."+key,"Field must be text.");
    if (!Array.isArray(card.player.traits) || !card.player.traits.every(x => typeof x === "string")) add("player.traits","Traits must be text values.");
  }
  const build = card.build;
  if (!isRecord(build)) add("build","Player build is required.");
  else {
    const cls = PLAYER_CLASS_CATALOGUE[build.classId];
    if (!cls) add("build.classId","Unknown Player Class.");
    const commands = build.actionCommands;
    if (!Array.isArray(commands)) add("build.actionCommands","Action Commands must be an array.");
    else {
      const expectedKind = id => cls?.classAbilities.includes(id) ? "class_ability" :
        cls?.combatActions.includes(id) ? "combat_action" :
        cls?.playerActionCommands.includes(id) ? "player_action_command" : null;
      const seen = new Set();
      commands.forEach((entry,i) => {
        const kind = isRecord(entry) ? expectedKind(entry.id) : null;
        if (!isRecord(entry) || !kind || entry.kind !== kind) add("build.actionCommands["+i+"]","Command ID and kind must match the registered Player Class source.");
        else if (seen.has(entry.id)) add("build.actionCommands["+i+"]","Duplicate Action Command.");
        else seen.add(entry.id);
      });
    }
    if (!Array.isArray(build.disciplines)) add("build.disciplines","Disciplines must be an array.");
    else {
      const seen = new Set();
      build.disciplines.forEach((entry,i) => {
        const path = "build.disciplines["+i+"]";
        const allowed = cls?.disciplines?.[entry?.id];
        if (!isRecord(entry) || !allowed) add(path,"Discipline is not registered for this Player Class.");
        else {
          if (seen.has(entry.id)) add(path+".id","Duplicate Discipline.");
          seen.add(entry.id);
          if (!uniqueStrings(entry.skillRefs) || entry.skillRefs.some(id => !allowed.includes(id))) add(path+".skillRefs","Skill references must match the registered Discipline.");
        }
      });
      if (cls && seen.size !== Object.keys(cls.disciplines).length) add("build.disciplines","Card must preserve every registered Discipline.");
    }
    const start = build.starting;
    if (!isRecord(start)) add("build.starting","Starting Player configuration is required.");
    else {
      if (!Number.isInteger(start.level) || start.level < 1) add("build.starting.level","Level must be a whole number of at least 1.");
      if (!isRecord(start.stats)) add("build.starting.stats","Player Stats are required.");
      else for (const key of ["wit","soul","humanity","might"]) if (!Number.isFinite(start.stats[key]) || start.stats[key] < 0) add("build.starting.stats."+key,"Stat must be a non-negative number.");
      if (!isRecord(start.resources)) add("build.starting.resources","Starting resources are required.");
      else for (const key of ["hp","mp"]) if (start.resources[key] !== null && (!Number.isFinite(start.resources[key]) || start.resources[key] < 0)) add("build.starting.resources."+key,"Resource must be non-negative or null.");
      if (!Array.isArray(start.equipment)) add("build.starting.equipment","Equipment must be an array of item references.");
      else start.equipment.forEach((item,i) => {
        if (!isRecord(item) || typeof item.id !== "string" || !item.id.trim() || !Number.isInteger(item.quantity) || item.quantity < 1)
          add("build.starting.equipment["+i+"]","Equipment entries require a canonical item ID and a whole-number quantity of at least 1.");
      });
    }
    const companion = build.plusOnes;
    if (!isRecord(companion)) add("build.plusOnes","Player +1s configuration is required.");
    else if (companion.companionId !== null) {
      const profile = COMPANION_CATALOGUE[companion.companionId];
      if (!profile || profile.ownerClass !== build.classId) add("build.plusOnes.companionId","Companion is not registered to this class.");
    }
  }
  if (!isRecord(card.presentation)) add("presentation","Presentation data is required.");
  else {
    if (card.presentation.portrait !== null && typeof card.presentation.portrait !== "string") add("presentation.portrait","Portrait must be a data URL or null.");
    if (typeof card.presentation.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(card.presentation.accent)) add("presentation.accent","Accent must be a six-digit hex color.");
  }
  if (card.compiler?.runtimeReady !== false) add("compiler.runtimeReady","Authoring cards must remain non-runtime-ready.");
  return errors;
}

export function createCard(data) {
  return {
    schema: SCHEMA_ID,
    schemaVersion: SCHEMA_VERSION,
    id: data.id,
    player: data.player,
    build: data.build,
    presentation: { portrait:null, portraitPosition:"center", accent:"#b99b69", notes:"Portrait placeholder; Character Select will read this field." },
    provenance: { source:"Performance/garbage-collection Character Select", migratedAt:"2026-12-30", sourceAuthorities:SOURCE_AUTHORITIES },
    compiler: { format:"XCHAR-GZIP", compression:"gzip", runtimeReady:false }
  };
}
