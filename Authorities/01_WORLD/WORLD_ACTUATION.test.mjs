import test from "node:test";
import assert from "node:assert/strict";
import { createWorldActuation } from "./WORLD_ACTUATION.js";

function fixture() {
    const state = {
        movement: false,
        turning: false,
        locked: false,
        eye: false,
        moves: [],
        turns: []
    };
    const actuation = createWorldActuation({
        moveForward(distance) {
            state.moves.push(distance);
            state.movement = true;
            return true;
        },
        turn(amount) {
            state.turns.push(amount);
            state.turning = true;
            return true;
        },
        isMovementAnimating: () => state.movement,
        isTurnAnimating: () => state.turning,
        isMovementLocked: () => state.locked,
        isEyeLookEngaged: () => state.eye
    });
    return { state, actuation };
}

test("Forward holds one pending step and dispatches it when the current animation ends", () => {
    const { state, actuation } = fixture();

    assert.equal(actuation.pressForward(), true);
    assert.deepEqual(state.moves, [1]);

    actuation.update();
    assert.equal(actuation.getState().forwardPending, true);
    actuation.update();
    assert.equal(state.moves.length, 1);

    state.movement = false;
    actuation.update();
    assert.deepEqual(state.moves, [1, 1]);
    assert.equal(actuation.getState().forwardPending, false);

    actuation.releaseForward();
    state.movement = false;
    actuation.update();
    assert.deepEqual(state.moves, [1, 1]);
});

test("releasing Forward clears the one-step buffer", () => {
    const { state, actuation } = fixture();

    actuation.pressForward();
    actuation.update();
    assert.equal(actuation.getState().forwardPending, true);

    actuation.releaseForward();
    assert.equal(actuation.getState().forwardPending, false);
    state.movement = false;
    actuation.update();
    assert.deepEqual(state.moves, [1]);
});

test("a blocked Forward attempt waits for release instead of retrying every frame", () => {
    let attempts = 0;
    const actuation = createWorldActuation({
        moveForward() { attempts += 1; return false; },
        turn() { return true; },
        isMovementAnimating: () => false,
        isTurnAnimating: () => false,
        isMovementLocked: () => false,
        isEyeLookEngaged: () => false
    });

    assert.equal(actuation.pressForward(), false);
    actuation.update();
    actuation.update();
    assert.equal(attempts, 1);

    actuation.releaseForward();
    assert.equal(actuation.pressForward(), false);
    assert.equal(attempts, 2);
});

test("Turn and Pop remain discrete independent commands", () => {
    const { state, actuation } = fixture();

    assert.equal(actuation.requestTurn(-1), true);
    assert.equal(actuation.requestPop(), false);
    assert.deepEqual(state.turns, [-1]);

    state.turning = false;
    assert.equal(actuation.requestPop(), true);
    assert.deepEqual(state.turns, [-1, 2]);
});

test("movement locks cancel held Forward input", () => {
    const { state, actuation } = fixture();

    actuation.pressForward();
    actuation.update();
    state.locked = true;
    actuation.update();

    assert.equal(actuation.getState().forwardHeld, false);
    assert.equal(actuation.getState().forwardPending, false);
});
