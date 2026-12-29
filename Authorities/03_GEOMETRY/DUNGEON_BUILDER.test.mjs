"use strict";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { parseMapObjectData } from "./DUNGEON_BUILDER.js";

test("Stalker Spawn Marker is the single centered marker that drives footprints", () => {
    const sidecar = {
        format: "XANADU_DUNGEON_OBJECTS_V1",
        width: 3,
        height: 3,
        placements: [{
            x: 1,
            z: 1,
            slot: "center",
            direction: null,
            type: "stalkerSpawnMarker"
        }]
    };
    const mapTiles = [{ x: 1, z: 1, terrain: "room" }];
    const parsed = parseMapObjectData(sidecar, 3, 3, mapTiles);
    assert.equal(parsed.placements.length, 1);
    assert.equal(parsed.placements[0].type, "stalkerSpawnMarker");
    assert.equal(parsed.placements[0].slot, "center");
});

test("Stalker Spawn Marker cannot be placed in an Obelisk Safe Room", () => {
    const sidecar = {
        format: "XANADU_DUNGEON_OBJECTS_V1",
        width: 3,
        height: 3,
        placements: [{
            x: 1,
            z: 1,
            slot: "center",
            direction: null,
            type: "stalkerSpawnMarker"
        }]
    };
    const mapTiles = [{ x: 1, z: 1, terrain: "safeRoom" }];
    assert.throws(
        () => parseMapObjectData(sidecar, 3, 3, mapTiles),
        /ordinary room terrain/
    );
});

test("test-002 uses the Stalker Spawn Marker, not a separate footprint marker", async () => {
    const raw = await readFile(new URL("./MAPS/test-002.objects.json", import.meta.url), "utf8");
    const sidecar = JSON.parse(raw);
    const parsed = parseMapObjectData(sidecar, sidecar.width, sidecar.height);
    assert.equal(parsed.placements.filter(item => item.type === "stalkerSpawnMarker").length, 1);
    assert.equal(parsed.placements.some(item => item.type === "stalkerFootstepsMarker"), false);
});
