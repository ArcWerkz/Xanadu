"use strict";

/*
 * World-local actuation throughput.
 * Input remains owned by World Instance; this module only gates impulses.
 */

export const WORLD_ACTUATION_VERSION = "0.1.0";

export function createWorldActuation({
    moveForward,
    turn,
    isMovementAnimating,
    isTurnAnimating,
    isMovementLocked,
    isEyeLookEngaged
}) {
    const required = {
        moveForward,
        turn,
        isMovementAnimating,
        isTurnAnimating,
        isMovementLocked,
        isEyeLookEngaged
    };

    for (const [name, callback] of Object.entries(required)) {
        if (typeof callback !== "function") {
            throw new TypeError(`[XANADU] World actuation requires ${name}().`);
        }
    }

    let active = true;
    let forwardHeld = false;
    let forwardPending = false;
    let forwardBlockedUntilRelease = false;

    function cancelForward() {
        forwardHeld = false;
        forwardPending = false;
        forwardBlockedUntilRelease = false;
        return true;
    }

    function canBeginDiscreteActuation() {
        return active &&
            !isMovementLocked() &&
            !isEyeLookEngaged() &&
            !isMovementAnimating() &&
            !isTurnAnimating();
    }

    function dispatchForward() {
        if (!active || !forwardHeld || forwardBlockedUntilRelease) return false;

        if (isMovementLocked() || isEyeLookEngaged() || isTurnAnimating()) {
            cancelForward();
            return false;
        }

        if (isMovementAnimating()) {
            forwardPending = true;
            return true;
        }

        forwardPending = false;
        const moved = moveForward(1);

        if (!moved) {
            forwardBlockedUntilRelease = true;
            forwardPending = false;
        }

        return Boolean(moved);
    }

    function pressForward() {
        if (!active) return false;
        if (forwardHeld) return true;
        if (isMovementLocked() || isEyeLookEngaged() || isTurnAnimating()) return false;

        forwardHeld = true;
        forwardPending = isMovementAnimating();
        if (forwardPending) return true;

        return dispatchForward();
    }

    function releaseForward() {
        if (!active) return false;
        return cancelForward();
    }

    function requestTurn(amount) {
        if (!canBeginDiscreteActuation()) return false;
        return Boolean(turn(amount));
    }

    function requestPop() {
        return requestTurn(2);
    }

    function update() {
        if (!active || !forwardHeld || forwardBlockedUntilRelease) return false;

        if (isMovementLocked() || isEyeLookEngaged() || isTurnAnimating()) {
            cancelForward();
            return false;
        }

        if (isMovementAnimating()) {
            forwardPending = true;
            return false;
        }

        if (forwardPending) return dispatchForward();
        return false;
    }

    function getState() {
        return Object.freeze({
            active,
            forwardHeld,
            forwardPending,
            forwardBlockedUntilRelease
        });
    }

    function shutdown() {
        cancelForward();
        active = false;
        return true;
    }

    return Object.freeze({
        pressForward,
        releaseForward,
        requestTurn,
        requestPop,
        update,
        cancelForward,
        getState,
        shutdown
    });
}
