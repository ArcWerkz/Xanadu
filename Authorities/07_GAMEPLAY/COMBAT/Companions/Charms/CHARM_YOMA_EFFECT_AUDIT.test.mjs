import test from "node:test";
import assert from "node:assert/strict";
import { CHARM_YOMA_PROFILES } from "./CHARM_YOMA_PROFILE.js";
import { getUnresolvedCharmProfileEntries } from "./CHARM_YOMA_EFFECT_AUDIT.js";

test("all canonical Charm Yōma profile declarations have runtime handlers", () => {
    assert.deepEqual(getUnresolvedCharmProfileEntries(CHARM_YOMA_PROFILES), []);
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
