/**
 * XANADU dual-card runtime boundary.
 *
 * Performance consumes immutable Character Identity + Movement Card inputs.
 * The legacy bridge is an explicit migration/test adapter; it does not write
 * cards back to Data/Hero and never serializes gameplay procedural modifiers.
 */
export const CHARACTER_PROFILE_SCHEMA = "xanadu.runtime.character-profile";
export const CHARACTER_PROFILE_VERSION = 1;
export const IDENTITY_SCHEMA = "xanadu.character-card";
export const MOVEMENT_SCHEMA = "xanadu.character-movement";
export const MOVEMENT_SOURCE_SCHEMA = "xanadu.movedata.character";
export const MOVEMENT_CACHE_SCHEMA = "xanadu.runtime.movement-cache";
export const HUMANOID_SKELETON_ID = "xanadu.humanoid";
export const HUMANOID_JOINT_MAP_VERSION = "2.0.0";

const CLASSES = new Set(["dosa", "mercenary", "hunter", "brawler", "gambler", "soul_etcher"]);
const FORBIDDEN = new Set([
  "modifier", "modifiers", "modifierdefinitions", "modifieractivation",
  "modifierstate", "modifierweights", "previewstacks", "activemodifiers",
  "proceduralmodifieroutput"
]);
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = value => typeof value === "string" && value.trim().length > 0;
const finiteTree = value => {
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(finiteTree);
  if (isRecord(value)) return Object.values(value).every(finiteTree);
  return true;
};

function scanForbidden(value, path, errors) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => scanForbidden(entry, path + "[" + index + "]", errors));
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN.has(key.toLowerCase())) {
      errors.push({path: path + "." + key, message: "Gameplay procedural modifier data is not permitted in authored movement."});
    }
    scanForbidden(child, path + "." + key, errors);
  }
}

export function validateIdentityCard(card) {
  const errors = [];
  const add = (path, message) => errors.push({path, message});
  if (!isRecord(card)) return [{path:"$", message:"Character Identity Card must be an object."}];
  if (card.schema !== IDENTITY_SCHEMA) add("schema", "Unsupported Character Identity Card schema.");
  if (!isText(card.id)) add("id", "Character Identity Card ID is required.");

  if (card.schemaVersion === "0.2.0") {
    const lore = card.lore;
    const build = card.identityClassBuild;
    if (!isRecord(lore) || !isText(lore.name)) add("lore.name", "Character name is required.");
    if (!isRecord(build) || !CLASSES.has(build.classId)) add("identityClassBuild.classId", "A registered Player class is required.");
    if (!isRecord(build?.starting)) add("identityClassBuild.starting", "Starting Player configuration is required.");
    if (!isRecord(card.presentationArt)) add("presentationArt", "Presentation data is required.");
  } else if (card.schemaVersion === "0.4.0") {
    const player = card.player;
    const build = card.build;
    if (!isRecord(player) || !isText(player.name)) add("player.name", "Character name is required.");
    if (!isRecord(build) || !CLASSES.has(build.classId)) add("build.classId", "A registered Player class is required.");
    if (!isRecord(build?.starting)) add("build.starting", "Starting Player configuration is required.");
    if (!isRecord(card.presentation)) add("presentation", "Presentation data is required.");
  } else {
    add("schemaVersion", "Unsupported identity version. Supported versions are 0.2.0 and 0.4.0.");
  }

  if (!isRecord(card.compiler) || card.compiler.runtimeReady !== false) {
    add("compiler.runtimeReady", "Identity source must remain authoring data; runtimeReady must be false.");
  }
  return errors;
}

export function validateMovementSource(source) {
  const errors = [];
  const add = (path, message) => errors.push({path, message});
  if (!isRecord(source)) return [{path:"$", message:"Movement source payload is required."}];
  scanForbidden(source, "$", errors);
  if (source.schema !== MOVEMENT_SOURCE_SCHEMA) add("schema", "Unsupported authored movement source schema.");
  if (source.version !== 4) add("version", "Only clean movement source version 4 is supported.");
  if (!isRecord(source.parameters) || !finiteTree(source.parameters)) {
    add("parameters", "Finite authored movement parameters are required.");
  }
  if (!isRecord(source.cycles) || !isText(source.cycles.walk) || !isText(source.cycles.jog)) {
    add("cycles", "Walk and jog cycle selections are required.");
  }
  if (!Number.isInteger(source.cycleLengthSteps) || source.cycleLengthSteps < 1 || source.cycleLengthSteps > 16) {
    add("cycleLengthSteps", "Cycle length must be a whole number from 1 to 16 steps.");
  }
  const cache = source.runtimeCache;
  if (!isRecord(cache) || cache.schema !== MOVEMENT_CACHE_SCHEMA || cache.version !== 4 || !Array.isArray(cache.tracks)) {
    add("runtimeCache", "A version 4 compiled base movement cache is required.");
  } else {
    cache.tracks.forEach((track, index) => {
      if (!isRecord(track) || !isText(track.track) || !isText(track.section) ||
          !isText(track.parameter) || !Number.isFinite(track.baseValue) || !isRecord(track.impulses)) {
        add("runtimeCache.tracks[" + index + "]", "Movement cache track is malformed.");
      }
    });
  }
  return errors;
}

export function validateMovementCard(card, source) {
  const errors = [];
  const add = (path, message) => errors.push({path, message});
  if (!isRecord(card)) return [{path:"$", message:"Movement Card is required."}];
  scanForbidden(card, "$", errors);
  if (card.schema !== MOVEMENT_SCHEMA) add("schema", "Unsupported Movement Card schema.");
  if (card.schemaVersion !== "1.0.0") add("schemaVersion", "Only Movement Card version 1.0.0 is supported.");
  if (!isText(card.id)) add("id", "Movement Card ID is required.");
  if (!isText(card.name)) add("name", "Movement Card name is required.");
  if (!isRecord(card.rig) || card.rig.skeletonId !== HUMANOID_SKELETON_ID ||
      card.rig.jointMapVersion !== HUMANOID_JOINT_MAP_VERSION) {
    add("rig", "Movement Card must declare the supported humanoid skeleton and joint map 2.0.0.");
  }
  if (!Array.isArray(card.assets) || card.assets.length === 0) {
    add("assets", "At least one authored movement source reference is required.");
  } else {
    const ids = new Set();
    card.assets.forEach((asset, index) => {
      if (!isRecord(asset)) {
        add("assets[" + index + "]", "Movement asset reference must be an object.");
        return;
      }
      if (!isText(asset.id) || ids.has(asset.id)) add("assets[" + index + "].id", "Asset ID is required and must be unique.");
      ids.add(asset.id);
      if (asset.kind !== MOVEMENT_SOURCE_SCHEMA) add("assets[" + index + "].kind", "Unsupported movement asset kind.");
      if (!isText(asset.version)) add("assets[" + index + "].version", "Movement asset version is required.");
      if (!isRecord(asset.source) || !isText(asset.source.uri)) add("assets[" + index + "].source.uri", "Stable source URI is required.");
    });
  }
  if (!isRecord(card.profiles) || !isRecord(card.profiles.default)) {
    add("profiles.default", "A default movement profile is required.");
  } else {
    const ids = new Set((card.assets || []).filter(isRecord).map(asset => asset.id));
    for (const slot of ["idle", "walk", "jog", "run", "turnLeft", "turnRight", "turnBack"]) {
      const ref = card.profiles.default[slot];
      if (ref == null) continue;
      if (!isRecord(ref) || !ids.has(ref.assetId) || !isText(ref.profile)) {
        add("profiles.default." + slot, "Movement profile slot must reference a declared asset and named source profile.");
      }
    }
  }
  if (!isRecord(card.compiler) || card.compiler.runtimeReady !== false) {
    add("compiler.runtimeReady", "Movement source card must remain marked runtimeReady false.");
  }
  errors.push(...validateMovementSource(source).map(error => ({path:"source." + error.path, message:error.message})));
  return errors;
}

/** Convert the two supported Identity Card versions into a stable runtime identity view. */
export function normalizeIdentity(identityCard) {
  const errors = validateIdentityCard(identityCard);
  if (errors.length) throw new TypeError("Invalid Character Identity Card: " + errors.map(x => x.path).join(", "));
  if (identityCard.schemaVersion === "0.2.0") {
    return Object.freeze({
      cardId: identityCard.id,
      schemaVersion: identityCard.schemaVersion,
      name: identityCard.lore.name,
      title: identityCard.lore.title || "",
      classId: identityCard.identityClassBuild.classId
    });
  }
  return Object.freeze({
    cardId: identityCard.id,
    schemaVersion: identityCard.schemaVersion,
    name: identityCard.player.name,
    title: identityCard.player.title || "",
    classId: identityCard.build.classId
  });
}

/** Build an explicit, temporary Movement Card from the current Performance movement constants. */
export function createLegacyMovementPair(characterId = "legacy-character") {
  if (!isText(characterId)) throw new TypeError("A stable legacy character ID is required.");
  const assetId = "legacy-" + characterId + "-movement-v1";
  const source = {
    schema: MOVEMENT_SOURCE_SCHEMA,
    version: 4,
    character: characterId,
    createdAt: "legacy-bridge",
    parameters: {
      gait: {cadence:1.65, stride:0.72, alternation:1, armSwing:0.68},
      impact: {force:0.65, compression:0.58, recoil:0.72, damping:0.48},
      sway: {hip:0.34, shoulder:0.24, twist:0.28, headPitch:0.22},
      stabilize: {pitch:0.78, roll:0.82, damping:0.24, lag:0.30},
      turn: {pelvisLead:0.28, torsoFollow:0.48, headTrail:0.48, settle:0.28},
      idle: {breath:0.16, balance:0.12}
    },
    cycles: {walk:"natural", jog:"natural"},
    cycleLengthSteps: 2,
    crossfadeProfile: {from:"walk", to:"jog", startStep:0, fadeLengthSteps:2, curve:"bezier"},
    runtimeCache: {
      schema: MOVEMENT_CACHE_SCHEMA,
      version: 4,
      syntax: "xanadu.movedata.composed-locomotion",
      timelineUnit: "step",
      cycleLengthSteps: 2,
      tracks: []
    },
    compatibility: {
      adapter: "xanadu.legacy-tile-movement-bridge",
      sourceAuthority: "Performance/garbage-collection Authorities/01_WORLD/WORLD_INSTANCE.js",
      preservedWorldValues: {
        stepDurationMs: 380,
        quarterTurnDurationMs: 230,
        halfTurnDurationMs: 360,
        cameraRestHeight: 1.65,
        cameraBobAmplitude: 0.035,
        cameraSwayAmplitude: 0.018,
        cameraRollAmplitude: 0.009
      }
    }
  };
  const card = {
    schema: MOVEMENT_SCHEMA,
    schemaVersion: "1.0.0",
    id: assetId,
    name: "Legacy Movement · " + characterId,
    description: "Temporary compatibility card generated from the existing Performance movement feel. Replace with an authored .xmove card when available.",
    rig: {skeletonId:HUMANOID_SKELETON_ID, jointMapVersion:HUMANOID_JOINT_MAP_VERSION},
    assets: [{id:assetId, kind:MOVEMENT_SOURCE_SCHEMA, version:"4", source:{uri:"legacy://performance/" + characterId + "/movement-v1"}}],
    profiles: {default: Object.fromEntries(
      ["idle","walk","jog","run","turnLeft","turnRight","turnBack"].map(slot =>
        [slot, {assetId, profile:slot}]
      )
    )},
    provenance: {kind:"generated-legacy-test-bridge", persistent:false},
    compiler: {format:"XANADU-MOVEMENT-CARD", runtimeReady:false}
  };
  return Object.freeze({card, source});
}

/** Validate and pair both cards; no single-card fallback is permitted here. */
export function createRuntimeCharacterProfile({identityCard, movementCard, movementSource, profileId = "default"}) {
  const identityErrors = validateIdentityCard(identityCard);
  const movementErrors = validateMovementCard(movementCard, movementSource);
  if (!isText(profileId) || !isRecord(movementCard?.profiles?.[profileId])) {
    movementErrors.push({path:"profiles." + profileId, message:"Selected movement profile does not exist."});
  }
  const errors = [...identityErrors, ...movementErrors];
  if (errors.length) return Object.freeze({valid:false, errors:Object.freeze(errors), profile:null});

  const identity = normalizeIdentity(identityCard);
  const params = movementSource.parameters;
  const legacy = movementSource.compatibility?.preservedWorldValues || {};
  const movement = Object.freeze({
    cardId: movementCard.id,
    schemaVersion: movementCard.schemaVersion,
    profileId,
    rig: Object.freeze({...movementCard.rig}),
    parameters: structuredClone(params),
    cycleLengthSteps: movementSource.cycleLengthSteps,
    cycles: Object.freeze({...movementSource.cycles}),
    cache: structuredClone(movementSource.runtimeCache),
    feel: Object.freeze({
      stepDurationMs: Number.isFinite(legacy.stepDurationMs) ? legacy.stepDurationMs : (Number.isFinite(params.gait?.cadence) && params.gait.cadence > 0 ? 1000 / params.gait.cadence : 380),
      quarterTurnDurationMs: Number.isFinite(legacy.quarterTurnDurationMs) ? legacy.quarterTurnDurationMs : 230,
      halfTurnDurationMs: Number.isFinite(legacy.halfTurnDurationMs) ? legacy.halfTurnDurationMs : 360,
      cameraRestHeight: Number.isFinite(legacy.cameraRestHeight) ? legacy.cameraRestHeight : 1.65,
      cameraBobAmplitude: Number.isFinite(legacy.cameraBobAmplitude) ? legacy.cameraBobAmplitude : 0.035,
      cameraSwayAmplitude: Number.isFinite(legacy.cameraSwayAmplitude) ? legacy.cameraSwayAmplitude : 0.018,
      cameraRollAmplitude: Number.isFinite(legacy.cameraRollAmplitude) ? legacy.cameraRollAmplitude : 0.009,
      cadence: Number.isFinite(params.gait?.cadence) ? params.gait.cadence : 1.65,
      stride: Number.isFinite(params.gait?.stride) ? params.gait.stride : 0.72,
      hipSway: Number.isFinite(params.sway?.hip) ? params.sway.hip : 0.34,
      shoulderSway: Number.isFinite(params.sway?.shoulder) ? params.sway.shoulder : 0.24,
      pelvisLead: Number.isFinite(params.turn?.pelvisLead) ? params.turn.pelvisLead : 0.28,
      torsoFollow: Number.isFinite(params.turn?.torsoFollow) ? params.turn.torsoFollow : 0.48,
      headTrail: Number.isFinite(params.turn?.headTrail) ? params.turn.headTrail : 0.48,
      settle: Number.isFinite(params.turn?.settle) ? params.turn.settle : 0.28
    })
  });
  const profile = Object.freeze({
    schema: CHARACTER_PROFILE_SCHEMA,
    version: CHARACTER_PROFILE_VERSION,
    runtimeReady: true,
    identity,
    movement,
    sourceMode: movementSource.compatibility?.adapter || "published-card-pair"
  });
  return Object.freeze({valid:true, errors:Object.freeze([]), profile});
}

/** Unpack a published authoring package and resolve both required card inputs. */
export function createRuntimeCharacterProfileFromPackage(packageData) {
  if (!isRecord(packageData) || packageData.schema !== "xanadu.character-profile-package" ||
      packageData.schemaVersion !== "1.0.0" || !isRecord(packageData.identityCard) ||
      !isRecord(packageData.movementPackage) ||
      packageData.movementPackage.schema !== "xanadu.character-movement-package") {
    return Object.freeze({
      valid:false,
      errors:Object.freeze([{path:"$", message:"Unsupported or incomplete Character Profile package; both .xchar and .xmove inputs are required."}]),
      profile:null
    });
  }
  const movementCard = packageData.movementPackage.card;
  const assetId = movementCard?.assets?.[0]?.id;
  const sourceEntry = packageData.movementPackage.sources?.find(entry => entry?.assetId === assetId);
  if (!sourceEntry?.source) {
    return Object.freeze({
      valid:false,
      errors:Object.freeze([{path:"movementPackage.sources", message:"The Movement Card source asset is missing from its package."}]),
      profile:null
    });
  }
  return createRuntimeCharacterProfile({
    identityCard:packageData.identityCard,
    movementCard,
    movementSource:sourceEntry.source,
    profileId:packageData.profileId || "default"
  });
}
