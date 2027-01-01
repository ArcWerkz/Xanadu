import test from "node:test";
import assert from "node:assert/strict";
import { publish } from "./publish-character-authoring.mjs";

const pool = `const SKILL_DEFINITIONS = [
];

/* =========================================================
   REGISTRY
========================================================= */
`;
const ledger = `const DEFINITIONS = {
};

/* =========================================================
   IMMUTABILITY
========================================================= */
`;

const packageData = {
  schema: "xanadu.character-authoring",
  schemaVersion: "2.0.0",
  pendingSkills: [{
    id: "test_strike",
    name: "Test Strike",
    category: "yoma",
    domain: "combat",
    cost: { hp: 1 },
    target: "single_enemy",
    effect: { damage: 2, appliesCondition: "test_burn", summary: "Test effect." }
  }],
  pendingConditions: [{
    id: "test_burn",
    name: "Test Burn",
    type: "ailment",
    durationTurns: 2,
    damagePerTurn: 1,
    damageSource: "condition",
    appliesTo: "yoma",
    removal: "duration_end",
    effect: "Test ailment."
  }]
};

test("publishes skill identities and declarative rules into both authorities", () => {
  const result = publish(packageData, pool, ledger);
  assert.match(result.pool, /"id":"test_strike"/);
  assert.match(result.pool, /"id":"test_burn"/);
  assert.match(result.ledger, /test_strike:/);
  assert.match(result.ledger, /test_burn:/);
  assert.match(result.ledger, /"rulesStatus": "effect_undefined"/);
  assert.deepEqual(result.publishedSkillIds, ["test_strike"]);
  assert.deepEqual(result.publishedConditionIds, ["test_burn"]);
});

test("rejects IDs already present in the canonical pool", () => {
  assert.throws(
    () => publish(packageData, pool.replace("const SKILL_DEFINITIONS = [", 'const SKILL_DEFINITIONS = [{ id: "test_strike" },'), ledger),
    /ID already exists in SKILL_POOL/
  );
});

test("rejects invalid IDs before changing source", () => {
  const invalid = { ...packageData, pendingSkills: [{ ...packageData.pendingSkills[0], id: "Bad ID" }] };
  assert.throws(() => publish(invalid, pool, ledger), /Invalid or non-snake-case ID/);
});
