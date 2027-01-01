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
