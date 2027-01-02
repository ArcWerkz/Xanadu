
"use strict";

const DUNGEON_BUILDER_VERSION = "1.7.19";
const VOID_MATERIAL_IDS = new Set(["black", "sky", "earth", "stone", "blood"]);

function normalizeVoidSettings(settings = {}) {
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new TypeError("[XANADU] Void settings must be an object.");
    const normalized = {
        voidDepth: settings.voidDepth == null ? 2 : Number(settings.voidDepth),
        voidEdgeThickness: settings.voidEdgeThickness == null ? 0.04 : Number(settings.voidEdgeThickness),
        voidMaterial: settings.voidMaterial == null ? "black" : settings.voidMaterial
    };
    if (!Number.isFinite(normalized.voidDepth) || normalized.voidDepth <= 0 || normalized.voidDepth > 100) throw new RangeError("[XANADU] Void depth must be greater than 0 and no more than 100 world units.");
    if (!Number.isFinite(normalized.voidEdgeThickness) || normalized.voidEdgeThickness <= 0 || normalized.voidEdgeThickness > 1) throw new RangeError("[XANADU] Void edge thickness must be greater than 0 and no more than 1 world unit.");
    if (!VOID_MATERIAL_IDS.has(normalized.voidMaterial)) throw new TypeError("[XANADU] Void material must be black, sky, earth, stone, or blood.");
    return Object.freeze(normalized);
}

const DIRECTIONS = Object.freeze([
    { name: "north", dx: 0, dz: -1 },
    { name: "east", dx: 1, dz: 0 },
    { name: "south", dx: 0, dz: 1 },
    { name: "west", dx: -1, dz: 0 }
]);

function normalizeTile(tile) {
    if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z)) {
        throw new TypeError(
            "[XANADU] Dungeon Builder requires integer tile coordinates."
        );
    }

    const rawTerrain = typeof tile.terrain === "string" ? tile.terrain : "floor";
    const terrain = rawTerrain === "battleRoomDark" ? "stalkerRoom" : rawTerrain;

    return { x: tile.x, z: tile.z, terrain };
}

function tileKey(x, z) {
    return `${x},${z}`;
}


const MAP_IMAGE_PALETTE = Object.freeze({
    "0,0,0": "black",
    "128,128,128": "corridor",
    "128,80,45": "room",
    "216,198,160": "startRoom",
    "244,182,210": "safeRoom",
    "192,0,0": "bossRoom",
    "64,64,64": "stalkerRoom",
    "255,255,0": "battleRoom",
    "0,0,255": "water",
    "0,255,0": "unlocked",
    "255,0,0": "locked",
    "128,0,128": "yoma"
});

function parseMapImageData(imageData) {
    if (
        !imageData ||
        !Number.isInteger(imageData.width) ||
        !Number.isInteger(imageData.height) ||
        !imageData.data ||
        imageData.width < 9 ||
        imageData.height < 9 ||
        imageData.width % 2 !== 1 ||
        imageData.height % 2 !== 1
    ) {
        throw new TypeError(
            "[XANADU] Dungeon map image must use the v1 odd-dimension pixel format."
        );
    }

    const width = (imageData.width - 1) / 2;
    const height = (imageData.height - 1) / 2;
    const data = imageData.data;

    function colorAt(x, y) {
        const index = (y * imageData.width + x) * 4;
        if (data[index + 3] !== 255) {
            throw new Error(
                "[XANADU] Dungeon map image contains transparent pixels."
            );
        }
        return MAP_IMAGE_PALETTE[
            data[index] + "," + data[index + 1] + "," + data[index + 2]
        ] || null;
    }

    const tiles = [];
    const voids = [];
    for (let z = 0; z < height; z++) {
        for (let x = 0; x < width; x++) {
            const terrain = colorAt(2 * x + 1, 2 * z + 1);
            if (!terrain) {
                throw new Error(
                    `[XANADU] Unknown terrain color at map cell ${x},${z}.`
                );
            }
            if (terrain === "black") {
                voids.push({ x, z });
            } else {
                tiles.push({ x, z, terrain });
            }
        }
    }

    const edges = [];
    function readEdge(px, py, x, z, direction) {
        let marker = colorAt(px, py);
        // Backward compatibility: yellow edge pixels were legacy wall Yōma markers.
        if (marker === "battleRoom") marker = "yoma";
        if (!marker) {
            throw new Error(
                `[XANADU] Unknown edge color at image pixel ${px},${py}.`
            );
        }
        if (marker === "black") return;
        // Terrain colors in edge pixels mean "no explicit edge marker".
        // The edge channel is independent from tile terrain; only recognized
        // edge markers (Yōma, locked, unlocked) create edge placements.
        if (["corridor", "room", "startRoom", "safeRoom", "water", "bossRoom", "stalkerRoom"].includes(marker)) return;
        if (marker !== "yoma" && marker !== "locked" && marker !== "unlocked") {
            throw new Error(
                `[XANADU] Unsupported edge marker at image pixel ${px},${py}.`
            );
        }
        edges.push({ x, z, direction, type: marker });
    }

    // Horizontal edge pixels, including north and south outer boundaries.
    for (let z = 0; z < height; z++) {
        for (let edgeX = 0; edgeX <= width; edgeX++) {
            const x = edgeX === 0 ? 0 : edgeX - 1;
            const direction = edgeX === 0 ? "west" : "east";
            readEdge(2 * edgeX, 2 * z + 1, x, z, direction);
        }
    }

    // Vertical edge pixels, including east/west outer boundaries.
    for (let edgeZ = 0; edgeZ <= height; edgeZ++) {
        for (let x = 0; x < width; x++) {
            const z = edgeZ === 0 ? 0 : edgeZ - 1;
            const direction = edgeZ === 0 ? "north" : "south";
            readEdge(2 * x + 1, 2 * edgeZ, x, z, direction);
        }
    }

    // Reserved corner pixels must remain opaque black.
    for (let z = 0; z <= height; z++) {
        for (let x = 0; x <= width; x++) {
            const corner = colorAt(2 * x, 2 * z);
            if (corner !== "black") {
                throw new Error(
                    "[XANADU] Reserved map-image corner pixels must be opaque black."
                );
            }
        }
    }

    return Object.freeze({
        format: "XANADU_DUNGEON_MAP_V1",
        width,
        height,
        tiles: Object.freeze(tiles),
        voids: Object.freeze(voids),
        edges: Object.freeze(edges)
    });
}


function parseMapObjectData(data, mapWidth, mapHeight, mapTiles = null, mapEdges = []) {
    if (!data || data.format !== "XANADU_DUNGEON_OBJECTS_V1" ||
        data.width !== mapWidth || data.height !== mapHeight ||
        (data.placements != null && !Array.isArray(data.placements))) {
        throw new TypeError("[XANADU] Dungeon object sidecar has an invalid format or map size.");
    }

    if (data.walls != null && !Array.isArray(data.walls)) throw new TypeError("[XANADU] Dungeon object sidecar walls must be an array.");
    if (data.backdrops != null && !Array.isArray(data.backdrops)) throw new TypeError("[XANADU] Dungeon object sidecar backdrops must be an array.");
    const wallProfiles = new Set(["slash", "backslash", "leftBracket", "rightBracket"]);
    if (data.roomBounds != null && !Array.isArray(data.roomBounds)) throw new TypeError("[XANADU] Authored room bounds must be an array.");
    const roomIds = new Set();
    const roomBounds = (Array.isArray(data.roomBounds) ? data.roomBounds : []).map((room, index) => {
        const id = room?.id == null || room.id === "" ? "room-" + (index + 1) : room.id;
        if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,48}$/.test(id) || roomIds.has(id)) throw new Error("[XANADU] Authored Room IDs must be unique and use 1–48 letters, numbers, underscores, or hyphens.");
        roomIds.add(id);
        if (Array.isArray(room?.points)) {
            if (room.points.length < 3 || room.points.some(p => !p || !Number.isInteger(p.x) || !Number.isInteger(p.z) || p.x < 0 || p.z < 0 || p.x > (room.tileAligned ? mapWidth : mapWidth - 1) || p.z > (room.tileAligned ? mapHeight : mapHeight - 1))) throw new Error(`[XANADU] Invalid room polygon at entry ${index}.`);
            return Object.freeze({ id, points: Object.freeze(room.points.map(p => Object.freeze({x:p.x,z:p.z}))), ...(room.tileAligned===true?{tileAligned:true}:{}) });
        }
        if (!room || ![room.x1,room.z1,room.x2,room.z2].every(Number.isInteger) || room.x1<0 || room.z1<0 || room.x2<0 || room.z2<0 || room.x1>=mapWidth || room.x2>=mapWidth || room.z1>=mapHeight || room.z2>=mapHeight || room.x1===room.x2 || room.z1===room.z2) throw new Error(`[XANADU] Invalid room bounding box at entry ${index}.`);
        return Object.freeze({ id, x1:Math.min(room.x1,room.x2),z1:Math.min(room.z1,room.z2),x2:Math.max(room.x1,room.x2),z2:Math.max(room.z1,room.z2) });
    });
    const inRoomPolygon=(r,x,z)=>{const q=r.points||[{x:r.x1,z:r.z1},{x:r.x2,z:r.z1},{x:r.x2,z:r.z2},{x:r.x1,z:r.z2}],px=r.tileAligned?x+.5:x,pz=r.tileAligned?z+.5:z;let inside=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[j],b=q[i],cross=(px-a.x)*(b.z-a.z)-(pz-a.z)*(b.x-a.x);if(Math.abs(cross)<1e-7&&px>=Math.min(a.x,b.x)&&px<=Math.max(a.x,b.x)&&pz>=Math.min(a.z,b.z)&&pz<=Math.max(a.z,b.z))return true;if(((a.z>pz)!==(b.z>pz))&&px<(b.x-a.x)*(pz-a.z)/(b.z-a.z)+a.x)inside=!inside;}return inside;};
    for(let i=0;i<roomBounds.length;i++)for(let j=i+1;j<roomBounds.length;j++)for(let z=0;z<mapHeight;z++)for(let x=0;x<mapWidth;x++)if(inRoomPolygon(roomBounds[i],x,z)&&inRoomPolygon(roomBounds[j],x,z))throw new Error("[XANADU] Authored room polygons cannot overlap.");
    if(Array.isArray(mapTiles)){const terrain=new Map(mapTiles.map(tile=>[tile.x+","+tile.z,String(tile.terrain||"").toLowerCase()]));for(const r of roomBounds){const q=r.points||[{x:r.x1,z:r.z1},{x:r.x2,z:r.z1},{x:r.x2,z:r.z2},{x:r.x1,z:r.z2}],xs=q.map(p=>p.x),zs=q.map(p=>p.z);let count=0;for(let z=Math.max(0,Math.floor(Math.min(...zs)));z<=Math.min(mapHeight-1,Math.ceil(Math.max(...zs)));z++)for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<=Math.min(mapWidth-1,Math.ceil(Math.max(...xs)));x++)if(inRoomPolygon(r,x,z)){count++;if(r.tileAligned?(!terrain.has(x+","+z)||terrain.get(x+","+z)==="black"):!["room","startroom","saferoom"].includes(terrain.get(x+","+z)))throw new Error("[XANADU] Authored room polygons must cover eligible non-boundary terrain.");}if(!count)throw new Error("[XANADU] Room polygon must enclose at least one room cell.");}}
    const walls = (Array.isArray(data.walls) ? data.walls : []).map((wall, index) => {
        if (wall?.kind === "segment") {
            const coordinates = [wall.x1, wall.z1, wall.x2, wall.z2];
            if (!coordinates.every(Number.isFinite) || [wall.x1, wall.x2].some(x => x < -0.5 || x > mapWidth - 0.5) || [wall.z1, wall.z2].some(z => z < -0.5 || z > mapHeight - 0.5) || (wall.x1 === wall.x2 && wall.z1 === wall.z2)) throw new Error(`[XANADU] Invalid line segment wall at entry ${index}.`);
            return Object.freeze({ kind: "segment", x1: wall.x1, z1: wall.z1, x2: wall.x2, z2: wall.z2 });
        }
        if (!wall || !Number.isInteger(wall.x) || !Number.isInteger(wall.z) || wall.x < 0 || wall.z < 0 || wall.x >= mapWidth || wall.z >= mapHeight || !wallProfiles.has(wall.profile)) throw new Error(`[XANADU] Invalid wall profile at entry ${index}.`);
        return Object.freeze({ x: wall.x, z: wall.z, profile: wall.profile });
    });
    const profileKeys = walls.filter(wall => wall.kind !== "segment").map(wall => tileKey(wall.x, wall.z));
    if (new Set(profileKeys).size !== profileKeys.length) throw new Error("[XANADU] Dungeon object sidecar contains duplicate wall profiles.");

    const validTypes = new Set(["torch", "candle", "chest", "pillar", "oldHag", "obelisk", "bossMarker", "mobMarker", "stalkerSpawnMarker", "stalkerMimicChestMarker", "rustyKey", "silverKey", "bossKey", "narrativeMcGuffin"]);
    const validSlots = new Set(["center", "edge", "corner"]);
    const validDirections = new Set(["north", "east", "south", "west", "NW", "NE", "SW", "SE"]);
    const seen = new Set();

    const placements = (data.placements || []).map((item, index) => {
        if (!item || !Number.isInteger(item.x) || !Number.isInteger(item.z) ||
            item.x < 0 || item.z < 0 || item.x >= mapWidth || item.z >= mapHeight ||
            !validTypes.has(item.type) || !validSlots.has(item.slot)) {
            throw new TypeError(`[XANADU] Invalid dungeon object placement at index ${index}.`);
        }
        const normalizedDirection = item.slot === "edge" && typeof item.direction === "string"
            ? ({
                N: "north", E: "east", S: "south", W: "west",
                north: "north", east: "east", south: "south", west: "west"
            })[item.direction] || item.direction
            : item.direction;
        const centerType = ["candle", "chest", "oldHag", "obelisk", "bossMarker", "mobMarker", "stalkerSpawnMarker", "stalkerMimicChestMarker", "rustyKey", "silverKey", "bossKey", "narrativeMcGuffin"].includes(item.type);
        const validSlot = centerType
            ? item.slot === "center" && item.direction == null
            : item.type === "candle"
                ? item.slot === "center" && item.direction == null
                : item.type === "torch"
                    ? item.slot === "edge" && ["north","east","south","west"].includes(normalizedDirection)
                    : (item.slot === "edge" && ["north","east","south","west"].includes(normalizedDirection)) ||
                  (item.slot === "corner" && ["NW","NE","SW","SE"].includes(normalizedDirection));
        if (!validSlot) {
            throw new TypeError(`[XANADU] Invalid slot for ${item.type} placement at index ${index}.`);
        }
        const accessoryTypes = new Set(["random", "head_face", "ring", "earring", "brooch", "amulet"]);
        const accessoryRarities = new Set(["random", "Common", "Rare", "Brilliant", "Prismatic", "Ancestral"]);
        if (item.type === "chest") {
            if (item.accessoryType != null && !accessoryTypes.has(item.accessoryType)) throw new TypeError("[XANADU] Chest accessory type is invalid.");
            if (item.accessoryRarity != null && !accessoryRarities.has(item.accessoryRarity)) throw new TypeError("[XANADU] Chest accessory rarity is invalid.");
        } else if (item.accessoryType != null || item.accessoryRarity != null) {
            throw new TypeError("[XANADU] Accessory loot settings are valid only on chest placements.");
        }
        if (item.type === "obelisk" && Array.isArray(mapTiles) && !mapTiles.some(tile =>
            tile.x === item.x && tile.z === item.z && tile.terrain === "safeRoom"
        )) {
            throw new Error("[XANADU] Obelisk must be placed on light-pink safe-room terrain.");
        }
        if (["bossMarker", "mobMarker", "stalkerSpawnMarker", "stalkerMimicChestMarker", "rustyKey", "silverKey", "bossKey", "narrativeMcGuffin"].includes(item.type)) {
            const roomTile = Array.isArray(mapTiles) && mapTiles.some(tile =>
                tile.x === item.x && tile.z === item.z && ["room", "startRoom"].includes(tile.terrain)
            );
            if (Array.isArray(mapTiles) && !roomTile) {
                throw new Error(`[XANADU] ${item.type} must be placed inside ordinary room terrain.`);
            }
        }
        const key = [item.x,item.z,item.slot,item.direction || "",item.type].join(",");
        if (seen.has(key)) throw new Error("[XANADU] Duplicate dungeon object placement.");
        seen.add(key);
        return Object.freeze({
            x:item.x,z:item.z,slot:item.slot,direction:normalizedDirection || null,type:item.type,
            ...(item.type === "chest" ? { accessoryType: item.accessoryType || "random", accessoryRarity: item.accessoryRarity || "random" } : {})
        });
    });
    if (placements.filter(item => item.type === "obelisk").length > 1) throw new Error("[XANADU] Only one Obelisk may be placed on a floor.");
    if (Array.isArray(mapTiles)) {
        const roomTiles = new Map(mapTiles
            .filter(tile => ["room", "startRoom", "safeRoom"].includes(tile.terrain))
            .map(tile => [tile.x + "," + tile.z, tile]));
        const safeRoomCells = new Set();
        const roomComponentByTile = new Map();
        const roomComponentVisited = new Set();
        let roomComponentNumber = 0;
        for (const tile of roomTiles.values()) {
            const componentStart = tile.x + "," + tile.z;
            if (roomComponentVisited.has(componentStart)) continue;
            const componentId = "room-component-" + (++roomComponentNumber);
            const componentQueue = [tile];
            roomComponentVisited.add(componentStart);
            while (componentQueue.length) {
                const current = componentQueue.shift();
                roomComponentByTile.set(current.x + "," + current.z, componentId);
                for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                    const x = current.x + dx, z = current.z + dz, key = x + "," + z;
                    if (roomComponentVisited.has(key) || !roomTiles.has(key)) continue;
                    roomComponentVisited.add(key);
                    componentQueue.push(roomTiles.get(key));
                }
            }
        }
        const stalkerRoomMarkers = new Set();
        for (const placement of placements.filter(item => item.type === "stalkerSpawnMarker")) {
            const authoredRoom = roomBounds.find(room => inRoomPolygon(room, placement.x, placement.z));
            const componentId = authoredRoom?.id || roomComponentByTile.get(placement.x + "," + placement.z);
            if (!componentId) throw new Error("[XANADU] Stalker marker must belong to an authored room.");
            if (stalkerRoomMarkers.has(componentId)) throw new Error("[XANADU] Only one Stalker marker may be placed in each room.");
            stalkerRoomMarkers.add(componentId);
        }
        for (const tile of roomTiles.values()) {
            const startKey = tile.x + "," + tile.z;
            if (tile.terrain !== "safeRoom" || safeRoomCells.has(startKey)) continue;
            const queue = [tile];
            safeRoomCells.add(startKey);
            while (queue.length) {
                const current = queue.shift();
                for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                    const key = (current.x + dx) + "," + (current.z + dz);
                    const neighbor = roomTiles.get(key);
                    if (neighbor && !safeRoomCells.has(key)) {
                        safeRoomCells.add(key);
                        queue.push(neighbor);
                    }
                }
            }
        }
        const enemySpawnMarkers = new Set(["bossMarker", "mobMarker", "stalkerSpawnMarker", "stalkerMimicChestMarker", "rustyKey", "silverKey", "bossKey"]);
        if (placements.some(item => enemySpawnMarkers.has(item.type) && safeRoomCells.has(item.x + "," + item.z))) {
            throw new Error("[XANADU] Enemy and Yōma key spawn markers cannot be placed in an Obelisk Safe Room.");
        }
        if (placements.some(item => item.type === "obelisk")) {
            const visited = new Set();
            let relocationRoomFound = false;
            for (const tile of roomTiles.values()) {
                const startKey = tile.x + "," + tile.z;
                if (visited.has(startKey)) continue;
                const queue = [tile], component = [];
                visited.add(startKey);
                while (queue.length) {
                    const current = queue.shift();
                    component.push(current);
                    for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                        const key = (current.x + dx) + "," + (current.z + dz);
                        const neighbor = roomTiles.get(key);
                        if (neighbor && !visited.has(key)) { visited.add(key); queue.push(neighbor); }
                    }
                }
                if (component.some(entry => entry.terrain === "room") &&
                    !component.some(entry => entry.terrain === "startRoom") &&
                    !component.some(entry => safeRoomCells.has(entry.x + "," + entry.z))) {
                    relocationRoomFound = true;
                    break;
                }
            }
            if (!relocationRoomFound) throw new Error("[XANADU] An Obelisk floor requires at least one other ordinary room for same-floor relocation.");
        }
    }
    let startPosition = null;
    if (data.startPosition != null) {
        const marker = data.startPosition;
        if (!marker || !Number.isInteger(marker.x) || !Number.isInteger(marker.z) ||
            marker.x < 0 || marker.z < 0 || marker.x >= mapWidth || marker.z >= mapHeight ||
            !Number.isInteger(marker.direction ?? 0) || (marker.direction ?? 0) < 0 || (marker.direction ?? 0) > 3) {
            throw new TypeError("[XANADU] Player start position must be an in-bounds map cell with a cardinal facing.");
        }
        if (Array.isArray(mapTiles) && !mapTiles.some(tile =>
            tile.x === marker.x && tile.z === marker.z && tile.terrain === "startRoom"
        )) {
            throw new Error("[XANADU] Player start position must be placed on beige player start-room terrain.");
        }
        startPosition = Object.freeze({ x: marker.x, z: marker.z, direction: marker.direction ?? 0 });
    }
    const validDeceptionStates = new Set(["falseWall","falseDoor","falseCandle","boobyTrappedChest","boobyTrappedDoor","magicallySealedDoor","blockedDoor","brokenDoor"]);
    const deceptions = (Array.isArray(data.deceptions) ? data.deceptions : []).map((entry,index) => {
        if (!entry || typeof entry.target !== "string" || !validDeceptionStates.has(entry.state)) throw new TypeError("[XANADU] Invalid deceptive object state at entry " + index + ".");
        const target = entry.target;
        const parts=target.slice(2).split(",");
        if(entry.state==="boobyTrappedChest"||entry.state==="falseCandle"){
            if(!target.startsWith("p:")||parts.length!==5)throw new TypeError("[XANADU] Chest and candle deceptive states must target a centered placement.");
            const expectedType=entry.state==="boobyTrappedChest"?"chest":"candle";
            const placement=placements.find(item=>[item.x,item.z,item.slot,item.direction||"",item.type].join(",")===parts.join(","));
            if(!placement||placement.type!==expectedType)throw new TypeError("[XANADU] Deceptive chest/candle state does not match its base placement.");
        }
        if(["falseDoor","boobyTrappedDoor","magicallySealedDoor","blockedDoor","brokenDoor"].includes(entry.state)){
            if(!target.startsWith("e:")||parts.length!==3||!Number.isInteger(Number(parts[0]))||!Number.isInteger(Number(parts[1]))||Number(parts[0])<0||Number(parts[1])<0||Number(parts[0])>=mapWidth||Number(parts[1])>=mapHeight||!["N","E","S","W"].includes(parts[2]))throw new TypeError("[XANADU] Door deceptive states must target an in-bounds door edge.");
            const side=parts[2],x=Number(parts[0]),z=Number(parts[1]);
            const edge=mapEdges.find(item=>item.x===x&&item.z===z&&({north:"N",east:"E",south:"S",west:"W"}[item.direction]===side));
            const horizontal=side==="N"||side==="S",line=horizontal?(side==="N"?z:z+1):(side==="W"?x:x+1),index=horizontal?x:z;
            const sameRun=mapEdges.filter(item=>{const dir=String(item.direction||"").toLowerCase(),isHorizontal=dir==="north"||dir==="south",fixed=dir==="north"?item.z:dir==="south"?item.z+1:dir==="west"?item.x:item.x+1;return item.type===edge?.type&&isHorizontal===horizontal&&fixed===line;}).map(item=>horizontal?item.x:item.z).sort((a,b)=>a-b);
            let left=index,right=index;while(sameRun.includes(left-1))left--;while(sameRun.includes(right+1))right++;const runWidth=right-left+1;
            if((entry.state==="blockedDoor"||entry.state==="brokenDoor")&&(edge?.type!=="locked"||![1,3].includes(runWidth)))throw new TypeError("[XANADU] Blocked and broken doors require exactly 1 red segment or 3 consecutive red segments.");
            if(entry.state==="magicallySealedDoor"&&(edge?.type!=="unlocked"||![1,3].includes(runWidth)))throw new TypeError("[XANADU] Magically sealed doors require exactly 1 green segment or 3 consecutive green segments.");
            if(["falseDoor","boobyTrappedDoor"].includes(entry.state)&&runWidth!==2)throw new TypeError("[XANADU] Lockpickable doors require exactly 2 consecutive red or green segments.");
        }
        if(entry.state==="falseWall"){
            if(target.startsWith("w:")){if(parts.length!==2||!Number.isInteger(Number(parts[0]))||!Number.isInteger(Number(parts[1]))||!walls.some(wall=>wall.kind!=="segment"&&wall.x===Number(parts[0])&&wall.z===Number(parts[1])))throw new TypeError("[XANADU] False Wall must target an authored wall profile.");}
            else if(target.startsWith("ws:")){const coords=target.slice(3).split(",").map(Number);if(coords.length!==4||!coords.every(Number.isFinite)||!walls.some(wall=>wall.kind==="segment"&&[wall.x1,wall.z1,wall.x2,wall.z2].every((value,i)=>Math.abs(value-coords[i])<0.0001)))throw new TypeError("[XANADU] False Wall must target an authored Smart Trace segment.");}
            else throw new TypeError("[XANADU] Invalid False Wall target.");
        }
        let candleRequirements = null;
        if (entry.state === "falseDoor" && entry.candleRequirements != null) {
            const requirements = entry.candleRequirements;
            if (!requirements || !["all", "sequence"].includes(requirements.mode) || !Array.isArray(requirements.candles) || requirements.candles.length === 0) throw new TypeError("[XANADU] False Door candle requirements must declare mode 'all' or 'sequence' and at least one candle target.");
            const seenCandles = new Set();
            for (const candleTarget of requirements.candles) {
                if (typeof candleTarget !== "string" || !candleTarget.startsWith("p:") || seenCandles.has(candleTarget)) throw new TypeError("[XANADU] False Door candle requirements contain an invalid or duplicate candle target.");
                
                seenCandles.add(candleTarget);
            }
            candleRequirements = Object.freeze({ mode: requirements.mode, candles: Object.freeze([...requirements.candles]) });
        } else if (entry.candleRequirements != null) throw new TypeError("[XANADU] Candle requirements are valid only on False Door states.");
        return Object.freeze({ target, state: entry.state, ...(candleRequirements ? { candleRequirements } : {}) });
    });
    if (new Set(deceptions.map(entry=>entry.target)).size !== deceptions.length) throw new Error("[XANADU] Duplicate deceptive object target.");
    const candleOwners = new Map();
    const falseCandleTargets = new Set(deceptions.filter(entry => entry.state === "falseCandle").map(entry => entry.target));
    for (const door of deceptions.filter(entry => entry.state === "falseDoor" && entry.candleRequirements)) {
        for (const candleTarget of door.candleRequirements.candles) {
            if (!falseCandleTargets.has(candleTarget)) throw new TypeError("[XANADU] False Door candle requirements must reference an authored False Candle.");
            if (candleOwners.has(candleTarget)) throw new Error("[XANADU] Each False Candle may be linked to only one False Door.");
            candleOwners.set(candleTarget, door.target);
        }
    }
    const transitions = data.transitions == null ? [] : data.transitions;
    if (!Array.isArray(transitions)) {
        throw new TypeError("[XANADU] Dungeon transitions must be an array when provided.");
    }
    const transitionIds = new Set();
    const normalizedTransitions = transitions.map((item, index) => {
        if (!item || typeof item.id !== "string" || !/^[A-Za-z0-9_-]+$/.test(item.id) ||
            transitionIds.has(item.id) || !["area", "up", "down"].includes(item.kind) ||
            !Number.isInteger(item.x) || !Number.isInteger(item.z) ||
            item.x < 0 || item.z < 0 || item.x >= mapWidth || item.z >= mapHeight ||
            !["north", "east", "south", "west"].includes(item.facing)) {
            throw new TypeError(`[XANADU] Invalid dungeon transition at index ${index}.`);
        }
        transitionIds.add(item.id);
        if (item.generatedFrom != null && (typeof item.generatedFrom !== "string" || !/^[A-Za-z0-9_-]+$/.test(item.generatedFrom))) throw new TypeError("[XANADU] Invalid generated stair counterpart reference.");
        const x2 = item.x2 == null ? null : item.x2;
        const z2 = item.z2 == null ? null : item.z2;
        if (item.kind === "area") {
            if (!Number.isInteger(x2) || !Number.isInteger(z2) ||
                x2 < 0 || z2 < 0 || x2 >= mapWidth || z2 >= mapHeight ||
                (item.x === x2 && item.z === z2)) {
                throw new TypeError("[XANADU] Area Transition requires two distinct in-bounds endpoints.");
            }
        } else if (x2 !== null || z2 !== null) {
            throw new TypeError("[XANADU] Stair transitions cannot contain line endpoints.");
        }
        let destination = null;
        if (item.destination != null) {
            const target = item.destination;
            if (!target || (target.mapId != null && (typeof target.mapId !== "string" || !/^[A-Za-z0-9_-]+$/.test(target.mapId))) ||
                (target.floor != null && (!Number.isInteger(target.floor) || target.floor < 0)) ||
                (target.transitionId != null && (typeof target.transitionId !== "string" || !/^[A-Za-z0-9_-]+$/.test(target.transitionId))) ||
                (!target.mapId && target.floor == null && !target.transitionId)) {
                throw new TypeError("[XANADU] Invalid dungeon transition destination.");
            }
            destination = Object.freeze({
                mapId: target.mapId || null,
                floor: target.floor == null ? null : target.floor,
                transitionId: target.transitionId || null
            });
        }
        return Object.freeze({
            id: item.id,
            kind: item.kind,
            x: item.x,
            z: item.z,
            facing: item.facing,
            x2,
            z2,
            destination,
            generatedFrom: item.generatedFrom || null
        });
    });
    const backdropGeometry={village:{kind:"box",width:0.72,height:1.05,depth:0.62},mountains:{kind:"cone",radius:0.78,height:2.1,segments:5},forest:{kind:"cone",radius:0.38,height:1.8,segments:6},ruins:{kind:"box",width:0.65,height:1.35,depth:0.48},clutter:{kind:"dodecahedron",radius:0.42,detail:0}},backdropKeys=new Set();
    const normalizedBackdrops=(Array.isArray(data.backdrops)?data.backdrops:[]).map((item,index)=>{if(!Number.isInteger(item?.x)||!Number.isInteger(item?.z)||item.x<0||item.z<0||item.x>=mapWidth||item.z>=mapHeight||!Number.isFinite(item.height)||item.height< -20||item.height>50||!Number.isFinite(item.depth)||item.depth< -50||item.depth>50)throw new Error(`[XANADU] Invalid backdrop paint record at entry ${index}.`);const key=item.x+","+item.z;if(backdropKeys.has(key))throw new Error("[XANADU] Duplicate backdrop paint tile.");backdropKeys.add(key);const geometry=backdropGeometry[item.preset]||null;if(!geometry)console.warn("[XANADU] Optional backdrop geometry unavailable; using null.",{preset:item.preset,key});return Object.freeze({...item,geometry});});
    return Object.freeze({
        placements: Object.freeze(placements),
        walls: Object.freeze(walls),
        roomBounds: Object.freeze(roomBounds),
        deceptions: Object.freeze(deceptions),
        backdrops: Object.freeze(normalizedBackdrops),
        startPosition,
        transitions: Object.freeze(normalizedTransitions),
        voidSettings: normalizeVoidSettings(data.voidSettings),
        wallHeight: data.wallHeight == null ? 3 : (() => { const value = Number(data.wallHeight); if (!Number.isInteger(value) || value < 1 || value > 20) throw new RangeError("[XANADU] Authored wall height must be a whole number from 1 to 20."); return value; })()
    });
}

function parseMapBitmap(buffer) {
    if (!(buffer instanceof ArrayBuffer) && !ArrayBuffer.isView(buffer)) {
        throw new TypeError("[XANADU] Dungeon map BMP input must be binary data.");
    }

    const bytes = buffer instanceof ArrayBuffer
        ? new Uint8Array(buffer)
        : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);

    if (bytes.byteLength < 54) {
        throw new Error("[XANADU] Dungeon map BMP is shorter than its headers.");
    }

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint16(0, true) !== 0x4D42) {
        throw new Error("[XANADU] Dungeon map must be a Windows BMP file.");
    }

    const pixelOffset = view.getUint32(10, true);
    const dibSize = view.getUint32(14, true);
    if (dibSize < 40 || 14 + dibSize > bytes.byteLength) {
        throw new Error("[XANADU] Dungeon map BMP requires a BITMAPINFOHEADER or later.");
    }

    const pixelWidth = view.getInt32(18, true);
    const signedHeight = view.getInt32(22, true);
    const planes = view.getUint16(26, true);
    const bitsPerPixel = view.getUint16(28, true);
    const compression = view.getUint32(30, true);

    if (
        pixelWidth < 9 ||
        signedHeight === 0 ||
        Math.abs(signedHeight) < 9 ||
        pixelWidth % 2 !== 1 ||
        Math.abs(signedHeight) % 2 !== 1
    ) {
        throw new Error("[XANADU] Dungeon map BMP must use odd dimensions of at least 9 × 9 pixels.");
    }
    if (planes !== 1 || bitsPerPixel !== 24 || compression !== 0) {
        throw new Error("[XANADU] Dungeon map BMP must be uncompressed 24-bit RGB (BI_RGB).");
    }

    const pixelHeight = Math.abs(signedHeight);
    const rowStride = Math.floor((pixelWidth * 3 + 3) / 4) * 4;
    const pixelBytes = rowStride * pixelHeight;
    if (
        pixelOffset < 14 + dibSize ||
        pixelOffset + pixelBytes > bytes.byteLength
    ) {
        throw new Error("[XANADU] Dungeon map BMP pixel data is incomplete or has an invalid offset.");
    }

    const rgba = new Uint8ClampedArray(pixelWidth * pixelHeight * 4);
    for (let y = 0; y < pixelHeight; y++) {
        const sourceY = signedHeight > 0 ? pixelHeight - 1 - y : y;
        const rowOffset = pixelOffset + sourceY * rowStride;
        for (let x = 0; x < pixelWidth; x++) {
            const source = rowOffset + x * 3;
            const target = (y * pixelWidth + x) * 4;
            rgba[target] = bytes[source + 2];
            rgba[target + 1] = bytes[source + 1];
            rgba[target + 2] = bytes[source];
            rgba[target + 3] = 255;
        }
    }

    return parseMapImageData({
        width: pixelWidth,
        height: pixelHeight,
        data: rgba
    });
}

/*
 * Plain-text dungeon contracts:
 * .dungeon:
 *   XANADU_DUNGEON_V1
 *   id=<dungeon-id>
 *   floorCount=<count>
 *   floor=<index>|<map-id>|<map-id>.bmp|<map-id>.objects.json
 *   floor=<index>|<map-id>|<map-id>.bmp|<map-id>.mapdata
 *
 * .mapdata:
 *   XANADU_MAPDATA_V1
 *   width=<cells>
 *   height=<cells>
 *   start=<x>|<z>|<direction-0-3>
 *   placement=<x>|<z>|<slot>|<direction-or-empty>|<type>[|<accessory-type>|<accessory-rarity>]
 *   wall=<x>|<z>|<slash|backslash|leftBracket|rightBracket>
 *   wallSegment=<x1>|<z1>|<x2>|<z2> (finite tile-center world coordinates, including snapped map-boundary points)
 *   wallHeight=<whole-world-units-1-to-20>
 *   transition=<id>|<area|up|down>|<x>|<z>|<facing>|<x2>|<z2>|<destination-map>|<destination-floor>|<destination-transition>
 *
 * A transition destination is optional. Area transitions may be one-way.
 * Stairs pair by floor adjacency and identical coordinates, not by destination IDs.
 */
function validateFloorNaming(id, floors) {
    if (floors.length === 1) {
        if (floors[0].mapId !== id) throw new Error("[XANADU] A single-floor map ID must match the dungeon ID.");
        return;
    }
    const suffix = floors[0].mapId.startsWith(id) ? floors[0].mapId.slice(id.length) : "";
    const match = suffix.match(/^([-_]floor[-_]?)([0-9]+)$/i);
    if (!match) throw new Error("[XANADU] The first floor filename must establish a shared dungeon-floor-number naming pattern.");
    const marker = match[1], width = match[2].length, start = Number(match[2]);
    floors.forEach((floor, index) => {
        const expected = id + marker + String(start + index).padStart(width, "0");
        if (floor.mapId !== expected) throw new Error("[XANADU] Floor " + (index + 1) + " must be named " + expected + " to match the first floor's naming convention.");
    });
}

function parseDungeonManifestText(text) {
    if (typeof text !== "string") throw new TypeError("[XANADU] Dungeon manifest must be plain text.");
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith("#"));
    if (lines.shift() !== "XANADU_DUNGEON_V1") throw new TypeError("[XANADU] Unsupported dungeon manifest header.");
    const fields = new Map();
    const floors = [];
    for (const line of lines) {
        if (line.startsWith("xmap=")) {
            if (fields.has("xmap")) throw new Error("[XANADU] Dungeon manifest may reference only one XMAP file.");
            const file = line.slice(5).trim();
            if (!/^[A-Za-z0-9_-]+\.xmap$/.test(file)) throw new Error("[XANADU] Invalid XMAP filename in dungeon manifest.");
            fields.set("xmap", file);
            continue;
        }
        if (line.startsWith("floor=")) {
            const parts = line.slice(6).split("|");
            if (parts.length !== 4) throw new Error("[XANADU] Each floor entry requires index, map ID, BMP, and sidecar filename.");
            const [indexText, mapId, bitmap, sidecar] = parts;
            const index = Number(indexText);
            if (!Number.isInteger(index) || index < 0 || !/^[A-Za-z0-9_-]+$/.test(mapId) ||
                bitmap !== mapId + ".bmp" ||
                ![mapId + ".objects.json", mapId + ".mapdata"].includes(sidecar)) {
                throw new Error("[XANADU] Invalid dungeon floor entry: " + line);
            }
            floors.push(Object.freeze({ index, mapId, bitmap, sidecar, sidecarFormat: sidecar.endsWith(".mapdata") ? "mapdata" : "objects" }));
            continue;
        }
        const split = line.indexOf("=");
        if (split < 1) throw new Error("[XANADU] Invalid dungeon manifest field: " + line);
        const key = line.slice(0, split).trim();
        if (!["id", "floorCount"].includes(key) || fields.has(key)) throw new Error("[XANADU] Unknown or duplicate dungeon manifest field: " + key);
        fields.set(key, line.slice(split + 1).trim());
    }
    const id = fields.get("id");
    const floorCount = Number(fields.get("floorCount"));
    if (!id || !/^[A-Za-z0-9_-]+$/.test(id) || !Number.isInteger(floorCount) || floorCount < 1 || floorCount > 256) {
        throw new Error("[XANADU] Dungeon manifest requires a valid id and floorCount from 1 to 256.");
    }
    if (fields.has("xmap")) {
        if (floors.length || floorCount > 32 || fields.get("xmap") !== id + ".xmap") {
            throw new Error("[XANADU] XMAP manifests must reference <dungeon-id>.xmap and cannot mix external floor entries.");
        }
        return Object.freeze({ format: "XANADU_DUNGEON_V1", id, floorCount, xmap: fields.get("xmap"), floors: Object.freeze([]) });
    }
    floors.sort((a, b) => a.index - b.index);
    if (floors.length !== floorCount || floors.some((floor, index) => floor.index !== index)) {
        throw new Error("[XANADU] Dungeon floor entries must cover every index from 0 through floorCount - 1 exactly once.");
    }
    if (new Set(floors.map(floor => floor.mapId)).size !== floors.length) throw new Error("[XANADU] Dungeon floor map IDs must be unique.");
    validateFloorNaming(id, floors);
    return Object.freeze({ format: "XANADU_DUNGEON_V1", id, floorCount, floors: Object.freeze(floors) });
}

const XMAP_MAX_PAYLOAD = 64 * 1024 * 1024;
const XMAP_ARCHIVE_ENTRY = "dungeon.json";

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(entries) {
    if (!Array.isArray(entries) || entries.length > 65535) throw new RangeError("[XANADU] XMAP ZIP archive has an invalid entry count.");
    const encoder = new TextEncoder(), local = [], central = [], names = new Set();
    let offset = 0;
    for (const entry of entries) {
        if (!entry || typeof entry.name !== "string" || !entry.name || names.has(entry.name)) throw new TypeError("[XANADU] XMAP ZIP entry names must be unique non-empty strings.");
        names.add(entry.name);
        const name = encoder.encode(entry.name), data = entry.data instanceof Uint8Array ? entry.data : encoder.encode(entry.data);
        if (name.length > 65535 || data.length > XMAP_MAX_PAYLOAD || offset + 30 + name.length + data.length > 0xffffffff) throw new RangeError("[XANADU] XMAP ZIP entry exceeds format limits.");
        const crc = crc32(data), header = new Uint8Array(30 + name.length), view = new DataView(header.buffer);
        view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true); view.setUint16(6, 0, true);
        view.setUint16(8, 0, true); view.setUint32(14, crc, true); view.setUint32(18, data.length, true); view.setUint32(22, data.length, true);
        view.setUint16(26, name.length, true); header.set(name, 30); local.push(header, data);
        const dir = new Uint8Array(46 + name.length), dv = new DataView(dir.buffer);
        dv.setUint32(0, 0x02014b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 20, true);
        dv.setUint16(8, 0, true); dv.setUint16(10, 0, true); dv.setUint32(16, crc, true);
        dv.setUint32(20, data.length, true); dv.setUint32(24, data.length, true); dv.setUint16(28, name.length, true);
        dv.setUint32(42, offset, true); dir.set(name, 46); central.push(dir);
        offset += header.length + data.length;
    }
    const centralLength = central.reduce((n, part) => n + part.length, 0), count = entries.length;
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, count, true); ev.setUint16(10, count, true);
    ev.setUint32(12, centralLength, true); ev.setUint32(16, offset, true);
    const total = offset + centralLength + end.length, output = new Uint8Array(total);
    let cursor = 0; for (const part of [...local, ...central, end]) { output.set(part, cursor); cursor += part.length; }
    return output.buffer;
}

function unzipStoredEntries(buffer) {
    if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 22) throw new TypeError("[XANADU] XMAP ZIP archive is truncated.");
    const bytes = new Uint8Array(buffer), view = new DataView(buffer);
    let end = -1;
    for (let p = Math.max(0, bytes.length - 65557); p <= bytes.length - 22; p++) if (view.getUint32(p, true) === 0x06054b50) end = p;
    if (end < 0) throw new TypeError("[XANADU] XMAP is not a valid ZIP archive.");
    const count = view.getUint16(end + 10, true), directorySize = view.getUint32(end + 12, true), directoryOffset = view.getUint32(end + 16, true);
    if (directoryOffset + directorySize !== end) throw new Error("[XANADU] XMAP ZIP directory bounds are invalid.");
    const decoder = new TextDecoder(), entries = [], names = new Set(); let p = directoryOffset;
    for (let i = 0; i < count; i++) {
        if (p + 46 > end || view.getUint32(p, true) !== 0x02014b50) throw new Error("[XANADU] XMAP ZIP directory entry is invalid.");
        const method = view.getUint16(p + 10, true), crc = view.getUint32(p + 16, true), size = view.getUint32(p + 24, true);
        const nameLength = view.getUint16(p + 28, true), extraLength = view.getUint16(p + 30, true), commentLength = view.getUint16(p + 32, true);
        const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength)), localOffset = view.getUint32(p + 42, true);
        if (names.has(name)) throw new Error("[XANADU] XMAP ZIP archive contains duplicate entry names.");
        names.add(name);
        if (method !== 0 || localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error("[XANADU] XMAP ZIP entry " + name + " must use standard uncompressed ZIP storage.");
        const localNameLength = view.getUint16(localOffset + 26, true), localExtraLength = view.getUint16(localOffset + 28, true);
        const localName = decoder.decode(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLength));
        if (localName !== name) throw new Error("[XANADU] XMAP ZIP local and central entry names do not match.");
        const start = localOffset + 30 + localNameLength + localExtraLength, data = bytes.slice(start, start + size);
        if (data.length !== size || crc32(data) !== crc) throw new Error("[XANADU] XMAP ZIP entry failed its CRC check.");
        entries.push({ name, data });
        p += 46 + nameLength + extraLength + commentLength;
    }
    if (p !== directoryOffset + directorySize) throw new Error("[XANADU] XMAP ZIP directory size does not match its entries.");
    return entries;
}

function unzipStoredEntry(buffer, wantedName) {
    const entry = unzipStoredEntries(buffer).find(item => item.name === wantedName);
    if (!entry) throw new Error("[XANADU] XMAP archive is missing " + wantedName + ".");
    return entry.data;
}

function normalizeMapMapPayload(value, label = "Map-Map data") {
    if (value == null) return null;
    if (!value || typeof value !== "object" || Array.isArray(value) ||
        value.version !== 1 || !value.data || typeof value.data !== "object" || Array.isArray(value.data)) {
        throw new TypeError("[XANADU] " + label + " must be a version-1 object with a data object.");
    }
    if (value.data.zones !== undefined) {
        if (!value.data.zones || typeof value.data.zones !== "object" || Array.isArray(value.data.zones)) {
            throw new TypeError("[XANADU] " + label + " zones must be an object keyed by event instance.");
        }
        for (const [instanceId, zone] of Object.entries(value.data.zones)) {
            if (!instanceId || !zone || typeof zone !== "object" || Array.isArray(zone) ||
                !["trap", "trigger"].includes(zone.eventType) || !Array.isArray(zone.tiles)) {
                throw new TypeError("[XANADU] " + label + " contains an invalid Zone record.");
            }
            const seen = new Set();
            for (const tile of zone.tiles) {
                if (!tile || !Number.isInteger(tile.x) || tile.x < 0 ||
                    !Number.isInteger(tile.z) || tile.z < 0) {
                    throw new TypeError("[XANADU] " + label + " Zone footprint coordinates must be non-negative integers.");
                }
                const key = tile.x + "," + tile.z;
                if (seen.has(key)) throw new TypeError("[XANADU] " + label + " Zone footprint contains duplicate tiles.");
                seen.add(key);
            }
        }
    }
    let serialized;
    try { serialized = JSON.stringify(value.data); }
    catch (_) { throw new TypeError("[XANADU] " + label + " must contain JSON-compatible data."); }
    if (typeof serialized !== "string" || serialized.length > 4 * 1024 * 1024) {
        throw new RangeError("[XANADU] " + label + " exceeds the 4 MiB per-floor limit.");
    }
    const data = JSON.parse(serialized);
    return Object.freeze({ version: 1, data: Object.freeze(data) });
}

async function parseXmapBuffer(buffer) {
    const archiveEntries = unzipStoredEntries(buffer);
    const payloadEntry = archiveEntries.find(entry => entry.name === XMAP_ARCHIVE_ENTRY);
    if (!payloadEntry) throw new Error("[XANADU] XMAP archive is missing " + XMAP_ARCHIVE_ENTRY + ".");
    const payloadBytes = payloadEntry.data;
    if (!payloadBytes.length || payloadBytes.length > XMAP_MAX_PAYLOAD) throw new RangeError("[XANADU] XMAP payload length is invalid.");
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (!payload || payload.format !== "XANADU_XMAP_V1" || payload.version !== 1 ||
        typeof payload.id !== "string" || !/^[A-Za-z0-9_-]+$/.test(payload.id) ||
        !Array.isArray(payload.floors) || payload.floors.length < 1 || payload.floors.length > 32) {
        throw new TypeError("[XANADU] XMAP payload metadata is invalid.");
    }
    const floors = payload.floors.map((record, index) => {
        if (!record || record.index !== index || typeof record.id !== "string" ||
            !/^[A-Za-z0-9_-]+$/.test(record.id) || typeof record.bitmap !== "string" ||
            typeof record.mapdata !== "string" || (record.role != null && !["dungeon","battleMap","previewFloor"].includes(record.role)) || (record.instanceMode != null && !["shared","unique"].includes(record.instanceMode))) throw new TypeError("[XANADU] XMAP floor record " + index + " is invalid.");
        let binary; try { binary = atob(record.bitmap); } catch (_) { throw new TypeError("[XANADU] XMAP floor bitmap is not valid base64."); }
        const bitmap = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bitmap[i] = binary.charCodeAt(i);
        const map = parseMapBitmap(bitmap.buffer), sidecar = parseMapDataText(record.mapdata, map.tiles);
        if (record.role && sidecar.role && record.role !== sidecar.role) throw new TypeError("[XANADU] XMAP floor role metadata does not match its mapdata.");
        const knownFloorKeys = new Set(["index", "id", "role", "instanceMode", "bitmap", "mapdata", "mapMap"]);
        const xmapUnknown = Object.fromEntries(Object.entries(record).filter(([key]) => !knownFloorKeys.has(key)));
        return Object.freeze({ ...map, xmapUnknown: Object.freeze(xmapUnknown), id: record.id, role: record.role || sidecar.role || "dungeon", instanceMode: record.instanceMode || "shared", battlePosition: sidecar.battlePosition, battleFloorSize: sidecar.battleFloorSize, battleFloorType: sidecar.battleFloorType, previewPosition: sidecar.previewPosition, floorIndex: index, floorCount: payload.floors.length,
            placements: sidecar.placements, walls: sidecar.walls, deceptions: sidecar.deceptions, backdrops: sidecar.backdrops, startPosition: sidecar.startPosition,
            transitions: sidecar.transitions, voidSettings: sidecar.voidSettings, wallHeight: sidecar.wallHeight,
            mapMap: normalizeMapMapPayload(record.mapMap, "XMAP floor " + index + " Map-Map data") });
    });
    const architecturalProfile = payload.architecturalProfile == null
        ? Object.freeze({ wallHeight: floors[0].wallHeight ?? 3 })
        : (() => { const wallHeight = payload.architecturalProfile.wallHeight; if (!Number.isInteger(wallHeight) || wallHeight < 1 || wallHeight > 20) throw new TypeError("[XANADU] XMAP architectural profile is invalid."); return Object.freeze({ wallHeight }); })();
    const profiledFloors = floors.map(floor => Object.freeze({ ...floor, architecturalProfile }));
    const knownPayloadKeys = new Set(["format", "version", "id", "architecturalProfile", "floors"]);
    const xmapPayloadUnknown = Object.freeze(Object.fromEntries(Object.entries(payload).filter(([key]) => !knownPayloadKeys.has(key))));
    const xmapArchiveEntries = Object.freeze(archiveEntries.filter(entry => entry.name !== XMAP_ARCHIVE_ENTRY).map(entry => Object.freeze({ name: entry.name, data: Object.freeze(Array.from(entry.data)) })));
    return Object.freeze({ format: "XANADU_XMAP_V1", id: payload.id, architecturalProfile, floorCount: profiledFloors.length, floors: Object.freeze(profiledFloors), xmapPayloadUnknown, xmapArchiveEntries });
}

async function encodeXmapBuffer(id, floors, architecturalProfile = { wallHeight: 3 }, extensions = {}) {
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id) || !Array.isArray(floors) || floors.length < 1 || floors.length > 32)
        throw new TypeError("[XANADU] XMAP requires a valid ID and 1–32 floors.");
    if (!architecturalProfile || !Number.isInteger(architecturalProfile.wallHeight) || architecturalProfile.wallHeight < 1 || architecturalProfile.wallHeight > 20) throw new TypeError("[XANADU] XMAP architectural profile requires wallHeight from 1 to 20.");
    if (floors.filter(floor => floor?.role === "previewFloor" || (typeof floor?.mapdata === "string" && floor.mapdata.split(/\r?\n/).some(line => line.trim() === "role=previewFloor"))).length !== 1) throw new TypeError("[XANADU] XMAP requires exactly one Preview Floor.");
    const payloadObject = { ...(extensions.xmapPayloadUnknown && typeof extensions.xmapPayloadUnknown === "object" ? JSON.parse(JSON.stringify(extensions.xmapPayloadUnknown)) : {}), format: "XANADU_XMAP_V1", version: 1, id, architecturalProfile: { wallHeight: architecturalProfile.wallHeight }, floors: floors.map((floor, index) => {
        if (!floor || !(floor.bitmap instanceof ArrayBuffer) || typeof floor.mapdata !== "string" ||
            typeof floor.id !== "string" || !/^[A-Za-z0-9_-]+$/.test(floor.id))
            throw new TypeError("[XANADU] XMAP floor " + index + " requires a valid ID, BMP buffer, and mapdata text.");
        const decodedMap = parseMapBitmap(floor.bitmap);
        const sidecar = parseMapDataText(floor.mapdata, decodedMap.tiles, decodedMap.edges);
        const role = floor.role || sidecar.role || "dungeon";
        if (role !== sidecar.role || (role === "previewFloor") !== !!sidecar.previewPosition) throw new TypeError("[XANADU] XMAP floor role and Preview Player sidecar data must agree.");
        const bytes = new Uint8Array(floor.bitmap); let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
        return { ...(floor.xmapUnknown && typeof floor.xmapUnknown === "object" ? JSON.parse(JSON.stringify(floor.xmapUnknown)) : {}), index, id: floor.id, role, instanceMode: floor.instanceMode === "unique" ? "unique" : "shared", bitmap: btoa(binary), mapdata: floor.mapdata,
            ...(floor.mapMap == null ? {} : { mapMap: normalizeMapMapPayload(floor.mapMap, "XMAP floor " + index + " Map-Map data") }) };
    }) };
    const payload = new TextEncoder().encode(JSON.stringify(payloadObject));
    if (!payload.length || payload.length > XMAP_MAX_PAYLOAD) throw new RangeError("[XANADU] XMAP payload exceeds the 64 MiB limit.");
    const extras = Array.isArray(extensions.archiveEntries) ? extensions.archiveEntries.filter(entry => entry && typeof entry.name === "string" && entry.name && entry.name !== XMAP_ARCHIVE_ENTRY).map(entry => ({ name: entry.name, data: entry.data instanceof Uint8Array ? entry.data : Uint8Array.from(entry.data || []) })) : [];
    return zipStore([{ name: XMAP_ARCHIVE_ENTRY, data: payload }, ...extras]);
}

function parseMapDataText(text, mapTiles = null, mapEdges = []) {
    if (typeof text !== "string") throw new TypeError("[XANADU] Map data must be plain text.");
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith("#"));
    if (lines.shift() !== "XANADU_MAPDATA_V1") throw new TypeError("[XANADU] Unsupported mapdata header.");
    const values = new Map(), placements = [], transitions = [], walls = [], roomBounds = [], deceptions = [], candleRequirementItems = [], backdrops = [];
    let startPosition = null, battlePosition = null, previewPosition = null, role = "dungeon", roleSeen = false, battleFloorSize = "free", battleFloorSizeSeen = false, battleFloorType = "battleRoom", battleFloorTypeSeen = false;
    for (const line of lines) {
        const split = line.indexOf("=");
        if (split < 1) throw new Error("[XANADU] Invalid mapdata record: " + line);
        const key = line.slice(0, split).trim();
        const value = line.slice(split + 1).trim();
        if (key === "placement") {
            const parts = value.split("|");
            if (parts.length !== 5 && parts.length !== 7) throw new Error("[XANADU] Placement record requires x|z|slot|direction|type and optional accessory type and rarity.");
            const [x, z, slot, direction, type, accessoryType, accessoryRarity] = parts;
            placements.push({ x: Number(x), z: Number(z), slot, direction: direction || null, type, ...(parts.length === 7 ? { accessoryType, accessoryRarity } : {}) });
        } else if (key === "role") {
            if (roleSeen || !["dungeon", "battleMap", "previewFloor"].includes(value)) throw new Error("[XANADU] Invalid or duplicate map role.");
            role = value; roleSeen = true;
        } else if (key === "battleFloorSize") {
            if (battleFloorSizeSeen || !["free", "3", "5", "7", "9", "11"].includes(value)) throw new Error("[XANADU] Invalid or duplicate Battle Floor size.");
            battleFloorSizeSeen = true; battleFloorSize = value;
        } else if (key === "battleFloorType") {
            if (battleFloorTypeSeen || !["battleRoom", "bossRoom", "stalkerRoom", "battleRoomDark"].includes(value)) throw new Error("[XANADU] Invalid or duplicate Battle Floor type.");
            if (value === "battleRoomDark") value = "stalkerRoom";
            battleFloorTypeSeen = true; battleFloorType = value;
        } else if (key === "previewPlayer") {
            if (previewPosition) throw new Error("[XANADU] Mapdata may contain only one Preview Player record.");
            const parts = value.split("|");
            if (parts.length !== 3) throw new Error("[XANADU] Preview Player record requires x|z|direction.");
            previewPosition = { x: Number(parts[0]), z: Number(parts[1]), direction: Number(parts[2]) };
        } else if (key === "battlePlayer") {
            if (battlePosition) throw new Error("[XANADU] Mapdata may contain only one Battle Player record.");
            const parts = value.split("|");
            if (parts.length !== 3) throw new Error("[XANADU] Battle Player record requires x|z|direction.");
            battlePosition = { x: Number(parts[0]), z: Number(parts[1]), direction: Number(parts[2]) };
        } else if (key === "start") {
            if (startPosition) throw new Error("[XANADU] Mapdata may contain only one Player start record.");
            const parts = value.split("|");
            if (parts.length !== 3) throw new Error("[XANADU] Start record requires x|z|direction.");
            startPosition = { x: Number(parts[0]), z: Number(parts[1]), direction: Number(parts[2]) };
        } else if (key === "deception") {
            const parts=value.split("|");
            if(parts.length!==2)throw new Error("[XANADU] Deception record requires target|state.");
            deceptions.push({target:parts[0],state:parts[1]});
        } else if (key === "candleRequirement") {
            const parts=value.split("|");
            if(parts.length!==3||!["all","sequence"].includes(parts[1])||!parts[2])throw new Error("[XANADU] Candle requirement record requires doorTarget|mode|candleTarget-list.");
            candleRequirementItems.push({target:parts[0],mode:parts[1],candles:parts[2].split(";")});
        } else if (key === "backdrop") {
            const parts=value.split("|");if(parts.length!==5)throw new Error("[XANADU] Backdrop record requires x|z|preset|height|depth.");const [x,z,preset,height,depth]=parts;backdrops.push({x:Number(x),z:Number(z),preset,height:Number(height),depth:Number(depth)});
        } else if (key === "wall") {
            const parts = value.split("|");
            if (parts.length !== 3) throw new Error("[XANADU] Wall record requires x|z|profile.");
            walls.push({ x: Number(parts[0]), z: Number(parts[1]), profile: parts[2] });
        } else if (key === "roomBounds") {
            const parts = value.split("|");
            if (parts.length !== 4 && parts.length !== 5) throw new Error("[XANADU] Room bounding box record requires x1|z1|x2|z2 and optional Room ID.");
            const [id, x1, z1, x2, z2] = parts.length === 5 ? parts : [null, ...parts];
            roomBounds.push({ ...(id ? { id } : {}), x1: Number(x1), z1: Number(z1), x2: Number(x2), z2: Number(z2) });
        } else if (key === "roomPolygon") {
            const parts = value.split("|");
            const id = parts[0].includes(",") ? null : parts.shift();
            const points = parts.map(part => part.split(",")).map(pair => ({ x: Number(pair[0]), z: Number(pair[1]) }));
            if (points.length < 3 || points.some(point => !Number.isInteger(point.x) || !Number.isInteger(point.z))) throw new Error("[XANADU] Invalid room polygon record.");
            roomBounds.push({ ...(id ? { id } : {}), points });
        } else if (key === "wallSegment") {
            const parts = value.split("|");
            if (parts.length !== 4) throw new Error("[XANADU] Wall segment record requires x1|z1|x2|z2 finite map-boundary coordinates.");
            walls.push({ kind: "segment", x1: Number(parts[0]), z1: Number(parts[1]), x2: Number(parts[2]), z2: Number(parts[3]) });
        } else if (key === "transition") {
            const parts = value.split("|");
            if (parts.length !== 10 && parts.length !== 11) throw new Error("[XANADU] Transition record requires ten fields plus optional generated-from ID.");
            const [id, kind, x, z, facing, x2, z2, destinationMap, destinationFloor, destinationTransition, generatedFrom] = parts;
            transitions.push({
                id, kind, x: Number(x), z: Number(z), facing,
                x2: x2 === "" ? null : Number(x2),
                z2: z2 === "" ? null : Number(z2),
                destination: destinationMap === "" && destinationFloor === "" && destinationTransition === ""
                    ? null
                    : { mapId: destinationMap || null, floor: destinationFloor === "" ? null : Number(destinationFloor), transitionId: destinationTransition || null },
                generatedFrom: generatedFrom || null
            });
        } else if (["width", "height", "voidDepth", "voidEdgeThickness", "voidMaterial", "wallHeight"].includes(key)) {
            if (values.has(key)) throw new Error("[XANADU] Duplicate mapdata field: " + key);
            values.set(key, key === "voidMaterial" ? value : Number(value));
        } else {
            throw new Error("[XANADU] Unknown mapdata record: " + key);
        }
    }
    for (const requirement of candleRequirementItems) {
        const door = deceptions.find(entry => entry.target === requirement.target && entry.state === "falseDoor");
        if (!door || door.candleRequirements) throw new Error("[XANADU] Candle requirements must uniquely reference an existing False Door record.");
        door.candleRequirements = { mode: requirement.mode, candles: requirement.candles };
    }
    const width = values.get("width"), height = values.get("height");
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 4 || height < 4 || width > 256 || height > 256) {
        throw new Error("[XANADU] Mapdata requires width and height from 4 to 256.");
    }
    const legacy = parseMapObjectData({
        format: "XANADU_DUNGEON_OBJECTS_V1", width, height,
        placements, walls, roomBounds, deceptions, backdrops, startPosition,
        voidSettings: {
            voidDepth: values.has("voidDepth") ? Number(values.get("voidDepth")) : undefined,
            voidEdgeThickness: values.has("voidEdgeThickness") ? Number(values.get("voidEdgeThickness")) : undefined,
            voidMaterial: values.get("voidMaterial")
        },
        wallHeight: values.has("wallHeight") ? Number(values.get("wallHeight")) : 3
    }, width, height, mapTiles, mapEdges);
    if (role !== "battleMap" && (battlePosition || battleFloorSizeSeen || battleFloorTypeSeen)) throw new Error("[XANADU] Battle Floor metadata requires a Battle Map floor.");
    if (role !== "battleMap" && Array.isArray(mapTiles) && mapTiles.some(tile => ["bossRoom", "stalkerRoom"].includes(tile.terrain))) throw new Error("[XANADU] Battle Room, Boss Room, and Stalker Room terrain require a Battle Map floor.");
    if (battlePosition && (role !== "battleMap" || !Number.isInteger(battlePosition.x) || !Number.isInteger(battlePosition.z) || !Number.isInteger(battlePosition.direction) || battlePosition.x < 0 || battlePosition.z < 0 || battlePosition.x >= width || battlePosition.z >= height || battlePosition.direction < 0 || battlePosition.direction > 3)) throw new Error("[XANADU] Battle Player marker is invalid for this map.");
    if (battlePosition && Array.isArray(mapTiles) && !mapTiles.some(tile => tile.x === battlePosition.x && tile.z === battlePosition.z && ["battleRoom", "bossRoom", "stalkerRoom"].includes(tile.terrain))) throw new Error("[XANADU] Battle Player must stand on Battle Room, Boss Room, or Stalker Room terrain.");
    if (role === "battleMap" && battleFloorSize !== "free" && Array.isArray(mapTiles)) {
        const size = Number(battleFloorSize), roomTiles = mapTiles.filter(tile => tile.terrain === battleFloorType);
        if (roomTiles.length !== size * size) throw new Error("[XANADU] Battle Floor preset does not match its saved tile footprint.");
        const xs = roomTiles.map(tile => tile.x), zs = roomTiles.map(tile => tile.z);
        if (Math.max(...xs) - Math.min(...xs) + 1 !== size || Math.max(...zs) - Math.min(...zs) + 1 !== size) throw new Error("[XANADU] Battle Floor preset must remain a complete square.");
    }
    if (role === "battleMap" && startPosition) throw new Error("[XANADU] Battle Maps cannot contain an exploration Player start.");
    if ((role === "previewFloor") !== !!previewPosition) throw new Error("[XANADU] Exactly one Preview Floor must contain exactly one Preview Player.");
    const previewTile = previewPosition ? mapTiles?.find(tile => tile.x === previewPosition.x && tile.z === previewPosition.z) : null;
    if (previewPosition && (!Number.isInteger(previewPosition.x) || !Number.isInteger(previewPosition.z) || !Number.isInteger(previewPosition.direction) || previewPosition.x < 0 || previewPosition.z < 0 || previewPosition.x >= width || previewPosition.z >= height || previewPosition.direction < 0 || previewPosition.direction > 3 || !["corridor", "room", "startRoom", "safeRoom"].includes(previewTile?.terrain))) throw new Error("[XANADU] Preview Player must stand on walkable terrain inside the Preview Floor.");
    const ids = new Set();
    const validKinds = new Set(["area", "up", "down"]);
    const validDirections = new Set(["north", "east", "south", "west"]);
    for (const transition of transitions) {
        if (!/^[A-Za-z0-9_-]+$/.test(transition.id) || ids.has(transition.id) ||
            !validKinds.has(transition.kind) || !Number.isInteger(transition.x) || !Number.isInteger(transition.z) ||
            transition.x < 0 || transition.z < 0 || transition.x >= width || transition.z >= height ||
            !validDirections.has(transition.facing)) {
            throw new Error("[XANADU] Invalid or duplicate transition identity, kind, position, or facing.");
        }
        ids.add(transition.id);
        if (transition.kind === "area") {
            if (!Number.isInteger(transition.x2) || !Number.isInteger(transition.z2) ||
                transition.x2 < 0 || transition.z2 < 0 || transition.x2 >= width || transition.z2 >= height ||
                (transition.x === transition.x2 && transition.z === transition.z2)) {
                throw new Error("[XANADU] Area Transition requires two distinct in-bounds line endpoints.");
            }
        } else if (transition.x2 !== null || transition.z2 !== null) {
            throw new Error("[XANADU] Stair transitions do not use line endpoints.");
        }
        if (transition.generatedFrom && !/^[A-Za-z0-9_-]+$/.test(transition.generatedFrom)) throw new Error("[XANADU] Invalid generated stair counterpart reference.");
        if (transition.destination) {
            const destination = transition.destination;
            if (destination.mapId && !/^[A-Za-z0-9_-]+$/.test(destination.mapId)) throw new Error("[XANADU] Invalid destination map ID.");
            if (destination.floor !== null && (!Number.isInteger(destination.floor) || destination.floor < 0)) throw new Error("[XANADU] Destination floor must be a non-negative integer.");
            if (destination.transitionId && !/^[A-Za-z0-9_-]+$/.test(destination.transitionId)) throw new Error("[XANADU] Invalid destination transition ID.");
            if (!destination.mapId && destination.floor === null && !destination.transitionId) throw new Error("[XANADU] Destination assignment is empty.");
        }
        Object.freeze(transition.destination);
        Object.freeze(transition);
    }
    return Object.freeze({
        format: "XANADU_MAPDATA_V1", width, height, role, battleFloorSize, battleFloorType, battlePosition: battlePosition ? Object.freeze(battlePosition) : null, previewPosition: previewPosition ? Object.freeze(previewPosition) : null,
        placements: legacy.placements, walls: legacy.walls, roomBounds: legacy.roomBounds, deceptions: legacy.deceptions, backdrops: legacy.backdrops, startPosition: legacy.startPosition,
        transitions: Object.freeze(transitions),
        voidSettings: legacy.voidSettings,
        wallHeight: legacy.wallHeight
    });
}

function validateDungeonFloorTransitions(floors) {
    if (!Array.isArray(floors) || floors.length < 1) throw new TypeError("[XANADU] Dungeon transition validation requires ordered floors.");
    const byFloor = floors.map((floor, index) => {
        if (!floor || floor.index !== index || !Array.isArray(floor.transitions)) throw new Error("[XANADU] Dungeon floors must provide ordered transition arrays.");
        return floor;
    });
    const generated = [];
    for (let index = 0; index < byFloor.length; index++) {
        for (const transition of byFloor[index].transitions) {
            if (transition.kind === "up" && index === byFloor.length - 1) throw new Error("[XANADU] UP Stairs cannot be placed on the bottom floor.");
            if (transition.kind === "down" && index === 0) throw new Error("[XANADU] DN Stairs cannot be placed on the top floor.");
            if (transition.kind === "up") {
                const counterpart = byFloor[index + 1].transitions.find(item => item.kind === "down" && item.x === transition.x && item.z === transition.z);
                if (!counterpart) generated.push(Object.freeze({ floor: index + 1, kind: "down", x: transition.x, z: transition.z, facing: transition.facing, generatedFrom: transition.id }));
            } else if (transition.kind === "down") {
                const counterpart = byFloor[index - 1].transitions.find(item => item.kind === "up" && item.x === transition.x && item.z === transition.z);
                if (!counterpart) generated.push(Object.freeze({ floor: index - 1, kind: "up", x: transition.x, z: transition.z, facing: transition.facing, generatedFrom: transition.id }));
            }
        }
    }
    return Object.freeze({ valid: true, generatedCounterparts: Object.freeze(generated) });
}


function buildDoorRuns(edges = []) {
    const groups = new Map();
    for (const edge of edges) {
        if (edge.type !== "locked" && edge.type !== "unlocked") continue;
        const direction = String(edge.direction || "").toLowerCase();
        const horizontal = direction === "north" || direction === "south";
        if (!horizontal && direction !== "east" && direction !== "west") continue;
        const axis = horizontal ? "horizontal" : "vertical";
        const fixed = direction === "north" ? edge.z : direction === "south" ? edge.z + 1 :
            direction === "west" ? edge.x : edge.x + 1;
        const start = horizontal ? edge.x : edge.z;
        const key = edge.type + ":" + axis + ":" + fixed;
        if (!groups.has(key)) groups.set(key, { axis, fixed, direction, edgeType: edge.type, starts: [] });
        groups.get(key).starts.push(start);
    }
    const doors = [];
    for (const group of groups.values()) {
        const starts = [...new Set(group.starts)].sort((a,b) => a-b);
        let run = [];
        const flush = () => {
            if (!run.length) return;
            const width = run.length;
            doors.push(Object.freeze({
                axis: group.axis, fixed: group.fixed, direction: group.direction,
                start: run[0], width,
                doorClass: width === 1 ? "single" : width === 2 ? "double" : "grand",
                keyType: group.edgeType === "locked" ? (width === 1 ? "rusty" : width === 2 ? "silver" : "boss") : null,
                unlocked: group.edgeType === "unlocked",
                segments: Object.freeze([...run])
            }));
            run = [];
        };
        for (const start of starts) {
            if (run.length && start !== run[run.length - 1] + 1) flush();
            run.push(start);
        }
        flush();
    }
    return Object.freeze(doors);
}


function createDungeonBuilder(options = {}) {
    const state = {
        initialized: true,
        lastPlan: null
    };

    const defaults = {
        tileSize: 1,
        wallHeight: 3,
        wallThickness: 0.18,
        floorThickness: 0.08,
        voidDepth: 2,
        voidEdgeThickness: 0.04
    };

    const configuration = Object.freeze({
        ...defaults,
        ...options
    });

    function buildPlan(floorTiles, planOptions = {}) {
        if (!Array.isArray(floorTiles) || floorTiles.length === 0) {
            throw new TypeError(
                "[XANADU] Dungeon Builder requires a nonempty floor tile array."
            );
        }

        const tiles = floorTiles.map(normalizeTile);
        const occupied = new Set();

        for (const tile of tiles) {
            occupied.add(tileKey(tile.x, tile.z));
        }

        if (occupied.size !== tiles.length) {
            throw new Error(
                "[XANADU] Dungeon layout contains duplicate floor tiles."
            );
        }

        const settings = {
            ...configuration,
            ...planOptions
        };
        const voidTiles = Array.isArray(planOptions.voidTiles)
            ? planOptions.voidTiles.map(normalizeTile)
            : [];
        const voidKeys = new Set(voidTiles.map(tile => tileKey(tile.x, tile.z)));
        if (voidKeys.size !== voidTiles.length) {
            throw new Error("[XANADU] Dungeon layout contains duplicate void cells.");
        }
        if (voidTiles.some(tile => occupied.has(tileKey(tile.x, tile.z)))) {
            throw new Error("[XANADU] A dungeon cell cannot contain both floor and void geometry.");
        }
        if (!Number.isFinite(settings.voidDepth) || settings.voidDepth <= 0 ||
            !Number.isFinite(settings.voidEdgeThickness) || settings.voidEdgeThickness <= 0) {
            throw new TypeError("[XANADU] Void depth and edge thickness must be positive numbers.");
        }

        const floors = [];
        const voids = voidTiles.map(tile => ({
            type: "void",
            x: tile.x,
            z: tile.z,
            size: settings.tileSize,
            depth: settings.voidDepth
        }));
        const walls = [];
        const voidEdges = [];

        for (const tile of tiles) {
            floors.push({
                type: "floor",
                x: tile.x,
                z: tile.z,
                terrain: tile.terrain,
                size: settings.tileSize,
                thickness: settings.floorThickness
            });

            for (const direction of DIRECTIONS) {
                const neighborKey = tileKey(
                    tile.x + direction.dx,
                    tile.z + direction.dz
                );

                if (occupied.has(neighborKey)) {
                    continue;
                }

                let x = tile.x;
                let z = tile.z;

                if (direction.name === "north") {
                    z -= settings.tileSize / 2;
                } else if (direction.name === "south") {
                    z += settings.tileSize / 2;
                } else if (direction.name === "east") {
                    x += settings.tileSize / 2;
                } else if (direction.name === "west") {
                    x -= settings.tileSize / 2;
                }

                if (voidKeys.has(neighborKey)) {
                    voidEdges.push({
                        type: "void-edge",
                        direction: direction.name,
                        x,
                        z,
                        tileX: tile.x,
                        tileZ: tile.z,
                        width: settings.tileSize,
                        height: settings.voidDepth,
                        thickness: settings.voidEdgeThickness
                    });
                } else {
                    walls.push({
                        type: "wall",
                        direction: direction.name,
                        x,
                        z,
                        tileX: tile.x,
                        tileZ: tile.z,
                        width: settings.tileSize,
                        height: settings.wallHeight,
                        thickness: settings.wallThickness
                    });
                }
            }
        }

        const plan = {
            version: DUNGEON_BUILDER_VERSION,
            tileSize: settings.tileSize,
            wallHeight: settings.wallHeight,
            wallThickness: settings.wallThickness,
            voidDepth: settings.voidDepth,
            floorCount: floors.length,
            wallCount: walls.length,
            voidCount: voids.length,
            voidEdgeCount: voidEdges.length,
            floors,
            voids,
            voidEdges,
            walls,
            profileWalls: [],
            createdAt: Date.now()
        };

        state.lastPlan = plan;

        return plan;
    }


    function buildMapPlan(mapData, planOptions = {}) {
        if (
            !mapData ||
            mapData.format !== "XANADU_DUNGEON_MAP_V1" ||
            !Array.isArray(mapData.tiles) ||
            !Array.isArray(mapData.edges)
        ) {
            throw new TypeError("[XANADU] Dungeon Builder requires decoded Xanadu map data.");
        }

        const plan = buildPlan(mapData.tiles, { ...planOptions, voidTiles: mapData.voids || [] });
        const edgeKeys = new Set(
            mapData.edges.map(edge => `${edge.x},${edge.z},${edge.direction}`)
        );

        plan.walls = plan.walls.filter(wall =>
            !edgeKeys.has(`${wall.tileX},${wall.tileZ},${wall.direction}`)
        );
        const edgePlacements = mapData.edges.map(edge => ({
            x: edge.x,
            z: edge.z,
            slot: "edge",
            direction: edge.direction,
            objectType: edge.type
        }));
        const objectPlacements = Array.isArray(mapData.placements)
            ? mapData.placements.map(placement => ({
                x: placement.x,
                z: placement.z,
                slot: placement.slot,
                direction: placement.direction || null,
                objectType: placement.type,
                ...(placement.type === "chest" ? { accessoryType: placement.accessoryType || "random", accessoryRarity: placement.accessoryRarity || "random" } : {})
            }))
            : [];
        plan.wallHeight = planOptions.wallHeight ?? mapData.wallHeight ?? mapData.architecturalProfile?.wallHeight ?? plan.wallHeight;
        if (!Number.isInteger(plan.wallHeight) || plan.wallHeight < 1 || plan.wallHeight > 20) throw new RangeError("[XANADU] Authored wall height must be a whole number from 1 to 20.");
        plan.profileWalls = (Array.isArray(mapData.walls) ? mapData.walls : []).filter(wall => wall.kind !== "segment").map(wall => ({ x: wall.x, z: wall.z, profile: wall.profile, tileSize: plan.tileSize, height: plan.wallHeight, thickness: plan.wallThickness }));
        plan.lineSegmentWalls = (Array.isArray(mapData.walls) ? mapData.walls : []).filter(wall => wall.kind === "segment").map(wall => ({ x1: wall.x1, z1: wall.z1, x2: wall.x2, z2: wall.z2, height: plan.wallHeight, thickness: plan.wallThickness }));
        plan.wallCount = plan.walls.length + plan.profileWalls.length + plan.lineSegmentWalls.length;
        plan.placements = [...edgePlacements, ...objectPlacements];
        plan.doors = buildDoorRuns(mapData.edges);
        plan.mapId = mapData.id || null;
        plan.mapWidth = mapData.width;
        plan.mapHeight = mapData.height;
        plan.placementCount = plan.placements.length;
        plan.transitions = Array.isArray(mapData.transitions) ? mapData.transitions : [];
        plan.mapMap = mapData.mapMap || null;

        // Door runs are generated from consecutive red locked and green unlocked edge markers.
        // Yellow wall Yōma runs and room-sidecar markers are consumed by CORE.
        const unsupportedPlacements = edgePlacements.filter(
            placement => !["yoma", "locked", "unlocked"].includes(placement.objectType)
        );
        plan.missingObjectTypes = Object.freeze([
            ...new Set(unsupportedPlacements.map(placement => placement.objectType))
        ]);

        plan.warnings = unsupportedPlacements.length > 0
            ? Object.freeze([
                Object.freeze({
                    code: "MAP_OBJECTS_NOT_INSTANTIATED",
                    severity: "warning",
                    count: unsupportedPlacements.length,
                    objectTypes: plan.missingObjectTypes,
                    message:
                        `${unsupportedPlacements.length} map marker(s) were decoded, but their runtime instances are not implemented yet.`
                })
            ])
            : Object.freeze([]);

        state.lastPlan = plan;
        return plan;
    }

    function getLastPlan() {
        return state.lastPlan;
    }

    function getStatus() {
        return Object.freeze({
            initialized: state.initialized,
            version: DUNGEON_BUILDER_VERSION,
            hasPlan: Boolean(state.lastPlan),
            floorCount: state.lastPlan?.floorCount || 0,
            wallCount: state.lastPlan?.wallCount || 0
        });
    }

    function shutdown() {
        state.lastPlan = null;
        state.initialized = false;
    }

    return Object.freeze({
        buildPlan,
        buildMapPlan,
        parseMapImageData,
        parseMapBitmap,
        parseMapObjectData,
        parseMapDataText,
        parseDungeonManifestText,
        parseXmapBuffer,
        encodeXmapBuffer,
        validateDungeonFloorTransitions,
        buildDoorRuns,
        getLastPlan,
        getStatus,
        shutdown
    });
}

const DUNGEON_BUILDER = Object.freeze({
    version: DUNGEON_BUILDER_VERSION,
    create: createDungeonBuilder,
    parseMapImageData,
    parseMapBitmap,
    parseMapObjectData,
    parseMapDataText,
    parseDungeonManifestText,
    parseXmapBuffer,
    encodeXmapBuffer,
    validateDungeonFloorTransitions,
    buildDoorRuns
});

export {
    DUNGEON_BUILDER_VERSION,
    DIRECTIONS,
    createDungeonBuilder,
    parseMapImageData,
    parseMapBitmap,
    parseMapObjectData,
    parseMapDataText,
    parseDungeonManifestText,
    parseXmapBuffer,
    encodeXmapBuffer,
    validateDungeonFloorTransitions,
    buildDoorRuns,
    DUNGEON_BUILDER
};

export default DUNGEON_BUILDER;
