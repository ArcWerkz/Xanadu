import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = resolve(process.cwd());
const mime = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html" };
const server = createServer(async (request, response) => {
    try {
        const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
        if (pathname === "/") {
            response.writeHead(200, { "content-type": "text/html" });
            response.end("<!doctype html><html><head></head><body><main id='interface-root'></main></body></html>");
            return;
        }
        const file = resolve(root, "." + pathname);
        if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
        response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
        response.end(await readFile(file));
    } catch {
        if (!response.headersSent) response.writeHead(404);
        response.end("Not found");
    }
});
await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
let browser;
try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:" + server.address().port + "/");
    const result = await page.evaluate(async () => {
        const { default: gameplay } = await import("/Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js");
        const { default: interfaceAuthority } = await import("/Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js");
        gameplay.initialize();
        gameplay.addLog("Battle-only test entry.", "combat");
        gameplay.addLog("Map-only test entry.", "exploration");
        const gameplayAdapter = {
            getState: () => gameplay.getState(),
            updateState: value => gameplay.updateState(value),
            addLog: (...args) => gameplay.addLog(...args),
            subscribe: callback => gameplay.subscribe(callback)
        };
        let highlighted = null;
        const worldState = {
            mapId: "logbook-test-map",
            fieldObjects: [{ id: "door-1", kind: "door", x: 3, z: 4 }],
            runtimeRecords: [{ key: "door-state", value: { opened: false } }]
        };
        const world = {
            getObjectReference: id => id === "door-1" ? { id, type: "door", label: "False Door" } : null,
            highlightObject: id => { highlighted = id; return id === "door-1"; },
            beginEyeLook: () => true,
            registerObservationTarget: () => true,
            removeObservationTarget: () => true,
            setEyeLookOffset: () => true,
            releaseEyeLook: () => true,
            getEyeLookState: () => ({ active: false }),
            getEyeObservation: () => ({ available: false }),
            getState: () => structuredClone(worldState),
            getMapData: () => null,
            getPlayerState: () => null
        };
        const battle = {
            getState: () => ({ phase: "idle", participants: [] }),
            subscribe: () => () => {}
        };
        const runtime = {
            getAuthority: id => id === "world" ? world : id === "gameplay" ? gameplayAdapter : id === "battle" ? battle : null
        };
        const runtimeLogs = {
            Runtime_Talk: [{ eventId: "talk-1", segment: "Runtime_Talk", eventType: "talk.encounter.started", timestamp: 1000, result: { worldReferences: [{ id: "door-1", label: "False Door" }] } }],
            Runtime_Inspect: [{ eventId: "inspect-1", segment: "Runtime_Inspect", eventType: "inspect.world.result", timestamp: 2000, result: { success: true } }],
            Runtime_Notification_Party: [
                { eventId: "party-1", segment: "Runtime_Notification_Party", eventType: "party.dog.feed", timestamp: 3000, result: { gpAward: 1 } },
                { eventId: "notification-1", segment: "Runtime_Notification_Party", eventType: "inventory.changed", timestamp: 3500, result: { operation: "commit" } }
            ]
        };
        window.XANADU_RUNTIME = runtime;
        window.XANADU_RUNTIME_PERSISTENCE = {
            getSegmentLog: async segment => structuredClone(runtimeLogs[segment])
        };
        window.XANADU_INTERACT_UIUX_PERSISTENCE = {
            getStatus: () => ({ enabled: true, active: true }),
            getLatestEvent: () => ({ eventId: "uiux-latest" }),
            getEvents: async () => [{ eventId: "uiux-1", reason: "panel-changed", source: ["INTERFACE"], createdAt: 4000 }]
        };
        const mount = document.getElementById("interface-root");
        interfaceAuthority.initialize({ runtime, mounts: { interface: mount } });
        interfaceAuthority.start();
        interfaceAuthority.setRuntimeLogs(runtimeLogs);
        interfaceAuthority.setWorldLogSnapshot(worldState);
        const root = mount.querySelector("#xanadu-interface");
        root.querySelector("[data-logbook-toggle]").click();
        if (root.querySelector('[data-role="logbook"]').hidden) throw new Error("Log Book did not open.");
        if (root.querySelectorAll("[data-logbook-tab]").length !== 6) throw new Error("Log Book main tabs are incomplete.");
        if (root.querySelectorAll("[data-runtime-segment]").length !== 2) throw new Error("Runtime subtabs are incomplete.");
        if (root.querySelectorAll("[data-battle-log-tab]").length !== 3) throw new Error("Battle subtabs are incomplete.");
        const objectLink = root.querySelector("[data-world-object-reference='door-1']");
        if (!objectLink || !objectLink.textContent.includes("False Door")) throw new Error("Runtime World object reference did not render as an inline link.");
        objectLink.click();
        if (highlighted !== "door-1") throw new Error("World highlight action was not delegated.");
        root.querySelector("[data-logbook-tab='Battle']").click();
        let logContent = root.querySelector('[data-role="logbook-content"]');
        if (!logContent.textContent.includes("Battle-only test entry.") || logContent.textContent.includes("Map-only test entry.")) throw new Error("Battle tab did not isolate combat records.");
        root.querySelector("[data-battle-log-tab='Party']").click();
        logContent = root.querySelector('[data-role="logbook-content"]');
        if (!logContent.textContent.includes("party dog feed") || logContent.textContent.includes("inventory changed")) throw new Error("Battle Party tab did not isolate player/companion events.");
        root.querySelector("[data-battle-log-tab='Notifications']").click();
        logContent = root.querySelector('[data-role="logbook-content"]');
        if (!logContent.textContent.includes("inventory changed") || logContent.textContent.includes("party dog feed")) throw new Error("Battle Notifications tab did not isolate non-party events.");
        root.querySelector("[data-battle-log-tab='Battle']").click();
        root.querySelector("[data-logbook-tab='Map']").click();
        logContent = root.querySelector('[data-role="logbook-content"]');
        if (!logContent.textContent.includes("Map-only test entry.") || logContent.textContent.includes("Battle-only test entry.")) throw new Error("Map tab did not isolate non-combat records.");
        const speed = root.querySelector("[data-message-speed]");
        speed.value = "1.5";
        speed.dispatchEvent(new Event("input", { bubbles: true }));
        if (interfaceAuthority.getPersistenceState().messageSpeed !== 1.5) throw new Error("Gameplay message speed was not retained in UI/UX state.");
        root.querySelector("[data-logbook-tab='World']").click();
        const worldContent = root.querySelector('[data-role="logbook-content"]');
        if (!worldContent.textContent.includes("False Door")) throw new Error("World-owned field-object label was not rendered: " + worldContent.textContent);
        if (!worldContent.querySelector("[data-world-object-reference='door-1']")) throw new Error("World-owned field-object link was not rendered: " + worldContent.textContent);
        root.querySelector("[data-logbook-tab='Diagnostics']").click();
        if (!root.querySelector("[data-diagnostics-capture]") || !root.querySelector("[data-diagnostics-download]") || !root.querySelector("[data-diagnostics-refresh]")) throw new Error("Diagnostics controls are incomplete.");
        root.querySelector("[data-diagnostics-capture]").click();
        if (!root.querySelector("[data-diagnostics-live-fps]")) throw new Error("FPS capture did not add its live readout beside Log Book.");
        root.querySelector("[data-diagnostics-capture]").click();
        if (root.querySelector("[data-diagnostics-live-fps]")) throw new Error("FPS capture did not stop cleanly.");
        const sessionStepsBeforeDiagnosticsRefresh = gameplay.getState().session.steps;
        root.querySelector("[data-diagnostics-refresh]").click();
        await new Promise(resolve => setTimeout(resolve, 20));
        if (gameplay.getState().session.steps !== sessionStepsBeforeDiagnosticsRefresh) throw new Error("Refresh Logs changed Gameplay session state.");
        if (!root.querySelector("[data-logbook-tab='Diagnostics']").classList.contains("active")) throw new Error("Refresh Logs did not return to Diagnostics.");
        root.querySelector("[data-logbook-tab='UI/UX']").click();
        await new Promise(resolve => setTimeout(resolve, 20));
        if (!root.querySelector('[data-role="logbook-content"]').textContent.includes("panel-changed")) throw new Error("UI/UX persistence event history was not rendered.");
        const refresh = root.querySelector("[data-logbook-refresh]");
        if (!refresh) throw new Error("Refresh UI control is missing.");
        const beforeSessionSteps = gameplay.getState().session.steps;
        const beforeLocation = window.location.href;
        runtimeLogs.Runtime_Talk.push({ eventId: "talk-refreshed", segment: "Runtime_Talk", eventType: "talk.updated", timestamp: 5000, result: { refreshed: true } });
        refresh.click();
        await new Promise(resolve => setTimeout(resolve, 50));
        if (!root.querySelector('[data-role="logbook-content"]').textContent.includes("panel-changed")) throw new Error("Refresh UI did not rebuild the live Log Book view.");
        root.querySelector("[data-logbook-tab='Runtime']").click();
        if (!root.querySelector('[data-role="logbook-content"]').textContent.includes("talk updated")) throw new Error("Refresh UI did not reread the latest Runtime segment.");
        if (gameplay.getState().session.steps !== beforeSessionSteps || window.location.href !== beforeLocation) throw new Error("Refresh UI changed the live session or reloaded the page.");
        const persistedSpeed = interfaceAuthority.getPersistenceState().messageSpeed;
        interfaceAuthority.shutdown();
        gameplay.shutdown();
        return { opened: true, mainTabs: 6, runtimeSegments: 3, worldLinkDelegated: true, messageSpeed: persistedSpeed, uiuxHistoryRendered: true, refreshUiAvailable: true };
    });
    assert.equal(result.opened, true);
    assert.equal(result.mainTabs, 4);
    assert.equal(result.runtimeSegments, 3);
    assert.equal(result.worldLinkDelegated, true);
    assert.equal(result.messageSpeed, 1.5);
    assert.equal(result.uiuxHistoryRendered, true);
    assert.equal(result.refreshUiAvailable, true);
    console.log("Browser Log Book integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
