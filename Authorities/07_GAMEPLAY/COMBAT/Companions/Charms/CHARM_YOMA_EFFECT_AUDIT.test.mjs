import test from "node:test";
import assert from "node:assert/strict";
import { CHARM_YOMA_PROFILES } from "./CHARM_YOMA_PROFILE.js";
import { getUnresolvedCharmProfileEntries } from "./CHARM_YOMA_EFFECT_AUDIT.js";

test("only the explicitly unresolved Spectre cloak remains unimplemented", () => {
    assert.deepEqual(getUnresolvedCharmProfileEntries(CHARM_YOMA_PROFILES), [
        {
            profileId: "spectre",
            profileName: "Spectre",
            kind: "effect",
            id: "stationary_stalker_cloak",
            trigger: "stationary_outside_combat"
        }
    ]);
});

test("catalogue discrepancies are represented by canonical profile data", () => {
    assert.deepEqual(CHARM_YOMA_PROFILES.raven.skills, ["needle_rain", "snipe"]);
    assert.deepEqual(CHARM_YOMA_PROFILES.raven.effects, []);
    assert.equal(CHARM_YOMA_PROFILES.prodigy_child.effects[0].target, "player");
    assert.deepEqual(CHARM_YOMA_PROFILES.inugami.skills, ["gnash", "devour"]);

    const potEffects = CHARM_YOMA_PROFILES.cursed_pot.effects;
    assert.equal(potEffects.find(effect => effect.id === "gold_cost").amount, 1000);
    assert.equal(potEffects.find(effect => effect.id === "combat_departure").count, 2);

    assert.equal(
        CHARM_YOMA_PROFILES.spectre.effects.find(effect => effect.id === "stationary_stalker_cloak").status,
        "unresolved"
    );
    assert.ok(CHARM_YOMA_PROFILES.spectre.effects.some(effect => effect.id === "combat_damage_reduction"));

    assert.deepEqual(
        CHARM_YOMA_PROFILES.cursed_mirror.effects.map(effect => effect.id),
        ["double_kill_gold", "half_experience", "enemy_attention", "shatter_on_death"]
    );
});

test("unsupported effects and skills are returned for event-log reporting", () => {
    const profiles = {
        test_yoma: {
            id: "test_yoma",
            name: "Test Yōma",
            effects: [{ id: "stationary_stalker_cloak", trigger: "stationary" }],
            skills: ["unimplemented_skill"]
        }
    };
    assert.deepEqual(getUnresolvedCharmProfileEntries(profiles), [
        {
            profileId: "test_yoma",
            profileName: "Test Yōma",
            kind: "effect",
            id: "stationary_stalker_cloak",
            trigger: "stationary"
        },
        {
            profileId: "test_yoma",
            profileName: "Test Yōma",
            kind: "skill",
            id: "unimplemented_skill",
            trigger: "companion_action"
        }
    ]);
});

test("missing effect identifiers are not silently accepted", () => {
    const unresolved = getUnresolvedCharmProfileEntries({
        test_yoma: { id: "test_yoma", effects: [{}], skills: [] }
    });
    assert.equal(unresolved.length, 1);
    assert.equal(unresolved[0].id, "missing_effect_id");
});
