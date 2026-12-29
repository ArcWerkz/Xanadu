"use strict";

/*
 * XANADU — BATTLE BLOB COMMIT ADAPTER
 *
 * Composes the existing Battle and Turn owners for persistence only.
 * Battle remains the owner of participant/session state; Turn remains the
 * owner of phase, turn-order and Press Turn state.
 */

import {
    createBattleStateBlobReceptacle,
    createIndexedDbBattleBlobStorage
} from "./BATTLE_STATE_BLOB_RECEPTACLE.js";

const PERSISTENCE_VERSION = "0.1.0";

export function createBattlePersistenceAuthority({ battleAuthority, turnAuthority } = {}) {
    if (!battleAuthority || !turnAuthority ||
        typeof battleAuthority.getPersistenceSnapshot !== "function" ||
        typeof battleAuthority.validateSnapshot !== "function" ||
        typeof battleAuthority.restoreSnapshot !== "function" ||
        typeof turnAuthority.getPersistenceSnapshot !== "function" ||
        typeof turnAuthority.validateSnapshot !== "function" ||
        typeof turnAuthority.restoreSnapshot !== "function" ||
        typeof battleAuthority.subscribe !== "function" ||
        typeof turnAuthority.subscribe !== "function") {
        throw new Error("[XANADU] Battle persistence requires compatible Battle and Turn owners.");
    }

    let revision = 0;
    let restoring = false;
    const subscribers = new Set();

    function getState() {
        return {
            battle: battleAuthority.getPersistenceSnapshot(),
            turn: turnAuthority.getPersistenceSnapshot(),
            ownerVersions: {
                battle: battleAuthority.version,
                turn: turnAuthority.version
            }
        };
    }

    function emit(method, details = {}) {
        if (restoring) return;
        revision += 1;
        const snapshot = getState();
        for (const callback of subscribers) {
            try { callback(snapshot, revision, { method, arguments: details }); }
            catch (error) { console.error("[XANADU] Battle persistence subscriber failed.", error); }
        }
    }

    let previousTurnPhase = turnAuthority.getPersistenceSnapshot().phase;
    let previousPlayerRound = turnAuthority.getPersistenceSnapshot().round;
    const unsubscribeBattle = battleAuthority.subscribe((_snapshot, eventType) => {
        emit("battle:" + String(eventType || "commit"));
    });
    const unsubscribeTurn = turnAuthority.subscribe(snapshot => {
        const playerTurnOpened = snapshot?.phase === "player" &&
            snapshot?.activeActorId === "player" &&
            (previousTurnPhase !== "player" || previousPlayerRound !== snapshot.round);
        previousTurnPhase = snapshot?.phase || "idle";
        previousPlayerRound = Number(snapshot?.round) || 0;
        emit(playerTurnOpened ? "player-turn-checkpoint" : "turn-state");
    });

    return Object.freeze({
        id: "BATTLE",
        version: PERSISTENCE_VERSION,
        getState,
        getRevision: () => revision,
        subscribe(callback) {
            if (typeof callback !== "function") throw new TypeError("Battle persistence subscriber must be a function.");
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
        validateSnapshot(input) {
            const supportedBattleVersions = new Set([battleAuthority.version, "1.1.4", "1.1.3"]);
            const supportedTurnVersions = new Set([turnAuthority.version, "1.3.19"]);
            if (!input || typeof input !== "object" ||
                !supportedBattleVersions.has(input.ownerVersions?.battle) ||
                !supportedTurnVersions.has(input.ownerVersions?.turn)) {
                throw new Error("[XANADU] Battle snapshot owner versions do not match the active runtime or a supported compatible version.");
            }
            return {
                // Battle validation normalizes legacy participant records into
                // the current actor-registration contract before restoration.
                battle: battleAuthority.validateSnapshot(input.battle),
                turn: turnAuthority.validateSnapshot(input.turn),
                ownerVersions: { battle: battleAuthority.version, turn: turnAuthority.version }
            };
        },
        restoreSnapshot(input, options = {}) {
            const staged = this.validateSnapshot(input);
            restoring = true;
            try {
                battleAuthority.restoreSnapshot(staged.battle, { ...options, silent: true });
                turnAuthority.restoreSnapshot(staged.turn, options);
                previousTurnPhase = staged.turn.phase;
                previousPlayerRound = staged.turn.round;
            } finally {
                restoring = false;
            }
            revision += 1;
            const snapshot = getState();
            for (const callback of subscribers) {
                try { callback(snapshot, revision, { method: "restoreSnapshot", arguments: options }); }
                catch (error) { console.error("[XANADU] Battle persistence subscriber failed after restore.", error); }
            }
            return snapshot;
        },
        close() {
            unsubscribeBattle();
            unsubscribeTurn();
            subscribers.clear();
        }
    });
}

export function createBattleBlobRuntime({
    battleAuthority,
    turnAuthority,
    sessionId,
    storage = null,
    captureInitialState = true,
    onError = error => console.error("[XANADU] Battle persistence unavailable:", error)
} = {}) {
    let composite;
    let captureQueue = Promise.resolve();
    let accepting = true;
    let pending = 0;
    let lastQueuedRevision = -1;
    let lastError = null;

    try {
        composite = createBattlePersistenceAuthority({ battleAuthority, turnAuthority });
        const receptacle = createBattleStateBlobReceptacle({
            storage: storage || createIndexedDbBattleBlobStorage(),
            sessionId,
            authorityId: composite.id,
            authorityVersion: composite.version
        });

        function enqueue(payload, revision, operation = {}) {
            if (!accepting || !Number.isInteger(revision) || revision <= lastQueuedRevision) return;
            lastQueuedRevision = revision;
            pending += 1;
            captureQueue = captureQueue.then(async () => {
                try {
                    return await receptacle.captureCommittedState({
                        revision,
                        payload,
                        operation: {
                            method: operation.method || "battle-commit",
                            arguments: {
                                ...(operation.arguments || {}),
                                source: "Battle and Turn owner commits",
                                authorityRevision: revision
                            }
                        }
                    });
                } catch (error) {
                    lastError = error;
                    try { onError(error, { revision, method: operation.method || "battle-commit" }); }
                    catch (callbackError) { console.error("[XANADU] Battle persistence error callback failed.", callbackError); }
                    return null;
                } finally {
                    pending -= 1;
                }
            });
            return captureQueue;
        }

        const unsubscribe = composite.subscribe((snapshot, revision, operation) => {
            enqueue(snapshot, revision, operation);
        });
        if (captureInitialState) enqueue(composite.getState(), 0, { method: "initialSnapshot" });

        let active = true;
        return Object.freeze({
            enabled: true,
            receptacle,
            authority: composite,
            getStatus() {
                return Object.freeze({
                    enabled: true, active, accepting, pending, lastQueuedRevision,
                    lastError: lastError ? String(lastError.message || lastError) : null
                });
            },
            async flush() {
                await captureQueue;
                return this.getStatus();
            },
            async close() {
                if (accepting) {
                    accepting = false;
                    unsubscribe();
                    composite.close();
                }
                await captureQueue;
                active = false;
                return this.getStatus();
            },
            async restoreExact(blobToken) {
                return receptacle.restoreExact({ blobToken, authority: composite });
            }
        });
    } catch (error) {
        try { onError(error, { phase: "initialization" }); }
        catch (callbackError) { console.error("[XANADU] Battle persistence initialization callback failed.", callbackError); }
        composite?.close?.();
        return Object.freeze({
            enabled: false, error: String(error?.message || error),
            receptacle: null, authority: null,
            getStatus: () => ({ enabled: false }),
            async close() { return { active: false, disabled: true }; }
        });
    }
}
