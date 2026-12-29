"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

globalThis.crypto ||= webcrypto;

import { createBattleStateBlobReceptacle, createMemoryBattleBlobStorage } from "./BATTLE_STATE_BLOB_RECEPTACLE.js";
import { createBattleBlobRuntime, createBattlePersistenceAuthority } from "./BATTLE_BLOB_COMMIT_ADAPTER.js";
import { createBattleAuthority } from "./COMBAT/BATTLE_AUTHORITY.js";
import { createTurnAuthority } from "./COMBAT/TURN_AUTHORITY.js";

function createOwners() {
    const battle = createBattleAuthority();
    battle.initialize({});
    battle.start();
    battle.beginBattle({
        encounterId: "battle-test-1",
        source: "scripted",
        metadata: { encounterType: "combat" },
        participants: [
            { id: "player", name: "Player", side: "party", vitals: { hp: 10, mp: 4 }, metadata: {} },
            { id: "enemy-1", name: "Test Yōma", side: "enemy", vitals: { hp: 5 }, metadata: {} }
        ]
    });
    const turn = createTurnAuthority({ battleAuthority: battle });
    turn.initialize({});
    turn.start();
    return { battle, turn };
}

test("Battle and Turn owners expose detached, validated persistence snapshots", () => {
    const { battle, turn } = createOwners();
    const battleSnapshot = battle.getPersistenceSnapshot();
    const turnSnapshot = turn.getPersistenceSnapshot();
    assert.equal(battleSnapshot.phase, "active");
    assert.equal(battleSnapshot.participants.length, 2);
    assert.equal(turnSnapshot.phase, "player");
    assert.equal(turnSnapshot.activeActorId, "player");
    assert.equal(turnSnapshot.playerActionConsumed, false);
    assert.deepEqual(battle.validateSnapshot(battleSnapshot), battleSnapshot);
    assert.deepEqual(turn.validateSnapshot(turnSnapshot), turnSnapshot);
    battleSnapshot.participants[0].vitals.hp = 1;
    turnSnapshot.pressTurns.party.remaining = 99;
    assert.equal(battle.getParticipant("player").vitals.hp, 10);
    assert.notEqual(turn.getPersistenceSnapshot().pressTurns.party.remaining, 99);
    assert.throws(() => turn.validateSnapshot({ ...turn.getPersistenceSnapshot(), round: -1 }), /round/i);
});

test("Battle exact restore restores participants, participant log and turn registry", () => {
    const { battle, turn } = createOwners();
    battle.addParticipantLog("A test combat event.", "combat");
    const battleSnapshot = battle.getPersistenceSnapshot();
    const turnSnapshot = turn.getPersistenceSnapshot();
    battle.updateParticipant("player", { vitals: { hp: 2, mp: 1 } });
    turn.consumePressTurnAction("party", "player");
    battle.restoreSnapshot(battleSnapshot);
    turn.restoreSnapshot(turnSnapshot);
    assert.equal(battle.getParticipant("player").vitals.hp, 10);
    assert.equal(battle.getState().participantLog.length, 1);
    assert.equal(turn.getPersistenceSnapshot().playerActionConsumed, false);
    assert.equal(turn.getPersistenceSnapshot().pressTurns.party.remaining, turnSnapshot.pressTurns.party.remaining);
    battle.finishBattle({ outcome: "defeat", reason: "retry-baseline-regression" });
    battle.retryBattle();
    assert.equal(battle.getParticipant("player").vitals.hp, 10);
});

test("Battle checkpoint captures deduplicate blobs but preserve each Player-turn opening", async () => {
    const { battle, turn } = createOwners();
    const runtime = createBattleBlobRuntime({
        battleAuthority: battle,
        turnAuthority: turn,
        sessionId: "battle-test-session",
        storage: createMemoryBattleBlobStorage(),
        captureInitialState: true
    });
    assert.equal(runtime.enabled, true);
    await runtime.flush();
    const baseline = await runtime.receptacle.readLatestRevisionRecord();
    assert.equal(baseline.captureSequence, 1);

    assert.equal(turn.consumePressTurnAction("party", "player"), true);
    assert.equal(await turn.completeAction("player"), true);
    assert.equal(turn.getPersistenceSnapshot().phase, "enemy");
    assert.equal(await turn.completeEnemyTurn(), true);
    await runtime.flush();

    const latest = await runtime.receptacle.readLatestRevisionRecord();
    assert.equal(turn.getPersistenceSnapshot().round, 2);
    assert.equal(turn.getPersistenceSnapshot().phase, "player");
    assert.ok(latest.captureSequence > baseline.captureSequence);
    const latestOperation = await runtime.receptacle.readOperation(latest.operationId);
    assert.equal(latestOperation.method, "player-turn-checkpoint");

    const saved = await runtime.receptacle.readBlob(latest.blobToken);
    battle.updateParticipant("player", { vitals: { hp: 1, mp: 0 } });
    assert.equal(battle.getParticipant("player").vitals.hp, 1);
    const restored = await runtime.restoreExact(latest.blobToken);
    assert.equal(restored.success, true);
    assert.equal(restored.exactMatch, true);
    assert.equal(battle.getParticipant("player").vitals.hp, saved.payload.battle.participants.find(item => item.id === "player").vitals.hp);
    assert.equal(turn.getPersistenceSnapshot().round, saved.payload.turn.round);
    assert.equal(turn.getPersistenceSnapshot().phase, saved.payload.turn.phase);
    await runtime.close();
});

test("Press Turn glyphs retain actor identity through consumption, bonus grants, and restoration", async () => {
    const battle = createBattleAuthority();
    battle.initialize({});
    battle.start();
    battle.beginBattle({
        encounterId: "actor-registered-press-turns",
        source: "scripted",
        metadata: { encounterType: "combat" },
        participants: [
            { id: "player", name: "Player", side: "party", vitals: { hp: 10, maxHp: 10, mp: 4 }, metadata: {} },
            { id: "dog", name: "Dog", side: "party", category: "companion", vitals: { hp: 5, maxHp: 10 }, metadata: {} },
            { id: "enemy-1", name: "Test Yōma", side: "enemy", vitals: { hp: 5, maxHp: 5 }, metadata: {} }
        ]
    });
    const turn = createTurnAuthority({ battleAuthority: battle });
    turn.initialize({});
    turn.start();

    assert.deepEqual(turn.getState().pressTurns.party.glyphs.map(glyph => glyph.actorId), ["player", "dog"]);
    assert.deepEqual(turn.getState().pressTurns.enemy.glyphs.map(glyph => glyph.actorId), ["enemy-1"]);
    assert.equal(turn.consumePressTurnAction("party", "player"), true);
    assert.equal(turn.consumePressTurnAction("party"), false);
    assert.equal(await turn.completeAction("player"), true);
    assert.equal(turn.getState().activeActorId, "dog");

    assert.equal(turn.consumePressTurnAction("party", "dog"), true);
    assert.equal(turn.grantCompanionBonusAction(1, "dog"), true);
    assert.equal(turn.getState().pressTurns.party.glyphs.filter(glyph => glyph.actorId === "dog").length, 2);
    assert.equal(turn.getState().pressTurns.party.glyphs.some(glyph => glyph.actorId === "dog" && glyph.bonus && !glyph.spent), true);
    assert.equal(turn.consumePressTurnAction("party", "dog"), true);
    assert.equal(await turn.completeAction("dog"), true);

    assert.equal(turn.setActiveActor("enemy-1"), true);
    assert.equal(turn.getState().activeActorId, "enemy-1");
    assert.equal(turn.consumePressTurnAction("enemy", "enemy-1"), true);
    const snapshot = turn.getPersistenceSnapshot();
    assert.deepEqual(turn.validateSnapshot(snapshot), snapshot);

    turn.restoreSnapshot(snapshot);
    assert.deepEqual(turn.getPersistenceSnapshot().pressTurns.party.glyphs, snapshot.pressTurns.party.glyphs);
    assert.deepEqual(turn.getPersistenceSnapshot().pressTurns.enemy.glyphs, snapshot.pressTurns.enemy.glyphs);
    assert.equal(turn.consumePressTurnAction("enemy", "unregistered-enemy"), false);
});

test("Battle receptacle rejects incompatible owner versions before applying state", async () => {
    const storage = createMemoryBattleBlobStorage();
    const receptacle = createBattleStateBlobReceptacle({
        storage, sessionId: "battle-invalid-session", authorityId: "BATTLE", authorityVersion: "0.1.0"
    });
    const payload = { battle: { phase: "idle", participants: [], participantLog: [] }, turn: { phase: "idle" }, ownerVersions: { battle: "old", turn: "old" } };
    const capture = await receptacle.captureCommittedState({ revision: 1, payload });
    const authority = {
        id: "BATTLE", version: "0.1.0", getState: () => payload, getRevision: () => 1,
        validateSnapshot() { throw new Error("owner version mismatch"); },
        restoreSnapshot() { throw new Error("must not apply"); }
    };
    await assert.rejects(() => receptacle.restoreExact({ blobToken: capture.blobToken, authority }), /owner version mismatch/);
});


test("Battle registration normalizes actor family, control, slot and owner identity", () => {
    const { battle } = createOwners();
    battle.addParticipant({
        id: "dog", name: "Dog", side: "party", category: "companion",
        sourceAuthority: "GAME_STATE", vitals: { hp: 5 },
        metadata: { companionSlot: 1 }
    });
    battle.addParticipant({
        id: "charm-yoma-1", name: "Charm Yōma", side: "party", category: "companion",
        sourceAuthority: "charm-yoma-authority", vitals: { hp: 5 },
        metadata: { charmId: "test-charm", companionSlot: 2 }
    });
    battle.addParticipant({
        id: "talker-1", name: "Talker", side: "enemy", category: "talker",
        sourceAuthority: "TALK", vitals: {}, metadata: { encounterType: "talk" }
    });

    const player = battle.getParticipant("player");
    const dog = battle.getParticipant("dog");
    const charm = battle.getParticipant("charm-yoma-1");
    const enemy = battle.getParticipant("enemy-1");
    const talker = battle.getParticipant("talker-1");

    assert.equal(player.actorFamily, "player");
    assert.equal(player.controlMode, "player");
    assert.equal(player.ownerId, "player");
    assert.equal(player.registrationOrder, 0);
    assert.equal(battle.getParticipant("enemy-1").registrationOrder, 1);
    assert.equal(dog.registrationOrder, 2);
    assert.equal(charm.registrationOrder, 3);
    assert.equal(talker.registrationOrder, 4);
    assert.equal(dog.actorFamily, "companion");
    assert.equal(dog.controlMode, "player_commanded");
    assert.equal(dog.slot, 1);
    assert.equal(charm.actorFamily, "summoned_yoma");
    assert.equal(charm.controlMode, "automatic");
    assert.equal(charm.slot, 2);
    assert.equal(enemy.actorFamily, "hostile_yoma");
    assert.equal(enemy.controlMode, "ai");
    assert.equal(talker.actorFamily, "talker");
    assert.equal(talker.controlMode, "none");
    assert.equal(talker.active, true);
    assert.equal(talker.eligibleToAct, true);
    battle.updateParticipant("dog", { registrationOrder: 99 });
    assert.equal(battle.getParticipant("dog").registrationOrder, 2);
    assert.throws(() => battle.addParticipant({
        id: "duplicate-order", name: "Duplicate Order", side: "party",
        registrationOrder: 2, vitals: { hp: 1 }
    }), /registration order is already assigned/i);
});

test("Turn phase-entry gate defers actor callbacks without persisting presentation state", async () => {
    const battle = createBattleAuthority();
    battle.initialize({});
    battle.start();
    battle.beginBattle({
        encounterId: "phase-gate-test",
        source: "scripted",
        participants: [
            { id: "player", name: "Player", side: "party", vitals: { hp: 10 } },
            { id: "dog", name: "Dog", side: "party", category: "companion", vitals: { hp: 5 } },
            { id: "enemy-1", name: "Enemy", side: "enemy", vitals: { hp: 5 } }
        ]
    });
    let dogTurnStarted = 0;
    const turn = createTurnAuthority({
        battleAuthority: battle,
        onDogTurn: () => { dogTurnStarted += 1; }
    });
    turn.initialize({});
    turn.start();

    const openingSnapshot = turn.getPersistenceSnapshot();
    const token = turn.holdPhaseEntry();
    assert.equal(turn.isPhaseEntryHeld(token), true);
    assert.equal(turn.consumePressTurnAction("party", "player"), true);
    assert.equal(await turn.completeAction("player"), true);
    assert.equal(turn.getState().phase, "dog");
    assert.equal(dogTurnStarted, 0);
    assert.equal(Object.hasOwn(turn.getPersistenceSnapshot(), "phaseEntryHeld"), false);

    assert.equal(turn.releasePhaseEntry(token), true);
    await Promise.resolve();
    assert.equal(dogTurnStarted, 1);

    const secondToken = turn.holdPhaseEntry();
    await turn.completeAction("dog");
    assert.equal(turn.getState().phase, "enemy");
    turn.restoreSnapshot(openingSnapshot);
    assert.equal(turn.isPhaseEntryHeld(secondToken), false);
    assert.equal(turn.releasePhaseEntry(secondToken), false);
});

test("Battle persistence migrates the immediately previous compatible owner versions", () => {
    const { battle, turn } = createOwners();
    const composite = createBattlePersistenceAuthority({ battleAuthority: battle, turnAuthority: turn });
    const current = composite.getState();
    const legacy = {
        ...current,
        ownerVersions: { battle: "1.1.3", turn: "1.3.19" },
        battle: {
            ...current.battle,
            participants: current.battle.participants.map(({ actorFamily, controlMode, slot, active, eligibleToAct, ownerId, ...participant }) => participant),
            initialEncounter: {
                ...current.battle.initialEncounter,
                participants: current.battle.initialEncounter.participants.map(({ actorFamily, controlMode, slot, active, eligibleToAct, ownerId, ...participant }) => participant)
            }
        }
    };
    const staged = composite.validateSnapshot(legacy);
    assert.equal(staged.battle.participants.find(item => item.id === "player").actorFamily, "player");
    assert.equal(staged.ownerVersions.battle, battle.version);
    assert.equal(staged.ownerVersions.turn, turn.version);
    composite.close();
});
