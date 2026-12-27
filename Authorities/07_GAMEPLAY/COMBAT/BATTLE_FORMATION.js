
/*
 * XANADU — BATTLE FORMATION
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/BATTLE_FORMATION.js
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Calculate enemy formation positions.
 * - Arrange enemy models in a first-person battle view.
 * - Account for enemy size and model dimensions.
 * - Provide orientation and spacing data to presentation systems.
 *
 * Exclusions:
 * - No player or companion models.
 * - No Yōma-specific imports or definitions.
 * - No model generation or instantiation.
 * - No camera manipulation.
 * - No world placement.
 * - No combat logic.
 *
 * Coordinates:
 * - Formation coordinates are relative to the battle view.
 * - X: horizontal, positive right.
 * - Y: vertical, positive up.
 * - Z: depth, negative forward into the scene.
 * - Yaw: enemies face toward the player.
 */

const AUTHORITY_ID = "BATTLE_FORMATION";
const AUTHORITY_VERSION = "1.0.0";

const DEFAULTS = Object.freeze({
    maximumColumns: 3,
    horizontalSpacing: 1.8,
    verticalSpacing: 0,
    depthSpacing: 0.65,
    baseDepth: -5,
    floorHeight: 0,
    maximumWidth: 10,
    maximumRows: 4
});

const SIZE_PROFILES = Object.freeze({
    Small: Object.freeze({
        width: 0.9,
        height: 1.8,
        depth: 0.8
    }),
    Medium: Object.freeze({
        width: 1.5,
        height: 2.4,
        depth: 1.3
    }),
    Large: Object.freeze({
        width: 2.4,
        height: 2.8,
        depth: 2.0
    }),
    "X-Large": Object.freeze({
        width: 3.8,
        height: 3.2,
        depth: 3.0
    }),
    Unknown: Object.freeze({
        width: 1.5,
        height: 2.4,
        depth: 1.3
    })
});

function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}

function isPositiveNumber(value) {
    return isFiniteNumber(value) && value > 0;
}

function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
}

function normalizeDimensions(input = {}) {
    const profile = SIZE_PROFILES[input.size] ?? SIZE_PROFILES.Unknown;

    return {
        width: isPositiveNumber(input.width)
            ? input.width
            : profile.width,
        height: isPositiveNumber(input.height)
            ? input.height
            : profile.height,
        depth: isPositiveNumber(input.depth)
            ? input.depth
            : profile.depth
    };
}

function normalizeEnemy(input, index) {
    if (!input || typeof input !== "object") {
        throw new TypeError(
            `Enemy at index ${index} must be an object.`
        );
    }

    if (
        typeof input.id !== "string" ||
        input.id.trim().length === 0
    ) {
        throw new TypeError(
            `Enemy at index ${index} requires a non-empty id.`
        );
    }

    return {
        id: input.id.trim(),
        name: typeof input.name === "string"
            ? input.name
            : input.id,
        size: input.size ?? "Unknown",
        dimensions: normalizeDimensions(input),
        scale: isPositiveNumber(input.scale)
            ? input.scale
            : 1
    };
}

function calculateColumnCount(enemyCount, maximumColumns) {
    return Math.min(enemyCount, maximumColumns);
}

function calculateRowCount(enemyCount, columns) {
    return Math.ceil(enemyCount / columns);
}

function calculateFormation(enemies, options = {}) {
    if (!Array.isArray(enemies)) throw new TypeError("Formation enemies must be an array.");
    if (!enemies.length) return { enemyCount: 0, rowCount: 0, columnCount: 0, positions: [], bounds: { width: 0, height: 0, depth: 0 } };
    const maximumColumns = isFiniteNumber(options.maximumColumns) ? clamp(Math.floor(options.maximumColumns), 1, 12) : DEFAULTS.maximumColumns;
    const horizontalSpacing = isPositiveNumber(options.horizontalSpacing) ? options.horizontalSpacing : DEFAULTS.horizontalSpacing;
    const depthSpacing = isPositiveNumber(options.depthSpacing) ? options.depthSpacing : DEFAULTS.depthSpacing;
    const baseDepth = isFiniteNumber(options.baseDepth) ? options.baseDepth : DEFAULTS.baseDepth;
    const floorHeight = isFiniteNumber(options.floorHeight) ? options.floorHeight : DEFAULTS.floorHeight;
    const maximumWidth = isPositiveNumber(options.maximumWidth) ? options.maximumWidth : DEFAULTS.maximumWidth;
    // Pack by real scaled widths; never cap reported width while models spill beyond it.
    const rowGroups = [];
    let cursor = 0;
    while (cursor < enemies.length) {
        const row = []; let width = 0;
        while (cursor < enemies.length && row.length < maximumColumns) {
            const enemy = enemies[cursor], enemyWidth = enemy.dimensions.width * enemy.scale;
            const nextWidth = width + (row.length ? horizontalSpacing : 0) + enemyWidth;
            if (row.length && nextWidth > maximumWidth + 1e-8) break;
            if (!row.length && enemyWidth > maximumWidth + 1e-8) throw new RangeError(`Yōma ${enemy.id} exceeds maximum formation width.`);
            row.push(enemy); width = nextWidth; cursor += 1;
        }
        if (!row.length) throw new Error("Battle Formation could not place the next Yōma.");
        rowGroups.push({ enemies: row, width });
    }
    const positions = []; let maximumFormationWidth = 0, maximumFormationHeight = 0, maximumFormationDepth = 0;
    const depthSign = baseDepth < 0 ? -1 : 1;
    let rowFront = null;
    for (let rowIndex = 0; rowIndex < rowGroups.length; rowIndex += 1) {
        const group = rowGroups[rowIndex];
        maximumFormationWidth = Math.max(maximumFormationWidth, group.width);
        const rowDepth = Math.max(...group.enemies.map(enemy => enemy.dimensions.depth * enemy.scale));
        if (rowFront === null) rowFront = baseDepth - depthSign * rowDepth / 2;
        let currentX = -group.width / 2;
        for (let column = 0; column < group.enemies.length; column += 1) {
            const enemy = group.enemies[column], width = enemy.dimensions.width * enemy.scale;
            const height = enemy.dimensions.height * enemy.scale, depth = enemy.dimensions.depth * enemy.scale;
            const z = rowFront + depthSign * depth / 2;
            positions.push({
                id: enemy.id, name: enemy.name, size: enemy.size,
                slot: { row: rowIndex + 1, column: column + 1, index: positions.length },
                position: { x: currentX + width / 2, y: floorHeight, z },
                rotation: { x: 0, y: Math.PI, z: 0 },
                scale: enemy.scale, dimensions: { width, height, depth }
            });
            maximumFormationHeight = Math.max(maximumFormationHeight, height);
            maximumFormationDepth = Math.max(maximumFormationDepth, Math.abs(z) + depth / 2);
            currentX += width + horizontalSpacing;
        }
        rowFront += depthSign * (rowDepth + depthSpacing);
    }
    return {
        enemyCount: enemies.length, rowCount: rowGroups.length,
        columnCount: Math.max(...rowGroups.map(group => group.enemies.length)), positions,
        bounds: { width: maximumFormationWidth, height: maximumFormationHeight, depth: maximumFormationDepth }
    };
}

export function createBattleFormationAuthority() {
    let initialized = false;
    let started = false;
    let context = null;

    let configuration = {
        ...DEFAULTS
    };

    function configure(options = {}) {
        if (!options || typeof options !== "object") {
            throw new TypeError(
                "Formation configuration must be an object."
            );
        }

        const next = {
            ...configuration
        };

        for (const key of [
            "maximumColumns",
            "horizontalSpacing",
            "verticalSpacing",
            "depthSpacing",
            "baseDepth",
            "floorHeight",
            "maximumWidth",
            "maximumRows"
        ]) {
            if (options[key] === undefined) continue;

            if (!isFiniteNumber(options[key])) {
                throw new TypeError(
                    `Invalid formation setting: ${key}`
                );
            }

            next[key] = options[key];
        }

        if (
            !Number.isInteger(next.maximumColumns) ||
            next.maximumColumns < 1 ||
            next.maximumColumns > 12
        ) {
            throw new RangeError(
                "maximumColumns must be an integer between 1 and 12."
            );
        }

        if (
            !Number.isInteger(next.maximumRows) ||
            next.maximumRows < 1
        ) {
            throw new RangeError(
                "maximumRows must be a positive integer."
            );
        }

        if (
            !isPositiveNumber(next.horizontalSpacing) ||
            !isPositiveNumber(next.depthSpacing) ||
            !isPositiveNumber(next.maximumWidth)
        ) {
            throw new RangeError(
                "Spacing and maximumWidth must be positive."
            );
        }

        configuration = next;

        return getConfiguration();
    }

    function getConfiguration() {
        return { ...configuration };
    }

    function calculate(enemies, options = {}) {
        const normalized = enemies.map(normalizeEnemy);

        const settings = {
            ...configuration,
            ...options
        };

        const formation = calculateFormation(
            normalized,
            settings
        );

        if (formation.rowCount > settings.maximumRows) {
            throw new RangeError(
                `Formation requires ${formation.rowCount} rows; maximum is ${settings.maximumRows}.`
            );
        }

        return formation;
    }

    async function initialize(runtimeContext) {
        if (initialized) return getStatus();

        context = runtimeContext ?? null;
        initialized = true;

        console.info(
            "[XANADU] Battle Formation initialized."
        );

        return getStatus();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Battle Formation must be initialized first."
            );
        }

        if (started) return getStatus();

        started = true;

        console.info(
            "[XANADU] Battle Formation ready."
        );

        return getStatus();
    }

    async function shutdown() {
        context = null;
        started = false;
        initialized = false;

        console.info(
            "[XANADU] Battle Formation shut down."
        );
    }

    function getStatus() {
        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            configuration: getConfiguration()
        };
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        calculate,
        configure,
        getConfiguration,
        getStatus
    });
}

export const BATTLE_FORMATION_AUTHORITY =
    createBattleFormationAuthority();

export const initialize = (...args) =>
    BATTLE_FORMATION_AUTHORITY.initialize(...args);

export const start = (...args) =>
    BATTLE_FORMATION_AUTHORITY.start(...args);

export const shutdown = (...args) =>
    BATTLE_FORMATION_AUTHORITY.shutdown(...args);

export const calculate = (...args) =>
    BATTLE_FORMATION_AUTHORITY.calculate(...args);

export const configure = (...args) =>
    BATTLE_FORMATION_AUTHORITY.configure(...args);

export const getConfiguration = (...args) =>
    BATTLE_FORMATION_AUTHORITY.getConfiguration(...args);

export const getStatus = (...args) =>
    BATTLE_FORMATION_AUTHORITY.getStatus(...args);

export default BATTLE_FORMATION_AUTHORITY;
