# Changelog

## 2026-12-22

### Combat, progression, and inventory

Merged in [PR #2](https://github.com/ArcWerkz/Xanadu/pull/2) — *Implement exploration, combat, XP, and Spellbook updates*.

- Added size-based Player XP rewards for defeated Yōma: Small 2, Medium 4, Large 6, and X-Large 8 XP. An active living Cursed Mirror participant halves the award.
- Defined Onmyōji's Seal: consumes all current MP, has a 3-turn cooldown and a 40% instant-kill chance, excludes Boss and Swarm targets, and costs the Player 1 HP on a miss.
- Added Doggo's Form 3 Bite follow-up after positive direct Player damage to a living enemy. The follow-up is limited to a live Doggo participant at Form 3 or higher; damage-over-time and companion damage do not trigger it.
- Gated Doggo's Pester response passive behind Form 5.
- Added Guard as a player-selected ability for the Player, Doggo, and friendly Charm Yōma. Guard consumes the acting character's action and caps incoming damage at 1 per hit during the following enemy turn; it expires at round end.
- Changed the exploration back input (S / ArrowDown) to turn the Player around rather than move backward. Extended Inspect to scan one tile ahead and then two tiles ahead, nearest first.
- Added Spellbook inventory context actions: READ displays the selected book's Spells and Conditions; TRANSMOG converts the selected Spellbook into one Talisman. Selected-item targeting supports inventories containing multiple Spellbooks.

### Files changed

- `Authorities/00_CORE/CORE_ENTRY.js` — XP awards, Doggo Bite/Pester gates, Seal resolution, and selected-Spellbook Transmog command.
- `Authorities/01_WORLD/WORLD_INSTANCE.js` — back-input turning and extended Inspect range.
- `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js` — Guard added to all eight Charm Yōma profiles.
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js` — Seal target exclusions and 40% instant-kill chance.
- `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` — Spellbook READ / TRANSMOG context actions and selected-item support.

### Validation

- Automated tests were not run for this change set.
