
"use strict";

/* =========================================================
   XANADU
   EVENT LOG VIEW

   Authority: 08_INTERFACE
   File: EVENT_LOG_VIEW.js
   Version: 1.0.0

   Responsibilities:
   - Render the canonical Gameplay Event Log.
   - Subscribe to GAME_STATE_AUTHORITY.
   - Display messages in chronological order.
   - Retain the latest 60 displayed messages.
   - Automatically scroll to the newest message.
   - Distinguish message types visually.

   Does not:
   - Store event history.
   - Generate gameplay messages.
   - Resolve gameplay actions.
   - Modify gameplay state.
   ========================================================= */

const MODULE_ID = "EVENT_LOG_VIEW";
const MODULE_VERSION = "1.0.0";

const DISPLAY_LIMIT = 60;

const MESSAGE_TYPES = Object.freeze([
    "combat",
    "resource",
    "progression",
    "companion",
    "exploration",
    "interaction",
    "system"
]);

const TYPE_LABELS = Object.freeze({
    combat: "COMBAT",
    resource: "RESOURCE",
    progression: "PROGRESSION",
    companion: "COMPANION",
    exploration: "EXPLORATION",
    interaction: "INTERACTION",
    system: "SYSTEM"
});

const STYLES = `
.xanadu-event-log {
    display: flex;
    flex-direction: column;
    min-width: 0;
    height: 100%;
    min-height: 108px;
    overflow: hidden;

    background: #111318;
    border: 1px solid #41444d;
    border-radius: 5px;

    color: #e8e4d8;
    font-family: ui-monospace, Consolas, monospace;
}

.xanadu-event-log__heading {
    flex: 0 0 auto;
    margin: 0;
    padding: 8px 10px;

    background: #20232b;
    border-bottom: 1px solid #41444d;

    color: #d7b66a;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.5px;
}

.xanadu-event-log__messages {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;

    padding: 5px 9px;

    font-size: 10px;
    line-height: 1.5;

    scrollbar-width: thin;
    scrollbar-color: #555 #17191f;
}

.xanadu-event-log__entry {
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 7px;

    padding: 4px 0;
    border-bottom: 1px solid #30333a;

    overflow-wrap: anywhere;
}

.xanadu-event-log__type {
    color: #a9a39a;
    font-size: 9px;
    letter-spacing: .5px;
}

.xanadu-event-log__text {
    color: #d4cfc5;
}

.xanadu-event-log__entry[data-type="combat"]
.xanadu-event-log__type {
    color: #c77b70;
}

.xanadu-event-log__entry[data-type="resource"]
.xanadu-event-log__type {
    color: #c5a45f;
}

.xanadu-event-log__entry[data-type="progression"]
.xanadu-event-log__type {
    color: #b9a0d4;
}

.xanadu-event-log__entry[data-type="companion"]
.xanadu-event-log__type {
    color: #9db58b;
}

.xanadu-event-log__entry[data-type="exploration"]
.xanadu-event-log__type {
    color: #8da9bd;
}

.xanadu-event-log__entry[data-type="interaction"]
.xanadu-event-log__type {
    color: #b5aaa0;
}

.xanadu-event-log__entry[data-type="system"]
.xanadu-event-log__type {
    color: #aaa69c;
}

.xanadu-event-log__empty {
    padding: 8px 0;
    color: #77736d;
    font-size: 10px;
}
`;

/* =========================================================
   VALIDATION
   ========================================================= */

function assertGameplayAuthority(gameplay) {
    if (!gameplay) {
        throw new Error(
            "[XANADU] Event Log requires Gameplay State Authority."
        );
    }

    for (const method of ["getState", "subscribe"]) {
        if (typeof gameplay[method] !== "function") {
            throw new Error(
                `[XANADU] Gameplay Authority is missing ${method}().`
            );
        }
    }
}

function normalizeEntry(entry) {
    const type = MESSAGE_TYPES.includes(entry?.type)
        ? entry.type
        : "system";

    return {
        text: String(entry?.text ?? ""),
        type,
        time: Number.isFinite(entry?.time)
            ? entry.time
            : null
    };
}

/* =========================================================
   VIEW CREATION
   ========================================================= */

function createEventLogView(options = {}) {
    const {
        gameplayAuthority,
        mount,
        title = "EVENT LOG"
    } = options;

    assertGameplayAuthority(gameplayAuthority);

    if (!mount || typeof mount.appendChild !== "function") {
        throw new TypeError(
            "[XANADU] Event Log requires a valid mount element."
        );
    }

    if (typeof document === "undefined") {
        throw new Error(
            "[XANADU] Event Log requires a browser document."
        );
    }

    let destroyed = false;
    let unsubscribe = null;

    const style = document.createElement("style");
    style.textContent = STYLES;

    const root = document.createElement("section");
    root.className = "xanadu-event-log";
    root.setAttribute("aria-label", title);

    const heading = document.createElement("h3");
    heading.className = "xanadu-event-log__heading";
    heading.textContent = title;

    const messages = document.createElement("div");
    messages.className = "xanadu-event-log__messages";
    messages.setAttribute("role", "log");
    messages.setAttribute("aria-live", "polite");
    messages.setAttribute("aria-relevant", "additions");

    root.append(heading, messages);

    mount.append(style, root);

    /* =====================================================
       MESSAGE RENDERING
       ===================================================== */

    function render(log) {
        if (destroyed) {
            return;
        }

        const entries = Array.isArray(log)
            ? log.slice(-DISPLAY_LIMIT).map(normalizeEntry)
            : [];

        messages.replaceChildren();

        if (entries.length === 0) {
            const empty = document.createElement("div");
            empty.className = "xanadu-event-log__empty";
            empty.textContent = "No recorded events.";
            messages.appendChild(empty);
            return;
        }

        const fragment = document.createDocumentFragment();

        for (const entry of entries) {
            const row = document.createElement("div");
            row.className = "xanadu-event-log__entry";
            row.dataset.type = entry.type;

            const type = document.createElement("span");
            type.className = "xanadu-event-log__type";
            type.textContent = TYPE_LABELS[entry.type];

            const text = document.createElement("span");
            text.className = "xanadu-event-log__text";
            text.textContent = entry.text;

            row.append(type, text);
            fragment.appendChild(row);
        }

        messages.appendChild(fragment);

        messages.scrollTop = messages.scrollHeight;
    }

    /* =====================================================
       GAMEPLAY SUBSCRIPTION
       ===================================================== */

    function handleGameplayUpdate(snapshot) {
        if (destroyed) {
            return;
        }

        render(snapshot?.log);
    }

    render(gameplayAuthority.getState()?.log);

    unsubscribe = gameplayAuthority.subscribe(
        handleGameplayUpdate
    );

    /* =====================================================
       LIFECYCLE
       ===================================================== */

    function destroy() {
        if (destroyed) {
            return;
        }

        destroyed = true;

        if (typeof unsubscribe === "function") {
            unsubscribe();
            unsubscribe = null;
        }

        root.remove();
        style.remove();
    }

    function getStatus() {
        return Object.freeze({
            id: MODULE_ID,
            version: MODULE_VERSION,
            mounted: !destroyed,
            displayedMessages: messages.children.length,
            displayLimit: DISPLAY_LIMIT,
            subscribed: typeof unsubscribe === "function"
        });
    }

    return Object.freeze({
        destroy,
        getStatus
    });
}

/* =========================================================
   MODULE STATUS
   ========================================================= */

function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        displayLimit: DISPLAY_LIMIT,
        messageTypes: MESSAGE_TYPES
    });
}

export {
    createEventLogView,
    getModuleStatus,
    MESSAGE_TYPES,
    TYPE_LABELS
};

export default createEventLogView;
