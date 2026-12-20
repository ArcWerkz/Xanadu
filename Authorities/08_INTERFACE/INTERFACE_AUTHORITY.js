
"use strict";

const AUTHORITY_ID = "INTERFACE";
const AUTHORITY_VERSION = "1.0.0";

const state = {
    status: "uninitialized",
    error: null,
    root: null,
    style: null,
    worldCanvas: null,
    originalCanvasParent: null,
    originalCanvasNextSibling: null,
    activePanel: "STATUS",
    listeners: [],
    commandListeners: [],
    data: {
        player: {
            name: "Onmyoji",
            hp: 10,
            maxHp: 10,
            mp: 5,
            maxMp: 5,
            level: 1,
            gold: 0,
            kills: 0
        },

        doggo: {
            name: "Doggo",
            hp: 8,
            maxHp: 8,
            gp: 0,
            form: 0,
            present: true
        },

        conditions: [],
        equipment: [],
        inventory: [],
        abilities: [],
        session: {
            steps: 0,
            enemiesKilled: 0,
            skillsUsed: 0,
            spellsLearned: 0,
            spellsCast: 0,
            chestsOpened: 0
        },

        log: [
            {
                text: "You enter the tower.",
                type: "system",
                time: Date.now()
            }
        ]
    }
};

const PANELS = [
    "STATUS",
    "BAG",
    "ABILITIES",
    "DOGGO",
    "OCCULT",
    "PURIFICATION",
    "MERCHANT",
    "SESSION"
];

/* =========================================================
   DOM HELPERS
   ========================================================= */

function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
        node.className = className;
    }

    if (text !== undefined && text !== null) {
        node.textContent = String(text);
    }

    return node;
}

function clear(node) {
    while (node.firstChild) {
        node.removeChild(node.firstChild);
    }
}

function makeSection(title) {
    const section = element("section", "xan-section");
    section.appendChild(
        element("h3", "xan-section-title", title)
    );
    return section;
}

function makeStat(label, value, className = "") {
    const item = element(
        "div",
        `xan-stat ${className}`.trim()
    );

    item.appendChild(
        element("span", "xan-stat-label", label)
    );

    item.appendChild(
        element("strong", "xan-stat-value", value)
    );

    return item;
}

function makeList(items, emptyText) {
    const list = element("div", "xan-list");

    if (!Array.isArray(items) || items.length === 0) {
        list.appendChild(
            element("div", "xan-empty", emptyText)
        );
        return list;
    }

    for (const item of items) {
        const row = element("div", "xan-list-item");

        if (typeof item === "string") {
            row.textContent = item;
        } else {
            const name = item.name || item.title || "Unknown";
            const description = item.description || "";

            row.appendChild(
                element("strong", "xan-item-name", name)
            );

            if (description) {
                row.appendChild(
                    element(
                        "span",
                        "xan-item-description",
                        description
                    )
                );
            }

            if (item.quantity !== undefined) {
                row.appendChild(
                    element(
                        "span",
                        "xan-item-quantity",
                        `×${item.quantity}`
                    )
                );
            }
        }

        list.appendChild(row);
    }

    return list;
}

function makeCommand(label, command, disabled = false) {
    const button = element(
        "button",
        "xan-command",
        label
    );

    button.type = "button";
    button.dataset.command = command;
    button.disabled = Boolean(disabled);

    return button;
}

/* =========================================================
   STYLES
   ========================================================= */

function createStyles() {
    const style = element("style");

    style.id = "xanadu-interface-styles";

    style.textContent = `
        #xanadu-interface {
            --xan-bg: #10100f;
            --xan-panel: #191816;
            --xan-panel-alt: #22201c;
            --xan-border: #494238;
            --xan-text: #ded6c5;
            --xan-muted: #9c927f;
            --xan-accent: #c29a54;
            --xan-danger: #b75b50;
            --xan-health: #8c5149;
            --xan-magic: #637d9b;

            position: fixed;
            inset: 0;
            z-index: 1000;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            background: var(--xan-bg);
            color: var(--xan-text);
            font-family: Georgia, "Times New Roman", serif;
            overflow: hidden;
        }

        #xanadu-interface * {
            box-sizing: border-box;
        }

        #xanadu-interface button {
            font: inherit;
        }

        .xan-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding: 10px 18px;
            border-bottom: 1px solid var(--xan-border);
            background: #171613;
        }

        .xan-title {
            margin: 0;
            color: var(--xan-accent);
            font-size: 22px;
            letter-spacing: 5px;
        }

        .xan-version {
            color: var(--xan-muted);
            font-family: monospace;
            font-size: 11px;
        }

        .xan-main {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 310px;
            min-height: 0;
            overflow: hidden;
        }

        .xan-world-column {
            display: grid;
            grid-template-rows: minmax(0, 1fr) 150px;
            min-width: 0;
            min-height: 0;
            border-right: 1px solid var(--xan-border);
        }

        .xan-world-frame {
            position: relative;
            display: flex;
            align-items: stretch;
            justify-content: stretch;
            min-width: 0;
            min-height: 0;
            overflow: hidden;
            background: #080808;
        }

        .xan-world-frame canvas {
            display: block;
            width: 100%;
            height: 100%;
            min-width: 0;
            min-height: 0;
            object-fit: contain;
        }

        .xan-world-empty {
            display: grid;
            place-items: center;
            width: 100%;
            color: var(--xan-muted);
            font-size: 13px;
            letter-spacing: 2px;
        }

        .xan-log {
            display: flex;
            flex-direction: column;
            min-height: 0;
            border-top: 1px solid var(--xan-border);
            background: #141310;
        }

        .xan-log-heading {
            margin: 0;
            padding: 8px 12px;
            color: var(--xan-accent);
            font-size: 12px;
            letter-spacing: 2px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-log-entries {
            flex: 1;
            overflow-y: auto;
            padding: 6px 12px;
            font-family: monospace;
            font-size: 12px;
        }

        .xan-log-entry {
            padding: 3px 0;
            color: var(--xan-muted);
            overflow-wrap: anywhere;
        }

        .xan-log-entry.system {
            color: var(--xan-text);
        }

        .xan-log-entry.combat {
            color: #d18b72;
        }

        .xan-log-entry.reward {
            color: var(--xan-accent);
        }

        .xan-sidebar {
            display: flex;
            flex-direction: column;
            min-height: 0;
            overflow: hidden;
            background: var(--xan-panel);
        }

        .xan-vitals {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            padding: 10px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-vital-card {
            min-width: 0;
            padding: 9px;
            background: var(--xan-panel-alt);
            border: 1px solid var(--xan-border);
        }

        .xan-vital-title {
            margin: 0 0 8px;
            color: var(--xan-accent);
            font-size: 12px;
            letter-spacing: 1px;
        }

        .xan-vital-line {
            display: flex;
            justify-content: space-between;
            gap: 4px;
            margin: 5px 0;
            font-family: monospace;
            font-size: 11px;
        }

        .xan-bar {
            height: 5px;
            margin-top: 4px;
            overflow: hidden;
            background: #080808;
        }

        .xan-bar-fill {
            height: 100%;
            transition: width 120ms linear;
        }

        .xan-hp-fill {
            background: var(--xan-health);
        }

        .xan-mp-fill {
            background: var(--xan-magic);
        }

        .xan-gp-fill {
            background: var(--xan-accent);
        }

        .xan-nav {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 5px;
            padding: 9px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-nav button {
            min-height: 34px;
            padding: 6px 4px;
            color: var(--xan-muted);
            background: #171613;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font-size: 10px;
            letter-spacing: 1px;
        }

        .xan-nav button:hover,
        .xan-nav button.active {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-panel {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding: 12px;
        }

        .xan-panel-title {
            margin: 0 0 12px;
            padding-bottom: 8px;
            color: var(--xan-accent);
            border-bottom: 1px solid var(--xan-border);
            font-size: 16px;
            letter-spacing: 2px;
        }

        .xan-section {
            margin-bottom: 16px;
        }

        .xan-section-title {
            margin: 0 0 8px;
            color: var(--xan-muted);
            font-size: 11px;
            letter-spacing: 2px;
        }

        .xan-stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
        }

        .xan-stat {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            padding: 7px;
            background: var(--xan-panel-alt);
            border: 1px solid #39352e;
            font-size: 12px;
        }

        .xan-stat-label {
            color: var(--xan-muted);
        }

        .xan-stat-value {
            color: var(--xan-text);
            font-family: monospace;
        }

        .xan-list {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .xan-list-item {
            display: flex;
            flex-direction: column;
            gap: 3px;
            padding: 8px;
            background: var(--xan-panel-alt);
            border: 1px solid #39352e;
            font-size: 12px;
        }

        .xan-item-name {
            color: var(--xan-text);
        }

        .xan-item-description,
        .xan-empty {
            color: var(--xan-muted);
            font-size: 11px;
        }

        .xan-item-quantity {
            color: var(--xan-accent);
        }

        .xan-command-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
        }

        .xan-command {
            min-height: 36px;
            padding: 7px;
            color: var(--xan-text);
            background: #24211c;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font-size: 11px;
            letter-spacing: 1px;
        }

        .xan-command:hover:not(:disabled) {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
        }

        .xan-command:disabled {
            opacity: .35;
            cursor: not-allowed;
        }

        .xan-footer {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            padding: 6px 12px;
            color: var(--xan-muted);
            background: #171613;
            border-top: 1px solid var(--xan-border);
            font-family: monospace;
            font-size: 10px;
        }

        @media (max-width: 760px) {
            #xanadu-interface {
                grid-template-rows: auto minmax(0, 1fr) auto;
            }

            .xan-main {
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(220px, 1fr) minmax(240px, 45%);
            }

            .xan-world-column {
                grid-template-rows: minmax(0, 1fr) 85px;
                border-right: 0;
            }

            .xan-sidebar {
                border-top: 1px solid var(--xan-border);
            }

            .xan-vitals {
                padding: 6px;
            }

            .xan-vital-card {
                padding: 6px;
            }

            .xan-nav {
                grid-template-columns: repeat(4, 1fr);
                padding: 6px;
            }

            .xan-nav button {
                min-height: 30px;
                font-size: 9px;
            }

            .xan-panel {
                padding: 8px;
            }

            .xan-title {
                font-size: 17px;
            }
        }
    `;

    return style;
}

/* =========================================================
   INTERFACE STRUCTURE
   ========================================================= */

function createInterface(root) {
    root.id = "xanadu-interface";

    root.innerHTML = `
        <header class="xan-header">
            <h1 class="xan-title">XANADU</h1>
            <span class="xan-version">INTERFACE ${AUTHORITY_VERSION}</span>
        </header>

        <main class="xan-main">
            <section class="xan-world-column">
                <div class="xan-world-frame" data-role="world-frame">
                    <div class="xan-world-empty">
                        WORLD VIEW
                    </div>
                </div>

                <section class="xan-log">
                    <h2 class="xan-log-heading">EVENT LOG</h2>
                    <div
                        class="xan-log-entries"
                        data-role="log"
                        aria-live="polite"
                    ></div>
                </section>
            </section>

            <aside class="xan-sidebar">
                <div class="xan-vitals">
                    <section class="xan-vital-card">
                        <h2 class="xan-vital-title">PLAYER</h2>
                        <div data-role="player-vitals"></div>
                    </section>

                    <section class="xan-vital-card">
                        <h2 class="xan-vital-title">DOGGO</h2>
                        <div data-role="doggo-vitals"></div>
                    </section>
                </div>

                <nav class="xan-nav" data-role="navigation">
                    ${PANELS.map(panel => `
                        <button
                            type="button"
                            data-panel="${panel}"
                        >${panel}</button>
                    `).join("")}
                </nav>

                <section
                    class="xan-panel"
                    data-role="panel"
                    aria-live="polite"
                ></section>
            </aside>
        </main>

        <footer class="xan-footer">
            <span data-role="footer-level">LEVEL 1</span>
            <span data-role="footer-gold">GOLD 0</span>
            <span data-role="footer-location">TOWER</span>
        </footer>
    `;

    return root;
}

/* =========================================================
   WORLD CANVAS
   ========================================================= */

function mountWorldCanvas(canvas) {
    const frame = state.root.querySelector(
        '[data-role="world-frame"]'
    );

    if (!canvas) {
        return false;
    }

    if (!(canvas instanceof HTMLCanvasElement)) {
        throw new TypeError(
            "[XANADU] World mount must be a canvas element."
        );
    }

    if (state.worldCanvas === canvas) {
        return true;
    }

    restoreWorldCanvas();

    state.worldCanvas = canvas;
    state.originalCanvasParent = canvas.parentNode;
    state.originalCanvasNextSibling = canvas.nextSibling;

    clear(frame);
    frame.appendChild(canvas);

    return true;
}

function restoreWorldCanvas() {
    const canvas = state.worldCanvas;

    if (!canvas) {
        return;
    }

    const parent = state.originalCanvasParent;
    const next = state.originalCanvasNextSibling;

    if (parent) {
        if (next && next.parentNode === parent) {
            parent.insertBefore(canvas, next);
        } else {
            parent.appendChild(canvas);
        }
    }

    state.worldCanvas = null;
    state.originalCanvasParent = null;
    state.originalCanvasNextSibling = null;
}

/* =========================================================
   VITALS
   ========================================================= */

function setBar(container, value, maximum, className) {
    const percentage = maximum > 0
        ? Math.max(0, Math.min(100, (value / maximum) * 100))
        : 0;

    const bar = element("div", "xan-bar");
    const fill = element(
        "div",
        `xan-bar-fill ${className}`
    );

    fill.style.width = `${percentage}%`;
    bar.appendChild(fill);
    container.appendChild(bar);
}

function renderVitals() {
    const player = state.data.player;
    const doggo = state.data.doggo;

    const playerContainer = state.root.querySelector(
        '[data-role="player-vitals"]'
    );

    const doggoContainer = state.root.querySelector(
        '[data-role="doggo-vitals"]'
    );

    clear(playerContainer);
    clear(doggoContainer);

    const playerHp = element(
        "div",
        "xan-vital-line",
        ""
    );

    playerHp.appendChild(element("span", "", "HP"));
    playerHp.appendChild(
        element(
            "strong",
            "",
            `${player.hp}/${player.maxHp}`
        )
    );

    playerContainer.appendChild(playerHp);
    setBar(
        playerContainer,
        player.hp,
        player.maxHp,
        "xan-hp-fill"
    );

    const playerMp = element(
        "div",
        "xan-vital-line",
        ""
    );

    playerMp.appendChild(element("span", "", "MP"));
    playerMp.appendChild(
        element(
            "strong",
            "",
            `${player.mp}/${player.maxMp}`
        )
    );

    playerContainer.appendChild(playerMp);
    setBar(
        playerContainer,
        player.mp,
        player.maxMp,
        "xan-mp-fill"
    );

    const doggoHp = element(
        "div",
        "xan-vital-line"
    );

    doggoHp.appendChild(element("span", "", "HP"));
    doggoHp.appendChild(
        element(
            "strong",
            "",
            `${doggo.hp}/${doggo.maxHp}`
        )
    );

    doggoContainer.appendChild(doggoHp);
    setBar(
        doggoContainer,
        doggo.hp,
        doggo.maxHp,
        "xan-hp-fill"
    );

    const doggoGp = element(
        "div",
        "xan-vital-line"
    );

    doggoGp.appendChild(element("span", "", "GP"));
    doggoGp.appendChild(
        element("strong", "", doggo.gp)
    );

    doggoContainer.appendChild(doggoGp);
    setBar(
        doggoContainer,
        doggo.gp,
        100,
        "xan-gp-fill"
    );

    state.root.querySelector(
        '[data-role="footer-level"]'
    ).textContent = `LEVEL ${player.level}`;

    state.root.querySelector(
        '[data-role="footer-gold"]'
    ).textContent = `GOLD ${player.gold}`;
}

/* =========================================================
   PANEL RENDERING
   ========================================================= */

function renderStatus(panel) {
    const player = state.data.player;
    const doggo = state.data.doggo;

    const playerSection = makeSection("PLAYER");
    const playerStats = element("div", "xan-stats-grid");

    playerStats.appendChild(makeStat("HP", `${player.hp}/${player.maxHp}`));
    playerStats.appendChild(makeStat("MP", `${player.mp}/${player.maxMp}`));
    playerStats.appendChild(makeStat("LEVEL", player.level));
    playerStats.appendChild(makeStat("GOLD", player.gold));
    playerStats.appendChild(makeStat("KILLS", player.kills));

    playerSection.appendChild(playerStats);
    panel.appendChild(playerSection);

    const doggoSection = makeSection("DOGGO");
    const doggoStats = element("div", "xan-stats-grid");

    doggoStats.appendChild(makeStat("HP", `${doggo.hp}/${doggo.maxHp}`));
    doggoStats.appendChild(makeStat("GP", doggo.gp));
    doggoStats.appendChild(makeStat("FORM", doggo.form));
    doggoStats.appendChild(
        makeStat("PRESENCE", doggo.present ? "PRESENT" : "VANISHED")
    );

    doggoSection.appendChild(doggoStats);
    panel.appendChild(doggoSection);

    const conditionSection = makeSection("ACTIVE CONDITIONS");
    conditionSection.appendChild(
        makeList(state.data.conditions, "No active conditions.")
    );
    panel.appendChild(conditionSection);

    const equipmentSection = makeSection("EQUIPMENT");
    equipmentSection.appendChild(
        makeList(state.data.equipment, "No equipment recorded.")
    );
    panel.appendChild(equipmentSection);
}

function renderBag(panel) {
    const section = makeSection("BAG");
    section.appendChild(
        makeList(state.data.inventory, "Your bag is empty.")
    );
    panel.appendChild(section);
}

function renderAbilities(panel) {
    const section = makeSection("KNOWN SPELLS");
    section.appendChild(
        makeList(state.data.abilities, "No known spells.")
    );
    panel.appendChild(section);
}

function renderDoggo(panel) {
    const section = makeSection("DOGGO COMMANDS");

    const commands = element("div", "xan-command-grid");

    commands.appendChild(makeCommand("SWIPE", "doggo.swipe"));
    commands.appendChild(makeCommand("GNASH", "doggo.gnash"));
    commands.appendChild(makeCommand("FEED TAROT", "doggo.feedTarot"));
    commands.appendChild(
        makeCommand(
            "CALL",
            "doggo.call",
            state.data.doggo.present
        )
    );

    section.appendChild(commands);
    panel.appendChild(section);

    const info = makeSection("DOGGO STATUS");
    info.appendChild(
        element(
            "div",
            "xan-empty",
            "Doggo is bound to you by pact."
        )
    );
    panel.appendChild(info);
}

function renderOccult(panel) {
    const section = makeSection("OCCULT");

    const commands = element("div", "xan-command-grid");

    commands.appendChild(makeCommand("EMBALM", "occult.embalm"));
    commands.appendChild(makeCommand("CREATE TAROT", "occult.createTarot"));
    commands.appendChild(makeCommand("FUSE TAROTS", "occult.fuseTarots"));

    section.appendChild(commands);
    panel.appendChild(section);
}

function renderPurification(panel) {
    const section = makeSection("PURIFICATION");

    const commands = element("div", "xan-command-grid");

    commands.appendChild(makeCommand("SEAL", "purification.seal"));
    commands.appendChild(makeCommand("OSMOSE", "purification.osmose"));
    commands.appendChild(makeCommand("TRANSMOG", "purification.transmog"));
    commands.appendChild(makeCommand("CALL DOGGO", "purification.callDoggo"));

    section.appendChild(commands);
    panel.appendChild(section);
}

function renderMerchant(panel) {
    const section = makeSection("MERCHANT");

    section.appendChild(
        element(
            "div",
            "xan-empty",
            "No merchant inventory is available yet."
        )
    );

    panel.appendChild(section);
}

function renderSession(panel) {
    const session = state.data.session;
    const section = makeSection("SESSION RECORD");

    const stats = element("div", "xan-stats-grid");

    stats.appendChild(makeStat("STEPS", session.steps));
    stats.appendChild(makeStat("ENEMIES KILLED", session.enemiesKilled));
    stats.appendChild(makeStat("SKILLS USED", session.skillsUsed));
    stats.appendChild(makeStat("SPELLS LEARNED", session.spellsLearned));
    stats.appendChild(makeStat("SPELLS CAST", session.spellsCast));
    stats.appendChild(makeStat("CHESTS OPENED", session.chestsOpened));

    section.appendChild(stats);
    panel.appendChild(section);
}

function renderPanel() {
    const panel = state.root.querySelector(
        '[data-role="panel"]'
    );

    clear(panel);

    panel.appendChild(
        element(
            "h2",
            "xan-panel-title",
            state.activePanel
        )
    );

    switch (state.activePanel) {
        case "STATUS":
            renderStatus(panel);
            break;

        case "BAG":
            renderBag(panel);
            break;

        case "ABILITIES":
            renderAbilities(panel);
            break;

        case "DOGGO":
            renderDoggo(panel);
            break;

        case "OCCULT":
            renderOccult(panel);
            break;

        case "PURIFICATION":
            renderPurification(panel);
            break;

        case "MERCHANT":
            renderMerchant(panel);
            break;

        case "SESSION":
            renderSession(panel);
            break;

        default:
            state.activePanel = "STATUS";
            renderStatus(panel);
            break;
    }

    const buttons = state.root.querySelectorAll(
        "[data-panel]"
    );

    for (const button of buttons) {
        button.classList.toggle(
            "active",
            button.dataset.panel === state.activePanel
        );
    }
}

/* =========================================================
   EVENT LOG
   ========================================================= */

function renderLog() {
    const container = state.root.querySelector(
        '[data-role="log"]'
    );

    clear(container);

    for (const entry of state.data.log.slice(-100)) {
        const row = element(
            "div",
            `xan-log-entry ${entry.type || "system"}`,
            entry.text
        );

        container.appendChild(row);
    }

    container.scrollTop = container.scrollHeight;
}

function addLog(text, type = "system") {
    state.data.log.push({
        text: String(text),
        type,
        time: Date.now()
    });

    if (state.data.log.length > 200) {
        state.data.log.splice(
            0,
            state.data.log.length - 200
        );
    }

    if (state.root) {
        renderLog();
    }
}

/* =========================================================
   COMMAND EVENTS
   ========================================================= */

function emitCommand(command) {
    const detail = {
        command,
        panel: state.activePanel,
        timestamp: Date.now()
    };

    const event = new CustomEvent(
        "xanadu:command",
        {
            detail,
            bubbles: true
        }
    );

    state.root.dispatchEvent(event);

    for (const listener of state.commandListeners) {
        listener(detail);
    }
}

function handleClick(event) {
    const panelButton = event.target.closest("[data-panel]");

    if (panelButton && state.root.contains(panelButton)) {
        state.activePanel = panelButton.dataset.panel;
        renderPanel();
        return;
    }

    const commandButton = event.target.closest("[data-command]");

    if (
        commandButton &&
        state.root.contains(commandButton) &&
        !commandButton.disabled
    ) {
        emitCommand(commandButton.dataset.command);
    }
}

/* =========================================================
   DATA API
   ========================================================= */

function cloneData(value) {
    if (Array.isArray(value)) {
        return value.map(cloneData);
    }

    if (value && typeof value === "object") {
        const result = {};

        for (const [key, item] of Object.entries(value)) {
            result[key] = cloneData(item);
        }

        return result;
    }

    return value;
}

function mergeObject(target, source) {
    for (const [key, value] of Object.entries(source)) {
        if (
            value &&
            typeof value === "object" &&
            !Array.isArray(value) &&
            target[key] &&
            typeof target[key] === "object" &&
            !Array.isArray(target[key])
        ) {
            mergeObject(target[key], value);
        } else {
            target[key] = cloneData(value);
        }
    }

    return target;
}

function setState(nextData = {}) {
    if (!nextData || typeof nextData !== "object") {
        throw new TypeError(
            "[XANADU] Interface state must be an object."
        );
    }

    mergeObject(state.data, nextData);
    render();

    return getState();
}

function patchState(nextData = {}) {
    return setState(nextData);
}

function getState() {
    return cloneData(state.data);
}

function getPanel() {
    return state.activePanel;
}

function setPanel(panel) {
    const normalized = String(panel).toUpperCase();

    if (!PANELS.includes(normalized)) {
        throw new Error(
            `[XANADU] Unknown interface panel: ${panel}`
        );
    }

    state.activePanel = normalized;

    if (state.root) {
        renderPanel();
    }

    return state.activePanel;
}

function onCommand(callback) {
    if (typeof callback !== "function") {
        throw new TypeError(
            "[XANADU] Command listener must be a function."
        );
    }

    state.commandListeners.push(callback);

    return () => {
        const index = state.commandListeners.indexOf(callback);

        if (index !== -1) {
            state.commandListeners.splice(index, 1);
        }
    };
}

/* =========================================================
   RENDER
   ========================================================= */

function render() {
    if (!state.root) {
        return;
    }

    renderVitals();
    renderPanel();
    renderLog();
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return state.root;
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        const existingMount =
            context.mounts?.interface ||
            context.mount ||
            document.getElementById("interface-root");

        const root = existingMount || element("div");

        if (!existingMount) {
            document.body.appendChild(root);
        }

        state.root = root;

        state.style = createStyles();
        document.head.appendChild(state.style);

        createInterface(root);

        const canvas =
            context.mounts?.world ||
            context.worldCanvas ||
            document.getElementById("world-canvas");

        if (canvas) {
            mountWorldCanvas(canvas);
        }

        const clickHandler = event => handleClick(event);

        root.addEventListener("click", clickHandler);

        state.listeners.push({
            target: root,
            type: "click",
            handler: clickHandler
        });

        state.status = "initialized";
        state.error = null;

        render();

        console.info(
            "[XANADU] Interface Authority initialized."
        );

        return root;

    } catch (error) {
        state.status = "failed";
        state.error = error;

        if (state.style?.parentNode) {
            state.style.parentNode.removeChild(state.style);
        }

        state.style = null;
        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") {
        return state.root;
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Interface Authority: ${state.status}`
        );
    }

    render();

    state.status = "started";

    console.info(
        "[XANADU] Interface Authority started."
    );

    return state.root;
}

/* =========================================================
   STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,
        ready:
            state.status === "initialized" ||
            state.status === "started",
        activePanel: state.activePanel,
        worldCanvasMounted: Boolean(state.worldCanvas),
        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    for (const listener of state.listeners) {
        listener.target.removeEventListener(
            listener.type,
            listener.handler
        );
    }

    state.listeners.length = 0;
    state.commandListeners.length = 0;

    restoreWorldCanvas();

    if (state.style?.parentNode) {
        state.style.parentNode.removeChild(state.style);
    }

    if (state.root?.parentNode) {
        state.root.parentNode.removeChild(state.root);
    }

    state.root = null;
    state.style = null;
    state.activePanel = "STATUS";
    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] Interface Authority shut down."
    );
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const INTERFACE_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,
    getStatus,
    shutdown,

    render,
    setState,
    patchState,
    getState,
    addLog,

    setPanel,
    getPanel,

    mountWorldCanvas,
    onCommand
});

export {
    initialize,
    start,
    getStatus,
    shutdown,

    render,
    setState,
    patchState,
    getState,
    addLog,

    setPanel,
    getPanel,

    mountWorldCanvas,
    onCommand
};

export default INTERFACE_AUTHORITY;
