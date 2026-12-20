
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

function calculateRowWidth(enemies, spacing, maximumWidth) {
    if (enemies.length === 0) return 0;

    const totalEnemyWidth = enemies.reduce(
        (sum, enemy) =>
            sum + enemy.dimensions.width * enemy.scale,
        0
    );

    const totalSpacing = Math.max(0, enemies.length - 1) * spacing;

    return Math.min(
        maximumWidth,
        totalEnemyWidth + totalSpacing
    );
}

function calculateFormation(enemies, options = {}) {
    if (!Array.isArray(enemies)) {
        throw new TypeError("Formation enemies must be an array.");
    }

    if (enemies.length === 0) {
        return {
            enemyCount: 0,
            rowCount: 0,
            columnCount: 0,
            positions: [],
            bounds: {
                width: 0,
                height: 0,
                depth: 0
            }
        };
    }

    const maximumColumns = isFiniteNumber(options.maximumColumns)
        ? clamp(Math.floor(options.maximumColumns), 1, 12)
        : DEFAULTS.maximumColumns;

    const horizontalSpacing = isPositiveNumber(options.horizontalSpacing)
        ? options.horizontalSpacing
        : DEFAULTS.horizontalSpacing;

    const depthSpacing = isPositiveNumber(options.depthSpacing)
        ? options.depthSpacing
        : DEFAULTS.depthSpacing;

    const baseDepth = isFiniteNumber(options.baseDepth)
        ? options.baseDepth
        : DEFAULTS.baseDepth;

    const floorHeight = isFiniteNumber(options.floorHeight)
        ? options.floorHeight
        : DEFAULTS.floorHeight;

    const maximumWidth = isPositiveNumber(options.maximumWidth)
        ? options.maximumWidth
        : DEFAULTS.maximumWidth;

    const columns = calculateColumnCount(
        enemies.length,
        maximumColumns
    );

    const rows = calculateRowCount(
        enemies.length,
        columns
    );

    const positions = [];

    let maximumFormationWidth = 0;
    let maximumFormationHeight = 0;
    let maximumFormationDepth = 0;

    for (let row = 0; row < rows; row += 1) {
        const rowStart = row * columns;
        const rowEnemies = enemies.slice(
            rowStart,
            rowStart + columns
        );

        const rowWidth = calculateRowWidth(
            rowEnemies,
            horizontalSpacing,
            maximumWidth
        );

        maximumFormationWidth = Math.max(
            maximumFormationWidth,
            rowWidth
        );

        let currentX = -rowWidth / 2;

        for (let column = 0; column < rowEnemies.length; column += 1) {
            const enemy = rowEnemies[column];

            const width = enemy.dimensions.width * enemy.scale;
            const height = enemy.dimensions.height * enemy.scale;
            const depth = enemy.dimensions.depth * enemy.scale;

            const x = currentX + width / 2;
            const z = baseDepth - row * (
                depth + depthSpacing
            );

            positions.push({
                id: enemy.id,
                name: enemy.name,
                size: enemy.size,

                slot: {
                    row: row + 1,
                    column: column + 1,
                    index: positions.length
                },

                position: {
                    x,
                    y: floorHeight,
                    z
                },

                rotation: {
                    x: 0,
                    y: Math.PI,
                    z: 0
                },

                scale: enemy.scale,

                dimensions: {
                    width,
                    height,
                    depth
                }
            });

            maximumFormationHeight = Math.max(
                maximumFormationHeight,
                height
            );

            maximumFormationDepth = Math.max(
                maximumFormationDepth,
                Math.abs(z) + depth / 2
            );

            currentX += width + horizontalSpacing;
        }
    }

    return {
        enemyCount: enemies.length,
        rowCount: rows,
        columnCount: columns,

        positions,

        bounds: {
            width: maximumFormationWidth,
            height: maximumFormationHeight,
            depth: maximumFormationDepth
        }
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
