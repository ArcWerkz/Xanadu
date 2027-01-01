/**
 * CHARM_YOMA_EFFECT_AUDIT.js
 *
 * Registry of Charm Yōma profile declarations that have a concrete
 * runtime execution path. New profile effects or skills must be added
 * here only after their executor is implemented and tested.
 */
export const CHARM_YOMA_RUNTIME_EFFECT_IDS = Object.freeze([
    "player_mp_regeneration",
    "companion_double_damage",
    "gold_cost",
    "random_target_damage",
    "combat_departure",
    "enemy_hit_retaliation",
    "encounter_frequency_reduction",
    "combat_damage_reduction",
    "double_kill_gold",
    "half_experience",
    "enemy_attention",
    "shatter_on_death"
]);

export const CHARM_YOMA_RUNTIME_SKILL_IDS = Object.freeze([
    "needle_rain",
    "snipe",
    "gnash",
    "devour"
]);

export function getUnresolvedCharmProfileEntries(profiles) {
    const entries = Array.isArray(profiles) ? profiles : Object.values(profiles || {});
    const supportedEffects = new Set(CHARM_YOMA_RUNTIME_EFFECT_IDS);
    const supportedSkills = new Set(CHARM_YOMA_RUNTIME_SKILL_IDS);
    const unresolved = [];

    for (const profile of entries) {
        if (!profile || typeof profile !== "object") continue;
        for (const effect of Array.isArray(profile.effects) ? profile.effects : []) {
            if (!effect || typeof effect.id !== "string" || !supportedEffects.has(effect.id)) {
                unresolved.push({
                    profileId: profile.id || "unknown",
                    profileName: profile.name || profile.id || "Unknown Charm Yōma",
                    kind: "effect",
                    id: effect?.id || "missing_effect_id",
                    trigger: effect?.trigger || "unspecified"
                });
            }
        }
        for (const skillId of Array.isArray(profile.skills) ? profile.skills : []) {
            if (typeof skillId !== "string" || !supportedSkills.has(skillId)) {
                unresolved.push({
                    profileId: profile.id || "unknown",
                    profileName: profile.name || profile.id || "Unknown Charm Yōma",
                    kind: "skill",
                    id: typeof skillId === "string" ? skillId : "invalid_skill_id",
                    trigger: "companion_action"
                });
            }
        }
    }
    return unresolved;
}
