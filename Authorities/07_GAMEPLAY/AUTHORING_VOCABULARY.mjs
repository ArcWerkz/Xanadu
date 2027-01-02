/**
 * XANADU — Shared Character / Class / Skill Authoring Vocabulary
 *
 * This is an index over the live gameplay authorities, not a second source
 * of truth. Canonical identity comes from SKILL_POOL; declarative mechanics
 * come from SKILL_LEDGER; class ownership comes from PLAYER_CLASS_HIERARCHY.
 *
 * The index deliberately distinguishes:
 * - registered identity,
 * - authored rule completeness,
 * - authoring vocabulary,
 * - runtime execution support.
 *
 * It does not compile or execute gameplay.
 */
import { getAllSkills } from "./COMBAT/SKILL_POOL.js";
import {
  PLAYER_CLASS_HIERARCHY,
  getAllSkillRules,
  getSkillRules
} from "./COMBAT/SKILL_LEDGER.js";

export const AUTHORING_VOCABULARY_ID = "xanadu.character-combat-vocabulary";
export const AUTHORING_VOCABULARY_VERSION = "1.0.0";

export const SOURCE_AUTHORITIES = Object.freeze({
  skillPool: "Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js",
  skillLedger: "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js",
  playerClassHierarchy: "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js#PLAYER_CLASS_HIERARCHY",
  runtimeExecutor: "Authorities/07_GAMEPLAY/COMBAT/SKILL_EXECUTION_AUTHORITY.js"
});

const deepFreeze = value => {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  Object.values(value).forEach(deepFreeze);
  return value;
};

function walk(value, visit, path = "$") {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((entry, index) => walk(entry, visit, path + "[" + index + "]"));
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    const nextPath = path + "." + key;
    visit(key, entry, nextPath);
    walk(entry, visit, nextPath);
  }
}

const uniqueSorted = values => [...new Set(values.filter(value => typeof value === "string" && value.trim()))].sort();

const poolSkills = getAllSkills();
const ledgerRules = getAllSkillRules();
const poolById = new Map(poolSkills.map(skill => [skill.id, skill]));
const rulesById = new Map(ledgerRules.map(rule => [rule.id, rule]));

function buildClassRecords() {
  return Object.entries(PLAYER_CLASS_HIERARCHY).map(([id, definition]) => {
    const disciplines = Object.entries(definition.disciplines || {}).map(([disciplineId, discipline]) => ({
      id: disciplineId,
      name: discipline.name || disciplineId,
      skillIds: [...(discipline.abilities || [])]
    }));
    return {
      id,
      name: definition.name || id,
      classAbilityIds: [...(definition.abilities || [])],
      combatActionIds: [...(definition.combatActions || [])],
      passiveEffectIds: [...(definition.passiveEffects || [])],
      disciplines
    };
  });
}

function buildSkillRecords() {
  const classMembership = new Map();
  const addMembership = (skillId, membership) => {
    if (!classMembership.has(skillId)) classMembership.set(skillId, []);
    classMembership.get(skillId).push(membership);
  };
  for (const cls of buildClassRecords()) {
    cls.classAbilityIds.forEach(skillId => addMembership(skillId, { type: "class_ability", classId: cls.id }));
    cls.combatActionIds.forEach(skillId => addMembership(skillId, { type: "combat_action", classId: cls.id }));
    cls.passiveEffectIds.forEach(skillId => addMembership(skillId, { type: "passive_effect", classId: cls.id }));
    for (const discipline of cls.disciplines) {
      discipline.skillIds.forEach(skillId => addMembership(skillId, {
        type: "discipline_skill", classId: cls.id, disciplineId: discipline.id
      }));
    }
  }
  return poolSkills.map(pool => {
    const rules = rulesById.get(pool.id) || null;
    return {
      id: pool.id,
      name: pool.name,
      poolCategory: pool.category,
      classification: rules?.classification || null,
      owner: rules?.owner || null,
      owners: rules?.owners || null,
      discipline: rules?.discipline || null,
      rulesStatus: rules?.rulesStatus || (rules ? "defined" : "rules_missing"),
      ruleRecordPresent: Boolean(rules),
      target: rules?.target || null,
      costs: rules?.cost || null,
      effectType: rules?.effect?.type || null,
      memberships: classMembership.get(pool.id) || [],
      isCondition: rules?.classification === "condition" || pool.category === "condition",
      isDisciplineRecord: rules?.classification === "discipline"
    };
  });
}

function buildObservedVocabulary() {
  const targets = [];
  const resources = [];
  const durationUnits = [];
  const effectTypes = [];
  const triggerValues = [];
  const conditionIds = [];
  const triggerDeclarations = [];
  for (const rule of ledgerRules) {
    if (typeof rule.target === "string") targets.push(rule.target);
    if (rule.classification === "condition") conditionIds.push(rule.id);
    if (rule.effect?.type) effectTypes.push(rule.effect.type);
    walk(rule, (key, value, path) => {
      if (key === "durationUnit" && typeof value === "string") durationUnits.push(value);
      if (key === "cost" && value && typeof value === "object" && !Array.isArray(value)) {
        resources.push(...Object.keys(value));
      }
      if (/trigger/i.test(key)) {
        if (typeof value === "string") {
          triggerValues.push(value);
          triggerDeclarations.push({ skillId: rule.id, path, value, valueType: "string" });
        } else if (value && typeof value === "object" && !Array.isArray(value)) {
          triggerDeclarations.push({ skillId: rule.id, path, valueType: "object" });
        }
      }
      if (key === "event" && typeof value === "string") {
        triggerValues.push(value);
        triggerDeclarations.push({ skillId: rule.id, path, value, valueType: "event" });
      }
    });
  }
  return {
    targetTypes: uniqueSorted(targets),
    resourceTypes: uniqueSorted(resources),
    durationUnits: uniqueSorted(durationUnits),
    observedEffectTypes: uniqueSorted(effectTypes),
    observedTriggerValues: uniqueSorted(triggerValues),
    conditionIds: uniqueSorted(conditionIds),
    triggerDeclarations
  };
}

/**
 * These are the initial instruction families documented by Skill_Rework_plans.
 * They are selectable design vocabulary, not a claim of runtime implementation.
 */
export const INSTRUCTION_HANDLER_CATALOGUE = deepFreeze([
  { id: "damage", label: "Damage", domain: "offense", runtimeStatus: "requires_handler_audit" },
  { id: "damage_over_time", label: "Damage over time", domain: "condition", runtimeStatus: "requires_handler_audit" },
  { id: "apply_condition", label: "Apply condition", domain: "condition", runtimeStatus: "requires_handler_audit" },
  { id: "remove_condition", label: "Remove condition", domain: "condition", runtimeStatus: "requires_handler_audit" },
  { id: "restore_resource", label: "Restore resource", domain: "resource", runtimeStatus: "requires_handler_audit" },
  { id: "spend_resource", label: "Spend resource", domain: "resource", runtimeStatus: "requires_handler_audit" },
  { id: "modify_incoming_damage", label: "Modify incoming damage", domain: "defense", runtimeStatus: "requires_handler_audit" },
  { id: "modify_outgoing_damage", label: "Modify outgoing damage", domain: "offense", runtimeStatus: "requires_handler_audit" },
  { id: "summon_actor", label: "Summon actor", domain: "actor", runtimeStatus: "requires_handler_audit" },
  { id: "trigger_skill", label: "Trigger skill", domain: "trigger", runtimeStatus: "requires_handler_audit" },
  { id: "random_chance", label: "Random chance", domain: "logic", runtimeStatus: "requires_handler_audit" },
  { id: "set_actor_state", label: "Set actor state", domain: "actor", runtimeStatus: "requires_handler_audit" },
  { id: "queue_action", label: "Queue action", domain: "turn", runtimeStatus: "requires_handler_audit" }
]);

function buildLedgerOnlyRules() {
  return ledgerRules.filter(rule => !poolById.has(rule.id)).map(rule => ({
    id: rule.id,
    name: rule.name || rule.id,
    classification: rule.classification || null,
    owner: rule.owner || null,
    target: rule.target || null,
    effectType: rule.effect?.type || null,
    rulesStatus: rule.rulesStatus || "defined",
    ruleRecordPresent: true,
    canonicalSkillPresent: false,
    isCondition: rule.classification === "condition"
  }));
}

export const CLASS_CATALOGUE = deepFreeze(buildClassRecords());
export const SKILL_CATALOGUE = deepFreeze(buildSkillRecords());
export const LEDGER_ONLY_RULES = deepFreeze(buildLedgerOnlyRules());
export const OBSERVED_VOCABULARY = deepFreeze(buildObservedVocabulary());

export const CONDITION_CATALOGUE = deepFreeze(
  [
    ...SKILL_CATALOGUE.filter(skill => skill.isCondition).map(skill => ({
      id: skill.id, name: skill.name, classification: skill.classification,
      rulesStatus: skill.rulesStatus, target: skill.target, effectType: skill.effectType,
      ruleRecordPresent: skill.ruleRecordPresent, canonicalSkillPresent: true
    })),
    ...LEDGER_ONLY_RULES.filter(rule => rule.isCondition)
  ].sort((a, b) => a.id.localeCompare(b.id))
);

export function getSkillAuthoringRecord(skillId) {
  return SKILL_CATALOGUE.find(skill => skill.id === skillId) || null;
}

export function getClassAuthoringRecord(classId) {
  return CLASS_CATALOGUE.find(cls => cls.id === classId) || null;
}

export function getSkillsForClass(classId) {
  return SKILL_CATALOGUE.filter(skill => skill.memberships.some(item => item.classId === classId));
}

export function getSkillsByPoolCategory(category) {
  return SKILL_CATALOGUE.filter(skill => skill.poolCategory === category);
}

export function getAuthoringVocabulary() {
  return {
    id: AUTHORING_VOCABULARY_ID,
    version: AUTHORING_VOCABULARY_VERSION,
    sources: SOURCE_AUTHORITIES,
    classes: CLASS_CATALOGUE,
    skills: SKILL_CATALOGUE,
    ledgerOnlyRules: LEDGER_ONLY_RULES,
    conditions: CONDITION_CATALOGUE,
    observed: OBSERVED_VOCABULARY,
    instructionHandlers: INSTRUCTION_HANDLER_CATALOGUE
  };
}

export function validateAuthoringVocabulary() {
  const errors = [];
  const skillIds = new Set(SKILL_CATALOGUE.map(skill => skill.id));
  const classIds = new Set(CLASS_CATALOGUE.map(cls => cls.id));
  if (skillIds.size !== SKILL_CATALOGUE.length) errors.push("Duplicate canonical Skill Pool IDs.");
  if (classIds.size !== CLASS_CATALOGUE.length) errors.push("Duplicate Player class IDs.");
  for (const cls of CLASS_CATALOGUE) {
    for (const skillId of [
      ...cls.classAbilityIds, ...cls.combatActionIds, ...cls.passiveEffectIds,
      ...cls.disciplines.flatMap(discipline => discipline.skillIds)
    ]) {
      if (!skillIds.has(skillId)) errors.push("Class " + cls.id + " references missing Skill Pool ID " + skillId + ".");
    }
  }
  for (const skill of SKILL_CATALOGUE) {
    const rules = getSkillRules(skill.id);
    if (skill.ruleRecordPresent !== Boolean(rules)) errors.push("Skill / Ledger join mismatch for " + skill.id + ".");
  }
  return errors;
}
