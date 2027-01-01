#!/usr/bin/env node
/**
 * Publish a Xanadu Character Authoring Studio package into the canonical
 * skill identity and declarative rule authorities.
 *
 * Usage:
 *   node Authorities/07_GAMEPLAY/publish-character-authoring.mjs package.json
 *
 * This tool deliberately does NOT claim to implement custom effects.
 * Newly published rules receive rulesStatus="effect_undefined" and remain
 * non-executable until a matching handler is added to
 * COMBAT/SKILL_EXECUTION_AUTHORITY.js.
 */
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const SKILL_POOL_PATH = path.join(ROOT, "Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js");
const SKILL_LEDGER_PATH = path.join(ROOT, "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js");

const CATEGORIES = new Set(["yoma", "companion", "autonomous", "class", "discipline", "spell"]);
const CLASSIFICATION = {
  yoma: "yoma",
  companion: "companion_ability",
  autonomous: "autonomous",
  class: "player_ability",
  discipline: "discipline_ability",
  spell: "spell"
};
const TARGETS = new Set(["self", "single_enemy", "all_enemies", "single_friendly", "party", "field_target"]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validId(id) {
  return typeof id === "string" && /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(id);
}

function readPackage(file) {
  const value = JSON.parse(fs.readFileSync(file, "utf8"));
  assert(value?.schema === "xanadu.character-authoring" && value.schemaVersion === "2.0.0",
    "Unsupported character-authoring package.");
  assert(Array.isArray(value.pendingSkills) && Array.isArray(value.pendingConditions),
    "Package must contain pendingSkills and pendingConditions arrays.");
  return value;
}

function poolIds(source) {
  const ids = new Set();
  for (const match of source.matchAll(/\bid:\s*["']([a-z][a-z0-9_]*)["']/g)) ids.add(match[1]);
  return ids;
}

function ledgerIds(source) {
  const start = source.indexOf("const DEFINITIONS = {");
  const end = source.indexOf("\n};\n\n/* =========================================================\n   IMMUTABILITY", start);
  assert(start >= 0 && end > start, "Could not locate the canonical SKILL_LEDGER definitions block.");
  const block = source.slice(start, end);
  return new Set([...block.matchAll(/^\s{2}([a-z][a-z0-9_]*):\s*\{/gm)].map(m => m[1]));
}

function skillPoolEntry(skill) {
  return {
    id: skill.id,
    name: skill.name,
    category: skill.category
  };
}

function skillRuleEntry(skill) {
  return {
    id: skill.id,
    name: skill.name,
    classification: CLASSIFICATION[skill.category],
    target: skill.target,
    cost: skill.cost ?? {},
    effect: {
      type: "authored_effect",
      domain: skill.domain,
      damage: Number(skill.effect?.damage ?? 0),
      appliesCondition: skill.effect?.appliesCondition ?? null,
      summary: String(skill.effect?.summary ?? ""),
      enabled: skill.effect?.enabled !== false
    },
    conditions: (skill.conditions ?? []).map((entry, index) => ({
      id: String(entry.id ?? ""),
      name: String(entry.name ?? ""),
      type: entry.type ?? "ailment",
      appliesTo: entry.appliesTo ?? "player",
      removal: entry.removal ?? "duration_end",
      durationTurns: Number(entry.durationTurns ?? 0),
      damagePerTurn: Number(entry.damagePerTurn ?? 0),
      damageSource: entry.damageSource ?? "none",
      effect: String(entry.effect ?? ""),
      join: entry.join === "or" ? "or" : "and",
      enabled: entry.enabled !== false,
      priority: Number(entry.priority ?? index + 1)
    })),
    additionalEffects: (skill.additionalEffects ?? []).map((entry, index) => ({
      damage: Number(entry.damage ?? 0),
      appliesCondition: entry.appliesCondition ?? null,
      summary: String(entry.summary ?? ""),
      enabled: entry.enabled !== false,
      priority: Number(entry.priority ?? index + 2)
    })),
    rulesStatus: "effect_undefined"
  };
}

function conditionPoolEntry(condition) {
  return { id: condition.id, name: condition.name, category: "condition" };
}

function conditionRuleEntry(condition) {
  const target = condition.appliesTo === "yoma" ? "yoma"
    : condition.appliesTo === "companion" ? "companion"
    : condition.appliesTo === "all" ? "all"
    : "player";
  return {
    id: condition.id,
    name: condition.name,
    classification: "condition",
    target,
    description: String(condition.effect ?? ""),
    effect: {
      type: "authored_condition",
      conditionType: condition.type,
      durationTurns: Number(condition.durationTurns ?? 0),
      damagePerTurn: Number(condition.damagePerTurn ?? 0),
      damageSource: condition.damageSource ?? "none",
      removal: condition.removal ?? "duration_end",
      appliesTo: condition.appliesTo ?? "player",
      summary: String(condition.effect ?? ""),
      enabled: condition.effectEnabled !== false
    },
    conditions: (condition.conditions ?? []).map((entry, index) => ({
      id: String(entry.id ?? ""),
      name: String(entry.name ?? ""),
      type: entry.type ?? "ailment",
      appliesTo: entry.appliesTo ?? "player",
      removal: entry.removal ?? "duration_end",
      durationTurns: Number(entry.durationTurns ?? 0),
      damagePerTurn: Number(entry.damagePerTurn ?? 0),
      damageSource: entry.damageSource ?? "none",
      effect: String(entry.effect ?? ""),
      join: entry.join === "or" ? "or" : "and",
      enabled: entry.enabled !== false,
      priority: Number(entry.priority ?? index + 1)
    })),
    additionalEffects: (condition.additionalEffects ?? []).map((entry, index) => ({
      durationTurns: Number(entry.durationTurns ?? 0),
      damagePerTurn: Number(entry.damagePerTurn ?? 0),
      damageSource: entry.damageSource ?? "none",
      summary: String(entry.summary ?? ""),
      enabled: entry.enabled !== false,
      priority: Number(entry.priority ?? index + 2)
    })),
    rulesStatus: "effect_undefined"
  };
}

function appendPoolEntries(source, entries) {
  if (!entries.length) return source;
  const marker = "\n];\n\n/* =========================================================\n   REGISTRY";
  const at = source.indexOf(marker);
  assert(at >= 0, "Could not locate the end of SKILL_DEFINITIONS.");
  const lines = entries.map(entry => "    " + JSON.stringify(entry) + ",").join("\n");
  return source.slice(0, at) + "\n" + lines + source.slice(at);
}

function appendLedgerEntries(source, entries) {
  if (!entries.length) return source;
  const marker = "\n};\n\n/* =========================================================\n   IMMUTABILITY";
  const at = source.indexOf(marker, source.indexOf("const DEFINITIONS = {"));
  assert(at >= 0, "Could not locate the end of SKILL_LEDGER DEFINITIONS.");
  const lines = entries.map(entry => {
    const [id, rule] = entry;
    return "  " + id + ": " + JSON.stringify(rule, null, 2).replaceAll("\n", "\n  ") + ",";
  }).join("\n");
  return source.slice(0, at) + "\n" + lines + source.slice(at);
}

export function publish(pkg, poolSource, ledgerSource) {
  // A condition chain slot is a complete condition definition, not an expression.
  // Publish each slot as its own canonical condition so it can be initialized
  // or activated independently and referenced by other rules.
  const chainedConditions = [
    ...pkg.pendingSkills.flatMap(skill => skill.conditions ?? []),
    ...pkg.pendingConditions.flatMap(condition => condition.conditions ?? [])
  ];
  const additions = [...pkg.pendingSkills, ...pkg.pendingConditions, ...chainedConditions];
  const seen = new Set();
  for (const item of additions) {
    assert(item && validId(item.id), "Invalid or non-snake-case ID: " + String(item?.id));
    assert(typeof item.name === "string" && item.name.trim(), "Every pending definition needs a name: " + item.id);
    assert(!seen.has(item.id), "Duplicate ID inside package: " + item.id);
    seen.add(item.id);
  }

  const poolKnown = poolIds(poolSource);
  const ledgerKnown = ledgerIds(ledgerSource);
  for (const item of additions) {
    assert(!poolKnown.has(item.id), "ID already exists in SKILL_POOL: " + item.id);
    assert(!ledgerKnown.has(item.id), "ID already exists in SKILL_LEDGER: " + item.id);
  }

  for (const skill of pkg.pendingSkills) {
    assert(CATEGORIES.has(skill.category), "Unsupported skill category for " + skill.id + ": " + skill.category);
    assert(TARGETS.has(skill.target), "Unsupported target for " + skill.id + ": " + skill.target);
    assert(["combat", "field", "both"].includes(skill.domain), "Unsupported domain for " + skill.id);
    assert(skill.effect && typeof skill.effect === "object", "Missing effect data for " + skill.id);
    assert(skill.effect.appliesCondition == null || validId(skill.effect.appliesCondition),
      "Invalid applied condition ID for " + skill.id);
    assert(Array.isArray(skill.conditions ?? []), "Conditions must be an array for " + skill.id);
    for (const [index, entry] of (skill.conditions ?? []).entries()) {
      assert(entry && validId(entry.id) && typeof entry.name === "string" && entry.name.trim(),
        "Condition slot " + (index + 1) + " needs a valid condition ID and name for " + skill.id);
      assert(["ailment", "buff", "debuff", "control"].includes(entry.type),
        "Unsupported condition type in slot " + (index + 1) + " for " + skill.id);
      assert(["player", "yoma", "companion", "all"].includes(entry.appliesTo),
        "Unsupported condition target in slot " + (index + 1) + " for " + skill.id);
    }
    assert(Array.isArray(skill.additionalEffects ?? []), "Additional effects must be an array for " + skill.id);
    for (const [index, entry] of (skill.additionalEffects ?? []).entries()) {
      assert(entry && (entry.appliesCondition == null || validId(entry.appliesCondition)),
        "Invalid applied condition ID in effect slot " + (index + 2) + " for " + skill.id);
    }
  }
  for (const condition of pkg.pendingConditions) {
    assert(Array.isArray(condition.conditions ?? []), "Condition criteria must be an array for " + condition.id);
    for (const [index, entry] of (condition.conditions ?? []).entries()) {
      assert(entry && validId(entry.id) && typeof entry.name === "string" && entry.name.trim(),
        "Condition chain slot " + (index + 1) + " needs a valid condition ID and name for " + condition.id);
      assert(["ailment", "buff", "debuff", "control"].includes(entry.type),
        "Unsupported condition type in chain slot " + (index + 1) + " for " + condition.id);
      assert(["player", "yoma", "companion", "all"].includes(entry.appliesTo),
        "Unsupported condition target in chain slot " + (index + 1) + " for " + condition.id);
    }
    assert(Array.isArray(condition.additionalEffects ?? []), "Additional effects must be an array for " + condition.id);
  }

  const poolEntries = [
    ...pkg.pendingSkills.map(skillPoolEntry),
    ...pkg.pendingConditions.map(conditionPoolEntry),
    ...chainedConditions.map(conditionPoolEntry)
  ];
  const ledgerEntries = [
    ...pkg.pendingSkills.map(skill => [skill.id, skillRuleEntry(skill)]),
    ...pkg.pendingConditions.map(condition => [condition.id, conditionRuleEntry(condition)]),
    ...chainedConditions.map(condition => [condition.id, conditionRuleEntry(condition)])
  ];

  return {
    pool: appendPoolEntries(poolSource, poolEntries),
    ledger: appendLedgerEntries(ledgerSource, ledgerEntries),
    publishedSkillIds: pkg.pendingSkills.map(x => x.id),
    publishedConditionIds: pkg.pendingConditions.map(x => x.id)
  };
}

function main() {
  const input = process.argv[2];
  assert(input, "Usage: node Authorities/07_GAMEPLAY/publish-character-authoring.mjs package.json");
  const pkg = readPackage(path.resolve(ROOT, input));
  const poolSource = fs.readFileSync(SKILL_POOL_PATH, "utf8");
  const ledgerSource = fs.readFileSync(SKILL_LEDGER_PATH, "utf8");
  const result = publish(pkg, poolSource, ledgerSource);

  // Validate the generated JavaScript before touching either authority file.
  const tempPool = SKILL_POOL_PATH + ".publish-check.mjs";
  const tempLedger = SKILL_LEDGER_PATH + ".publish-check.mjs";
  try {
    fs.writeFileSync(tempPool, result.pool);
    fs.writeFileSync(tempLedger, result.ledger);
    for (const file of [tempPool, tempLedger]) {
      // Node's parser check does not execute imported game modules.
      const check = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
      assert(check.status === 0, "Generated source failed syntax validation: " + check.stderr);
    }
  } finally {
    for (const file of [tempPool, tempLedger]) if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  // Both outputs have been fully generated and validated before either write.
  fs.writeFileSync(SKILL_POOL_PATH, result.pool);
  fs.writeFileSync(SKILL_LEDGER_PATH, result.ledger);
  console.log(JSON.stringify({
    status: "canonical_definitions_published",
    skills: result.publishedSkillIds,
    conditions: [...result.publishedConditionIds, ...chainedConditions.map(x => x.id)],
    execution: "not_enabled_without_runtime_handlers"
  }, null, 2));
}


if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error("[XANADU AUTHORING PUBLISH]", error.message);
    process.exitCode = 1;
  }
}
