import test from "node:test";
import assert from "node:assert/strict";
import {
  AUTHORING_VOCABULARY_ID,
  CLASS_CATALOGUE,
  CONDITION_CATALOGUE,
  INSTRUCTION_HANDLER_CATALOGUE,
  LEDGER_ONLY_RULES,
  OBSERVED_VOCABULARY,
  SKILL_CATALOGUE,
  getClassAuthoringRecord,
  getSkillsForClass,
  validateAuthoringVocabulary
} from "./AUTHORING_VOCABULARY.mjs";

test("shared vocabulary is built from the canonical gameplay authorities", () => {
  assert.equal(AUTHORING_VOCABULARY_ID, "xanadu.character-combat-vocabulary");
  assert.deepEqual(validateAuthoringVocabulary(), []);
  assert.equal(CLASS_CATALOGUE.length, 6);
  assert.ok(SKILL_CATALOGUE.length > 50);
  assert.ok(CONDITION_CATALOGUE.length > 0);
  assert.ok(CONDITION_CATALOGUE.some(condition => condition.id === "silenced"));
  assert.ok(LEDGER_ONLY_RULES.every(rule => rule.canonicalSkillPresent === false));
});

test("all six registered Player classes resolve their own skills and disciplines", () => {
  for (const id of ["dosa", "mercenary", "hunter", "brawler", "gambler", "soul_etcher"]) {
    const cls = getClassAuthoringRecord(id);
    assert.ok(cls, "missing class " + id);
    assert.ok(Array.isArray(cls.disciplines));
    assert.ok(getSkillsForClass(id).length > 0 || id === "brawler");
  }
});

test("vocabulary separates observed mechanics from proposed compiler handlers", () => {
  assert.ok(OBSERVED_VOCABULARY.targetTypes.includes("single_enemy"));
  assert.ok(OBSERVED_VOCABULARY.durationUnits.length > 0);
  assert.ok(OBSERVED_VOCABULARY.observedEffectTypes.length > 0);
  assert.ok(INSTRUCTION_HANDLER_CATALOGUE.every(handler => handler.runtimeStatus === "requires_handler_audit"));
});

test("condition records remain distinct from ordinary skill records", () => {
  assert.ok(CONDITION_CATALOGUE.every(condition => condition.classification === "condition"));
  assert.ok(CONDITION_CATALOGUE.every(condition => condition.id));
});
