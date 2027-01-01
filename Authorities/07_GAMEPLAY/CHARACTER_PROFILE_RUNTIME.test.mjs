import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {
  createLegacyMovementPair,
  createRuntimeCharacterProfile,
  createRuntimeCharacterProfileFromPackage,
  validateIdentityCard,
  validateMovementCard
} from "./CHARACTER_PROFILE_RUNTIME.mjs";

function identityCard() {
  return {
    schema:"xanadu.character-card",
    schemaVersion:"0.2.0",
    id:"test_hero",
    lore:{name:"Test Hero",title:"",summary:"",biography:"",traits:[]},
    identityClassBuild:{
      classId:"dosa",skills:[],
      starting:{level:1,resources:{hp:null,mp:null},stats:{wit:1,soul:1,humanity:1,might:1},equipment:[]},
      companion:{enabled:false,source:"none"}
    },
    presentationArt:{portrait:null,portraitPosition:"center",accent:"#b99b69",notes:""},
    compiler:{format:"XCHAR-GZIP",compression:"gzip",runtimeReady:false}
  };
}

test("identity card validates as the required first input", () => {
  assert.deepEqual(validateIdentityCard(identityCard()), []);
});

test("dual-card runtime profile requires both identity and movement inputs", () => {
  const result = createRuntimeCharacterProfile({identityCard:identityCard()});
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.path === "$"));
});

test("legacy movement bridge produces a valid second card and runtime profile", () => {
  const pair = createLegacyMovementPair("test_hero");
  assert.deepEqual(validateMovementCard(pair.card, pair.source), []);
  const result = createRuntimeCharacterProfile({
    identityCard:identityCard(),
    movementCard:pair.card,
    movementSource:pair.source
  });
  assert.equal(result.valid, true);
  assert.equal(result.profile.identity.classId, "dosa");
  assert.equal(result.profile.movement.feel.stepDurationMs, 380);
  assert.equal(result.profile.movement.feel.quarterTurnDurationMs, 230);
  assert.equal(result.profile.sourceMode, "xanadu.legacy-tile-movement-bridge");
  assert.equal(Object.isFrozen(result.profile.movement.parameters.gait), true);
  assert.equal(Object.isFrozen(result.profile.movement.cache.tracks), true);
});

test("movement card rejects procedural modifier data", () => {
  const pair = createLegacyMovementPair("test_hero");
  pair.source.parameters.modifiers = {wounded:{weight:1}};
  const errors = validateMovementCard(pair.card, pair.source);
  assert.ok(errors.some(error => error.path.includes("modifiers")));
});

test("movement card rejects incompatible rig versions", () => {
  const pair = createLegacyMovementPair("test_hero");
  const card = structuredClone(pair.card);
  card.rig.jointMapVersion = "1.0.0";
  assert.ok(validateMovementCard(card, pair.source).some(error => error.path.startsWith("rig")));
});

test("movement profile references must resolve to declared assets", () => {
  const pair = createLegacyMovementPair("test_hero");
  const card = structuredClone(pair.card);
  card.profiles.default.walk.assetId = "missing";
  assert.ok(validateMovementCard(card, pair.source).some(error => error.path.startsWith("profiles.default.walk")));
});

test("profile package unpacks and validates both authoring cards", () => {
  const pair = createLegacyMovementPair("test_hero");
  const packageData = {
    schema:"xanadu.character-profile-package",
    schemaVersion:"1.0.0",
    identityCard:identityCard(),
    movementPackage:{
      schema:"xanadu.character-movement-package",
      schemaVersion:"1.0.0",
      card:pair.card,
      sources:[{assetId:pair.card.assets[0].id,source:pair.source}]
    },
    profileId:"default"
  };
  const result = createRuntimeCharacterProfileFromPackage(packageData);
  assert.equal(result.valid, true);
  assert.equal(result.profile.identity.cardId, "test_hero");
  assert.equal(result.profile.movement.cardId, pair.card.id);
});

test("profile package rejects a missing movement source asset", () => {
  const pair = createLegacyMovementPair("test_hero");
  const packageData = {
    schema:"xanadu.character-profile-package",
    schemaVersion:"1.0.0",
    identityCard:identityCard(),
    movementPackage:{schema:"xanadu.character-movement-package",schemaVersion:"1.0.0",card:pair.card,sources:[]}
  };
  const result = createRuntimeCharacterProfileFromPackage(packageData);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.path === "movementPackage.sources"));
});

test("all six existing Performance identity cards pair with the explicit legacy movement bridge", async () => {
  const manifest = JSON.parse(await readFile(new URL("./CHARACTERS/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.cards.length, 6);
  for (const entry of manifest.cards) {
    const identity = JSON.parse(await readFile(new URL("./CHARACTERS/" + entry.path.replace(/^\.\//, ""), import.meta.url), "utf8"));
    const pair = createLegacyMovementPair(identity.id);
    const result = createRuntimeCharacterProfile({
      identityCard:identity,
      movementCard:pair.card,
      movementSource:pair.source
    });
    assert.equal(result.valid, true, identity.id + " should validate with the migration bridge");
    assert.equal(result.profile.identity.classId, identity.build.classId);
  }
});
