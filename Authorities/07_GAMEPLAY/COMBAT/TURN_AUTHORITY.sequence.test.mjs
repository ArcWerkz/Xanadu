import test from "node:test";
import assert from "node:assert/strict";

import {
    createTurnAuthority,
    TURN_PHASES,
    TURN_STAGES
} from "./TURN_AUTHORITY.js";

function createHarness(overrides = {}) {
    const battleState = {
        phase: "active",
        encounterId: "sequence-test",
        participants: [
            { id: "player", name: "Player", side: "party", vitals: { hp: 10, maxHp: 10 } },
            { id: "dog", name: "Dog", side: "party", vitals: { hp: 5, maxHp: 5 } },
            { id: "enemy-1", name: "Warden", side: "enemy", vitals: { hp: 8, maxHp: 8 } }
        ]
    };
    let battleSubscriber = null;
    let finishBattleCalls = 0;
    const battleAuthority = {
        getState: () => battleState,
        subscribe: callback => {
            battleSubscriber = callback;
            return () => { if (battleSubscriber === callback) battleSubscriber = null; };
        },
        finishBattle: result => {
            finishBattleCalls += 1;
            battleState.phase = result.outcome;
            battleState.result = result;
            battleSubscriber?.({ ...battleState }, "battle-finished");
            battleState.phase = "ended";
            battleSubscriber?.({ ...battleState }, "battle-ended");
        }
    };
    const turnAuthority = createTurnAuthority({
        battleAuthority,
        ...overrides
    });
    turnAuthority.initialize();
    turnAuthority.start();
    return {
        turnAuthority,
        battleState,
        finishBattleCalls: () => finishBattleCalls,
        emitBattleUpdate: (patch, eventType) => {
            Object.assign(battleState, patch);
            battleSubscriber?.({ ...battleState }, eventType);
        }
    };
}

test("actor prompt advances from turn_prompt to action_selection", async () => {
    const prompts = [];
    const { turnAuthority } = createHarness({
        onActorPrompt: async payload => prompts.push(payload)
    });

    assert.equal(turnAuthority.getState().stage, TURN_STAGES.TURN_PROMPT);
    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());

    assert.equal(prompts.length, 1);
    assert.equal(prompts[0].actorName, "Player");
    assert.equal(prompts[0].participantId, "player");
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_SELECTION);
});

test("action declaration completes before execution and resolution is explicit", async () => {
    let releaseDeclaration;
    let declarationEntered;
    const declarationGate = new Promise(resolve => { releaseDeclaration = resolve; });
    const enteredGate = new Promise(resolve => { declarationEntered = resolve; });
    const events = [];
    let turnAuthority;

    ({ turnAuthority } = createHarness({
        onActionDeclaration: async payload => {
            events.push("declaration");
            assert.equal(payload.actorName, "Player");
            assert.equal(payload.actionName, "Guard");
            assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_DECLARATION);
            declarationEntered();
            await declarationGate;
        }
    }));

    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());
    let executorStarted = false;
    const pending = turnAuthority.runDeclaredAction("player", {
        actionId: "guard",
        actionName: "Guard"
    }, async () => {
        executorStarted = true;
        events.push("execution");
        assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_EXECUTION);
        return { turnConsumed: true };
    });

    await enteredGate;
    assert.equal(executorStarted, false);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_DECLARATION);

    releaseDeclaration();
    const result = await pending;

    assert.deepEqual(result, { turnConsumed: true });
    assert.deepEqual(events, ["declaration", "execution"]);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_RESOLUTION);
    assert.equal(turnAuthority.getState().currentAction.actionId, "guard");
});

test("an action that does not consume the turn returns to action selection", async () => {
    const { turnAuthority } = createHarness();
    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());

    const result = await turnAuthority.runDeclaredAction("player", {
        actionId: "cancelled",
        actionName: "Cancelled Action"
    }, async () => false);

    assert.equal(result, false);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_SELECTION);
    assert.equal(turnAuthority.getState().currentAction, null);
});

test("an execution error returns the actor to action selection", async () => {
    const { turnAuthority } = createHarness();
    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());

    await assert.rejects(
        turnAuthority.runDeclaredAction("player", {
            actionId: "broken",
            actionName: "Broken Action"
        }, async () => { throw new Error("expected failure"); }),
        /expected failure/
    );

    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_SELECTION);
    assert.equal(turnAuthority.getState().currentAction, null);
});

test("a non-active actor cannot declare an action", async () => {
    const { turnAuthority } = createHarness();
    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());

    await assert.rejects(
        turnAuthority.runDeclaredAction("enemy-1", {
            actionId: "attack",
            actionName: "Attack"
        }, async () => true),
        /does not belong to the active actor/
    );
});


test("restoring an active turn returns to a fresh prompt, not an in-flight action", async () => {
    const { turnAuthority } = createHarness();
    await turnAuthority.presentActorPrompt(turnAuthority.getActiveActor());
    await turnAuthority.runDeclaredAction("player", {
        actionId: "guard",
        actionName: "Guard"
    }, async () => ({ turnConsumed: true }));

    assert.equal(turnAuthority.getState().stage, TURN_STAGES.ACTION_RESOLUTION);
    turnAuthority.restoreSnapshot(turnAuthority.getPersistenceSnapshot());

    assert.equal(turnAuthority.getState().stage, TURN_STAGES.TURN_PROMPT);
    assert.equal(turnAuthority.getState().currentAction, null);
});


test("defeat enters a dedicated loss/results state and survives the ended event", () => {
    const { turnAuthority, battleState, emitBattleUpdate } = createHarness();

    emitBattleUpdate({
        phase: "defeat",
        result: { outcome: "defeat", reason: "The Player was defeated." }
    }, "battle-finished");

    assert.equal(turnAuthority.getState().phase, TURN_PHASES.LOSS);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.RESULTS);
    assert.equal(turnAuthority.getState().activeActorId, null);
    assert.deepEqual(turnAuthority.getState().activeActorIds, []);

    emitBattleUpdate({ phase: "ended" }, "battle-ended");

    assert.equal(turnAuthority.getState().phase, TURN_PHASES.LOSS);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.RESULTS);
});

test("Turn Authority does not independently finish victory before CORE drains rewards", () => {
    const { turnAuthority, battleState, emitBattleUpdate, finishBattleCalls } = createHarness();
    const participants = battleState.participants.filter(participant => participant.side !== "enemy");

    emitBattleUpdate({ participants }, "participant-removed");

    assert.equal(battleState.phase, "active");
    assert.equal(finishBattleCalls(), 0);
    assert.equal(turnAuthority.getState().phase, TURN_PHASES.PLAYER);
});

test("restoring a persisted loss returns to the results state", () => {
    const { turnAuthority, emitBattleUpdate } = createHarness();
    emitBattleUpdate({
        phase: "defeat",
        result: { outcome: "defeat", reason: "The party was defeated." }
    }, "battle-finished");

    const snapshot = turnAuthority.getPersistenceSnapshot();
    turnAuthority.restoreSnapshot(snapshot);

    assert.equal(turnAuthority.getState().phase, TURN_PHASES.LOSS);
    assert.equal(turnAuthority.getState().stage, TURN_STAGES.RESULTS);
});
