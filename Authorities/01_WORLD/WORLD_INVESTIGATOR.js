import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const PANEL_ID = "xanadu-world-investigator";
const STYLE_ID = "xanadu-world-investigator-style";

function safeJson(value, limit = 12000) {
    const seen = new WeakSet();
    let result;
    try {
        result = JSON.stringify(value, (key, item) => {
            if (typeof item === "function") return "[Function]";
            if (item && typeof item === "object") {
                if (seen.has(item)) return "[Circular]";
                seen.add(item);
            }
            return item;
        }, 2);
    } catch (error) { result = String(error?.message || error); }
    return result && result.length > limit ? result.slice(0, limit) + "\n… truncated" : (result || "null");
}

function objectPath(object) {
    const path = [];
    for (let node = object; node && node.name !== "XANADU_WORLD_ROOT"; node = node.parent) path.unshift(node.name || node.type || "Object3D");
    return path;
}

function objectSummary(object) {
    const position = object.getWorldPosition(new THREE.Vector3());
    const rotation = object.rotation, scale = object.scale;
    return {
        id: object.userData?.xanaduObservationId || object.userData?.id || object.name || "(unnamed object)",
        name: object.name || "(unnamed)", objectType: object.type, isMesh: Boolean(object.isMesh),
        visible: object.visible !== false, uuid: object.uuid,
        worldPosition: { x: +position.x.toFixed(4), y: +position.y.toFixed(4), z: +position.z.toFixed(4) },
        localPosition: { x: +object.position.x.toFixed(4), y: +object.position.y.toFixed(4), z: +object.position.z.toFixed(4) },
        rotationRadians: { x: +rotation.x.toFixed(4), y: +rotation.y.toFixed(4), z: +rotation.z.toFixed(4) },
        scale: { x: +scale.x.toFixed(4), y: +scale.y.toFixed(4), z: +scale.z.toFixed(4) },
        material: object.material ? (Array.isArray(object.material) ? object.material.map(item => item?.type) : object.material.type) : null,
        geometry: object.geometry?.type || null, userData: object.userData || {}
    };
}

function semanticObject(mesh, root) {
    let candidate = mesh;
    for (let node = mesh; node && node !== root; node = node.parent) {
        if (node.name && !node.name.startsWith("XANADU_")) candidate = node;
        if (node.userData?.xanaduObservationId || node.userData?.id || node.userData?.transitionId) return node;
    }
    return candidate;
}

function collectMapMapConnections(mapMap, objectId, objectName) {
    if (!mapMap || typeof mapMap !== "object") return [];
    const matches = [], visited = new WeakSet();
    let inspected = 0;
    function walk(value, path) {
        if (!value || typeof value !== "object" || visited.has(value) || inspected >= 2500) return;
        visited.add(value); inspected++;
        if (Array.isArray(value)) {
            value.forEach((item, index) => walk(item, path + "[" + index + "]"));
            return;
        }
        const keys = Object.keys(value);
        const explicitId = value.id || value.objectId || value.targetId || value.sourceId;
        const hasConnection = keys.some(key => /event|script|trigger|portal|interaction|action|connection|destination|target/i.test(key));
        if (hasConnection && (explicitId === objectId || explicitId === objectName || keys.some(key => value[key] === objectId || value[key] === objectName))) {
            matches.push({ path, record: value });
        }
        for (const key of keys) walk(value[key], path ? path + "." + key : key);
    }
    walk(mapMap, "mapMap");
    return matches.slice(0, 80);
}

function createPanel() {
    const existing = document.getElementById(PANEL_ID);
    if (existing) return existing;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = "#xanadu-world-investigator-toggle{position:fixed;z-index:99999;right:12px;bottom:12px;background:#171a1d;color:#e8dfc9;border:1px solid #75694f;padding:8px 11px;font:11px ui-monospace,monospace;letter-spacing:.08em;cursor:pointer}#xanadu-world-investigator{position:fixed;z-index:100000;right:12px;top:12px;width:min(760px,calc(100vw - 24px));max-height:min(72vh,760px);display:none;flex-direction:column;background:rgba(9,12,16,.97);color:#e9e7df;border:1px solid #6c6556;box-shadow:0 12px 44px #000b;font:12px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}#xanadu-world-investigator.active{display:flex}#xanadu-world-investigator header{display:flex;align-items:center;gap:12px;padding:9px 12px;border-bottom:1px solid #49443a;background:#171a1d}#xanadu-world-investigator header strong{font-size:13px;letter-spacing:.08em}#xanadu-world-investigator header span{color:#aaa;flex:1}#xanadu-world-investigator button{background:#292b2b;color:#eee;border:1px solid #746b5b;padding:5px 9px;cursor:pointer}#xanadu-world-investigator .wi-tabs{display:flex;gap:5px;padding:7px 10px;border-bottom:1px solid #49443a}#xanadu-world-investigator .wi-tabs button.active{border-color:#d4b878;color:#f1d28d}#xanadu-world-investigator .wi-grid{display:grid;grid-template-columns:1fr 1fr;min-height:220px;overflow:auto}#xanadu-world-investigator [hidden]{display:none!important}#xanadu-world-investigator .wi-asset{display:block;width:100%;text-align:left;margin:3px 0}#xanadu-world-investigator .wi-asset small{display:block;color:#aaa}#xanadu-world-investigator section{padding:10px;min-width:0;overflow:auto;max-height:calc(72vh - 42px)}#xanadu-world-investigator section+section{border-left:1px solid #49443a}#xanadu-world-investigator h3{font-size:11px;color:#d4b878;letter-spacing:.1em;margin:0 0 8px;text-transform:uppercase}#xanadu-world-investigator pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;color:#d5d8da}@media(max-width:620px){#xanadu-world-investigator{left:8px;right:8px;top:8px;width:auto;max-height:78vh}#xanadu-world-investigator .wi-grid{grid-template-columns:1fr}#xanadu-world-investigator section+section{border-left:0;border-top:1px solid #49443a}#xanadu-world-investigator .wi-tabs{flex-wrap:wrap}}";
    document.head.appendChild(style);
    const panel = document.createElement("aside");
    panel.id = PANEL_ID;
    panel.innerHTML = '<header><strong>XANADU DEVELOPER WORKBENCH</strong><span id="xanadu-wi-status">Inactive · F8 to toggle</span><button type="button" id="xanadu-wi-close">Close</button></header><nav class="wi-tabs"><button type="button" data-tab="inspect" class="active">World Investigator</button><button type="button" data-tab="assets">Asset Manager</button><button type="button" data-tab="tasks">Task Monitor</button></nav><div class="wi-grid" data-view="inspect"><section><h3>Selected object · metadata and game state</h3><pre id="xanadu-wi-object">Click a world object while the investigator is active.</pre></section><section><h3>World relationships · scripted connections</h3><pre id="xanadu-wi-relations">No object selected.</pre></section></div><div class="wi-grid" data-view="assets" hidden><section><h3>Registered runtime assets</h3><div id="xanadu-wi-assets"></div></section><section><h3>Asset details · source and structure</h3><pre id="xanadu-wi-asset-detail">Select an asset.</pre></section></div><div class="wi-grid" data-view="tasks" hidden><section><h3>Runtime activity</h3><pre id="xanadu-wi-tasks">Runtime status unavailable.</pre></section><section><h3>Persistence and render pipeline</h3><pre id="xanadu-wi-pipeline">Subsystem status unavailable.</pre></section></div>';
    document.body.appendChild(panel);
    const toggle = document.createElement("button");
    toggle.id = "xanadu-world-investigator-toggle";
    toggle.type = "button";
    toggle.textContent = "WORLD DEBUG · F8";
    document.body.appendChild(toggle);
    panel.querySelector("#xanadu-wi-close").addEventListener("click", () => panel.dispatchEvent(new CustomEvent("xanadu-investigator-close")));
    return panel;
}

export function installWorldInvestigator({ worldAuthority, gameStateAuthority = null, battleAuthority = null, runtime = null, geometryAuthority = null, renderingAuthority = null, canvas = document.getElementById("world-canvas") } = {}) {
    if (!worldAuthority || typeof worldAuthority.getWorld !== "function") throw new TypeError("[XANADU] World Investigator requires World Authority.");
    if (!canvas) throw new Error("[XANADU] World Investigator could not find the world canvas.");
    const panel = createPanel(), toggle = document.getElementById("xanadu-world-investigator-toggle"), status = panel.querySelector("#xanadu-wi-status");
    const objectView = panel.querySelector("#xanadu-wi-object"), relationView = panel.querySelector("#xanadu-wi-relations");
    const assetList = panel.querySelector("#xanadu-wi-assets"), assetDetail = panel.querySelector("#xanadu-wi-asset-detail");
    const taskView = panel.querySelector("#xanadu-wi-tasks"), pipelineView = panel.querySelector("#xanadu-wi-pipeline");
    let activeTab = "inspect";
    let active = false, highlight = null, selected = null;

    function clearHighlight() {
        if (highlight?.parent) highlight.parent.remove(highlight);
        highlight?.geometry?.dispose?.(); highlight?.material?.dispose?.(); highlight = null;
    }
    function relationshipData(object, summary, instance) {
        const parentChain = [];
        for (let node = object.parent; node && node.name !== "XANADU_WORLD_ROOT"; node = node.parent) parentChain.push({ name: node.name || "(unnamed)", type: node.type, uuid: node.uuid });
        const children = object.children.slice(0, 80).map(child => ({ name: child.name || "(unnamed)", type: child.type, uuid: child.uuid, visible: child.visible !== false }));
        const userData = object.userData || {};
        const eventKeys = Object.keys(userData).filter(key => /event|script|trigger|transition|zone|portal|interaction|action|target|connection/i.test(key));
        const observationId = userData.xanaduObservationId || summary.id;
        const observation = typeof instance.getObservationTarget === "function" ? instance.getObservationTarget(observationId) : null;
        const targets = typeof instance.getObservationTargets === "function"
            ? instance.getObservationTargets().filter(item => item.id === observationId || (item.x === Math.floor(summary.worldPosition.x) && item.z === Math.floor(summary.worldPosition.z))) : [];
        const mapData = worldAuthority.getMapData?.() || null;
        const x = Math.floor(summary.worldPosition.x), z = Math.floor(summary.worldPosition.z);
        const placements = Array.isArray(mapData?.placements) ? mapData.placements.filter(item => item.x === x && item.z === z) : [];
        const transitions = Array.isArray(mapData?.transitions) ? mapData.transitions.filter(item => (item.x === x && item.z === z) || (item.x2 === x && item.z2 === z)) : [];
        return {
            objectTreePath: objectPath(object), parentChain, directChildren: children,
            observationTarget: observation, nearbyRegisteredTargets: targets,
            authoredPlacementsAtObjectTile: placements, authoredTransitionsAtObjectTile: transitions,
            scriptedOrInteractionFields: Object.fromEntries(eventKeys.map(key => [key, userData[key]])),
            mapMapZoneMetadata: userData.mapMapEventType ? { eventType: userData.mapMapEventType } : null,
            mapMapExplicitConnections: collectMapMapConnections(mapData?.mapMap, observationId, object.name),
            relationshipCoverage: "Parent/child and explicit metadata links are shown. Connections not represented in runtime object metadata or current map data are not inferred."
        };
    }
    function inspectMaterial(material) {
        if (!material) return null;
        const color = material.color?.getHexString?.() || null;
        const map = material.map || null;
        return {
            type: material.type, name: material.name || null, uuid: material.uuid,
            color: color ? "#" + color : null, opacity: material.opacity,
            transparent: material.transparent, visible: material.visible,
            side: material.side, roughness: material.roughness, metalness: material.metalness,
            emissive: material.emissive?.getHexString?.() || null,
            texture: map ? { name: map.name || null, uuid: map.uuid, image: map.image ? { width: map.image.width || null, height: map.image.height || null } : null, wrapS: map.wrapS, wrapT: map.wrapT } : null
        };
    }
    function inspectGeometry(geometry) {
        if (!geometry) return null;
        return {
            type: geometry.type, uuid: geometry.uuid,
            vertexCount: geometry.attributes?.position?.count ?? null,
            indexCount: geometry.index?.count ?? null,
            attributes: Object.fromEntries(Object.entries(geometry.attributes || {}).map(([name, attribute]) => [name, { itemSize: attribute.itemSize, count: attribute.count }])),
            groups: geometry.groups?.length ?? 0,
            boundingBox: geometry.boundingBox ? { min: geometry.boundingBox.min.toArray(), max: geometry.boundingBox.max.toArray() } : null
        };
    }
    function selectObject(object, instance) {
        clearHighlight(); selected = object;
        const summary = objectSummary(object), bounds = new THREE.Box3().setFromObject(object);
        summary.gameStateSnapshot = gameStateAuthority?.getState?.() || null;
        summary.battleStateSnapshot = battleAuthority?.getState?.() || null;
        summary.artInspection = {
            geometry: inspectGeometry(object.geometry),
            materials: (Array.isArray(object.material) ? object.material : object.material ? [object.material] : []).map(inspectMaterial),
            render: { renderOrder: object.renderOrder, frustumCulled: object.frustumCulled, castShadow: object.castShadow, receiveShadow: object.receiveShadow }
        };
        if (!bounds.isEmpty()) {
            highlight = new THREE.Box3Helper(bounds, 0xe6b85c);
            highlight.userData.xanaduInvestigatorHelper = true;
            highlight.material.transparent = true; highlight.material.opacity = 0.95;
            highlight.material.depthTest = false; highlight.material.depthWrite = false; highlight.renderOrder = 10000;
            instance.getWorldRoot().add(highlight);
        }
        objectView.textContent = safeJson(summary);
        relationView.textContent = safeJson(relationshipData(object, summary, instance));
        status.textContent = "Selected · " + summary.id;
    }
    
    function assetRecords() {
        const keys = ["mapLedger", "mapCatalogue", "worldMap", "xmapArchives"];
        const records = keys.map(key => {
            let value = null, error = null;
            try { value = runtime?.getAsset?.(key) ?? null; } catch (e) { error = e.message; }
            if (value == null) return { key, value: null, error: error || "Not registered" };
            const summary = value instanceof Map
                ? { type: "Map", entries: value.size, keys: [...value.keys()].slice(0, 80) }
                : Array.isArray(value) ? { type: "Array", entries: value.length }
                : { type: typeof value, keys: value && typeof value === "object" ? Object.keys(value).slice(0, 100) : [] };
            if (key === "mapLedger") Object.assign(summary, { maps: value.maps || [], dungeons: value.dungeons || [], sourceRef: value.sourceRef || null });
            if (key === "worldMap") Object.assign(summary, { id: value.id, format: value.format, width: value.width, height: value.height, tiles: value.tiles?.length, placements: value.placements?.length, transitions: value.transitions?.length, sourceUrl: value.sourceUrl || value.bmpSource || null });
            return { key, value, summary };
        });
        let materialAuthority = null;
        try { materialAuthority = geometryAuthority?.getMaterialAuthority?.() || geometryAuthority?.getSystems?.().materialAuthority || null; } catch {}
        const materialStatus = materialAuthority?.getStatus?.() || null;
        const materialProfiles = materialAuthority?.getProfiles?.() || [];
        records.push({ key: "materialProfiles", summary: { type: "Material Authority registry", count: materialProfiles.length, profiles: materialProfiles.map(profile => ({ id: profile.id, name: profile.name, category: profile.category })) , status: materialStatus } });
        return records;
    }
    function refreshAssets() {
        assetList.replaceChildren();
        for (const record of assetRecords()) {
            const button = document.createElement("button");
            button.type = "button"; button.className = "wi-asset";
            button.textContent = record.key;
            const small = document.createElement("small");
            small.textContent = record.error || (record.summary.type + (record.summary.entries != null ? " · " + record.summary.entries + " entries" : ""));
            button.appendChild(small);
            button.addEventListener("click", () => {
                assetDetail.textContent = safeJson(record.error ? { asset: record.key, status: record.error } : record.summary);
            });
            assetList.appendChild(button);
        }
    }
    function refreshTasks() {
        const worldState = worldAuthority.getState?.() || null;
        const renderStatus = renderingAuthority?.getStatus?.() || null;
        const renderApplication = renderingAuthority?.getMaterialApplication?.() || null;
        const gameplayStatus = gameStateAuthority?.getStatus?.() || null;
        const battleState = battleAuthority?.getState?.() || null;
        taskView.textContent = safeJson({
            note: "This monitor reports real subsystem state. The runtime does not currently expose a general-purpose job queue, so no synthetic task queue is shown.",
            world: worldState ? { mapId: worldState.mapId, runtimeRecords: worldState.runtimeRecords?.length ?? null, fieldObjects: worldState.fieldObjects?.length ?? null } : null,
            gameplay: gameplayStatus,
            battle: battleState ? { phase: battleState.phase, turn: battleState.turn ?? null } : null,
            render: renderStatus ? { status: renderStatus.status, ready: renderStatus.ready, error: renderStatus.error } : null
        });
        pipelineView.textContent = safeJson({
            materialApplication: renderApplication,
            gameplayPersistence: window.XANADU_GAMEPLAY_PERSISTENCE?.getStatus?.() || null,
            runtimePersistence: window.XANADU_RUNTIME_PERSISTENCE?.getStatus?.() || null,
            worldPersistence: window.XANADU_WORLD_PERSISTENCE?.getStatus?.() || null,
            interfacePersistence: window.XANADU_INTERACT_UIUX_PERSISTENCE?.getStatus?.() || null
        });
    }
    function setTab(tab) {
        activeTab = tab;
        for (const view of panel.querySelectorAll("[data-view]")) view.hidden = view.dataset.view !== tab;
        for (const button of panel.querySelectorAll("[data-tab]")) button.classList.toggle("active", button.dataset.tab === tab);
        if (tab === "assets") refreshAssets();
        if (tab === "tasks") refreshTasks();
    }
    panel.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => setTab(button.dataset.tab)));

    function pick(event) {
        if (!active || event.button !== 0) return;
        const instance = worldAuthority.getWorld();
        if (!instance?.scene || !instance?.camera || !instance?.renderer) { status.textContent = "World Instance unavailable."; return; }
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const pointer = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(pointer, instance.camera);
        const root = instance.getWorldRoot();
        const hit = raycaster.intersectObjects(root.children, true).find(item => item.object?.visible !== false && !item.object?.userData?.xanaduInvestigatorHelper);
        event.preventDefault(); event.stopImmediatePropagation();
        if (!hit) {
            selected = null; clearHighlight();
            objectView.textContent = "No world object was hit at this screen position.";
            relationView.textContent = "No object selected."; status.textContent = "No object selected."; return;
        }
        selectObject(semanticObject(hit.object, root), instance);
    }
    function setActive(value) {
        active = Boolean(value); panel.classList.toggle("active", active);
        status.textContent = active ? "Active · " + activeTab : "Inactive · F8 to toggle";
        if (!active) clearHighlight();
    }
    const blockWorldClick = event => { if (active && event.button === 0) { event.preventDefault(); event.stopImmediatePropagation(); } };
    const keyHandler = event => { if (event.key === "F8" && !event.repeat) { event.preventDefault(); setActive(!active); } };
    const closeHandler = () => setActive(false);
    const toggleHandler = () => setActive(!active);
    canvas.addEventListener("pointerdown", pick, true);
    canvas.addEventListener("click", blockWorldClick, true);
    window.addEventListener("keydown", keyHandler);
    panel.addEventListener("xanadu-investigator-close", closeHandler);
    toggle.addEventListener("click", toggleHandler);
    const api = Object.freeze({
        activate: () => setActive(true), deactivate: () => setActive(false), toggle: () => setActive(!active), setTab, refresh: () => { if (activeTab === "assets") refreshAssets(); if (activeTab === "tasks") refreshTasks(); },
        getStatus: () => Object.freeze({ active, selectedId: selected?.userData?.xanaduObservationId || selected?.name || null }),
        shutdown() {
            setActive(false); clearHighlight(); canvas.removeEventListener("pointerdown", pick, true); canvas.removeEventListener("click", blockWorldClick, true);
            window.removeEventListener("keydown", keyHandler); panel.removeEventListener("xanadu-investigator-close", closeHandler);
            panel.remove(); toggle.removeEventListener("click", toggleHandler); toggle.remove(); document.getElementById(STYLE_ID)?.remove();
        }
    });
    if (typeof window !== "undefined") window.XANADU_WORLD_INVESTIGATOR = api;
    return api;
}
export default installWorldInvestigator;
