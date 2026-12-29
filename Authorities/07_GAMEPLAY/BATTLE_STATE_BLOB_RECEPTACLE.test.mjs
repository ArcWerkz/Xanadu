"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

globalThis.crypto ||= webcrypto;

import { createBattleStateBlobReceptacle, createMemoryBattleBlobStorage } from "./BATTLE_STATE_BLOB_RECEPTACLE.js";
import { createBattleBlobRuntime } from "./BATTLE_BLOB_COMMIT_ADAPTER.js";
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
