# Character Creation

**Project:** XANADU  
**Branch:** `Data/Hero`  
**Purpose:** Create a test character and use it to verify the character-card authoring and profile workflow.  
**Audience:** Anyone building or checking a Hero without editing gameplay authority code.

---

## 1. What you are building

XANADU separates a character's identity from its movement data. The intended character package is assembled from two source cards:

1. **Character Identity Card (`.xchar`)** — who the character is, their class, build, skills, starting values, optional equipment and Companion, and presentation.
2. **Movement Card (`.xmove`)** — the character's authored base locomotion profiles and compatible humanoid rig.
3. **Character Profile (`.xprofile`)** — binds the Identity Card to a Movement Card and selects the movement profile to use.

The profile is the paired package used by the Performance character-selection test path. It does not merge the two source cards, rewrite them, or make their authoring data runtime-ready by itself.

**Important current integration note:** the repository currently contains a mismatch between the documented Identity Card prototype and the linked authoring page. `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html` currently redirects to `CLASS_CREATURE_AUTHORING.html`. That integrated Hero/Companion/Creature Studio exports a `xanadu.character-authoring` JSON package; it does not export the `.xchar` Identity Card expected by Character Profile Builder. The separate Character Card schema and prototype are present in the repository history/dossier, but the current redirect means the documented Identity Card export path is not exposed by that page. This guide identifies the exact boundary rather than pretending the entire path is already connected.

You can still use the integrated Studio to author and export a Hero roster record, and you can independently test the Movement Card Builder. To complete the paired `.xprofile` flow, a valid `.xchar` file is also required.

## 2. The tools and what each one does

The workflow uses the following tools. Open them from the repository after serving the project over HTTP, or from the published GitHub Pages site if that branch is deployed.

| Order | Tool | Location | Plain-language function |
|---:|---|---|---|
| 1 | Character Authoring Studio | `Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html` | Authors the class catalogue, Hero roster records, Companions, creatures, and pending skill/condition definitions. Imports and exports an authoring JSON package. |
| 2 | Skill Pool | `Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js` | The canonical list of skill and condition IDs and names. The Studio uses it to populate skill selectors. It does not make a skill executable. |
| 3 | Skill Ledger | `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js` | Stores declarative skill and condition rules such as costs, targets, and effects. It is not the runtime executor. |
| 4 | Authoring Publisher | `Authorities/07_GAMEPLAY/publish-character-authoring.mjs` | A command-line tool that validates an exported authoring package and adds pending skill/condition identities and rules to the Pool and Ledger. |
| 5 | Character Card Schema | `Authorities/07_GAMEPLAY/CHARACTER_CARD_SCHEMA.mjs` | Defines and validates the expected Character Identity Card data structure (`xanadu.character-card`, version `0.2.0`). |
| 6 | Locomotion Tuner | `Data/Hero/LOCOMOTION_TUNER.html` | Authors base gait, turns, anatomy response, pose keys, and step-based movement tracks. Exports clean movement JSON. |
| 7 | Movement Card Builder | `Data/Hero/MOVEMENT_CARD_BUILDER.html` | Loads the Tuner's clean movement JSON, adds Movement Card identity and profile references, validates it, and exports `.xmove`. |
| 8 | Movement Card Schema | `Authorities/07_GAMEPLAY/MOVEMENT_CARD_SCHEMA.mjs` | Validates the Movement Card, source movement data, rig declaration, profile slots, and the exclusion of gameplay procedural modifiers. |
| 9 | Character Profile Builder | `Data/Hero/CHARACTER_PROFILE_BUILDER.html` | Loads an Identity Card and Movement Card, checks their structure, selects a movement profile, and exports the paired `.xprofile`. |
| 10 | Performance Character Select | Performance / `garbage-collection` | Loads a validated `.xprofile` for the actual paired-card runtime test. The Character Select screen also documents a legacy test-pair path for migration testing. |

### What is not a tool

- The **Skill Pool** and **Skill Ledger** are data authorities, not editors.
- The **Character Card Schema** and **Movement Card Schema** are validators and data contracts, not visual builders.
- The **Character Profile** is a package that binds cards; it is not a third editable character definition.
- The **runtime authorities** decide whether a selected skill or character can actually act in the game.

## 3. Before you start

1. Work on the intended branch: `Data/Hero`.
2. Keep the exported files together in one working folder. Do not overwrite the only copy of a previous export.
3. Use a current browser with JavaScript modules enabled.
4. Serve the repository over HTTP. From the repository root, for example:

   ```bash
   python -m http.server 8000
   ```

5. Open the tool using its local HTTP address, for example:
   - `http://localhost:8000/Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html`
   - `http://localhost:8000/Data/Hero/LOCOMOTION_TUNER.html`

Do not rely on opening the HTML files directly with `file://`. These pages import JavaScript modules, and browsers may block those imports when the page is opened as a local file.

## 4. Step-by-step: author a Hero in Character Authoring Studio

Open:

`Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html`

The Studio has six tabs:

1. **Hero**
2. **Class**
3. **Companion**
4. **Creature**
5. **Skills & Conditions**
6. **Roster**

The Studio maintains a working session in browser memory. Export the authoring package to preserve the session. Use Import to restore a previously exported package.

### 4.1 Class tab — choose or create the class first

For a first functional test, use one of the existing canonical classes. This avoids introducing custom-class integration as a second variable.

The canonical class catalogue is read from `PLAYER_CLASS_HIERARCHY` in the Skill Ledger. The Class tab displays:

- Class name and ID.
- Abilities.
- Combat actions.
- Disciplines and their associated skill IDs.

To create a custom class instead:

1. Enter **Class name**.
2. Enter a unique **Class ID**. The suggested format is lowercase snake_case, such as `field_guard`.
3. Enter **Abilities** as Skill Pool IDs, one per line or comma-separated. Leave blank if there are none.
4. Enter **Combat actions** as Skill Pool IDs, one per line or comma-separated.
5. Enter each Discipline on its own line using this exact pattern:

   ```text
   discipline_id: Discipline Name | skill_one, skill_two
   ```

6. Select **ADD CLASS**.
7. Confirm that the new class appears in the Class catalogue and is available in the Hero tab.

A custom class created here is an authoring-catalogue record. It is not automatically registered as a playable class in the gameplay runtime or in the separate Character Card schema, which currently recognizes six canonical Player classes.

### 4.2 Hero tab — fill in the character

The Hero tab contains three groups.

#### A. Hero identity and gameplay

| Field | What belongs here | Example |
|---|---|---|
| Name | Display name of the character | `Mara Venn` |
| Hero ID | Unique machine-readable ID; use lowercase snake_case | `mara_venn` |
| Class | Select a class from the shared class catalogue | `Brawler` |
| Level | Whole number, at least 1 | `1` |
| HP | Starting HP value | `10` |
| MP | Starting MP value | `5` |
| WIT | Numeric base stat | `1` |
| SOUL | Numeric base stat | `1` |
| MIGHT | Numeric base stat | `2` |
| HUMANITY | Numeric base stat | `1` |
| Minimal lore / selection description | Optional short description | `A disciplined close-range fighter.` |

The Studio's Hero roster record stores these values as numeric fields. The four stats are WIT, SOUL, MIGHT, and HUMANITY.

#### B. Abilities, actions and disciplines

When you select a class, the Studio displays that class's existing:

- Abilities.
- Combat actions.
- Disciplines.

These are pulled from the selected class catalogue. Do not re-enter the class's catalogue data into the Hero record.

Next:

1. Review the class summary.
2. Leave selected Disciplines checked, or uncheck any that should not be part of this Hero's build.
3. Choose a value from **Available skill**.
4. Choose the intended **Skill role** shown by the form.
5. Select **ADD TO HERO**.
6. Confirm the skill appears in the Hero skill list.

**Current UI limitation:** the Studio stores the selected Hero skill IDs in the Hero roster record, but the visible Skill role selector is not currently included in that saved record. Do not rely on the selected role being preserved in the exported Hero data. The selected class and skill IDs are preserved.

For a first test, use an existing canonical skill rather than creating a new one. This keeps the test focused on the card and profile data path.

#### C. Companion and field state

| Field | Function | Example |
|---|---|---|
| Starting Companion | Select a Companion already authored in the session, or None | `None` |
| Field behavior | Starting field behavior | `follow` |

The available field behavior values are:

- `follow`
- `guard`
- `autonomous`
- `inactive`

If you have not authored a Companion, leave Starting Companion as **None**.

7. Select **ADD HERO TO ROSTER**.
8. Read the Hero status message. A successful save reports that the Hero was added to the authoring roster.
9. Open **Roster** and confirm that the Hero appears.

### 4.3 Companion tab — optional

A Companion is not required for the first Hero card test. If you do create one, the current Studio requires at least one assigned skill.

| Field | Function | Example |
|---|---|---|
| Name | Display name | `Ash` |
| Unique ID | Unique lowercase ID | `ash_companion` |
| Species / creature | Select a runtime or session creature | `Dog` |
| Control mode | Commanded or autonomous | `commanded` |
| HP / MP | Numeric starting values | `8 / 0` |
| Damage | Numeric damage value | `1` |
| Companion slot | Slot 1, Slot 2, or Either available slot | `1` |
| Skill policy | Assigned skills or automatic selection | `assigned` |
| Field behavior | Follow, Guard, Scout, Stationary, or Inactive | `follow` |
| Assigned skill set | Add one or more existing skill IDs | `bite` |
| Conditions / starting effects | Optional existing condition IDs | Leave blank for a clean test |
| Minimal description | Optional descriptive text | `A quiet companion.` |

Process:

1. Enter a name and unique ID.
2. Select a species.
3. Choose control mode.
4. Set HP, MP, damage, slot, skill policy, and field behavior.
5. Add at least one skill.
6. Add conditions only if the test requires them.
7. Select **ADD COMPANION TO ROSTER**.
8. Confirm it appears in the Roster.
9. Return to Hero and select it as Starting Companion if appropriate.

The current Studio's Companion record is an authoring profile. Do not assume that every custom Companion profile has been compiled into a runtime actor.

### 4.4 Creature tab — optional

Use this tab to create a creature record for the session catalogue.

| Field | Function | Example |
|---|---|---|
| Name | Display name | `Marsh Hound` |
| Unique ID | Unique ID | `marsh_hound` |
| Category | Unit, Swarm, Stalker, Boss, Talker, Animal | `Animal` |
| Size | Small, Medium, Large, X-Large | `Medium` |
| HP | Numeric HP | `5` |
| Damage | Numeric damage | `2` |
| Field behavior | Hostile, Neutral, Wildlife, Stationary, Talker | `Wildlife` |
| Companion eligible | Whether it can be selected as a Companion species | `No` |
| Skill set | Optional assigned skills | Leave blank for a simple record |
| Conditions applied / carried | Optional condition IDs | Leave blank for a simple record |
| Minimal description | Optional descriptive text | `A wary marsh predator.` |

Process:

1. Enter the name and ID.
2. Choose category and size.
3. Set HP and damage.
4. Choose field behavior.
5. Set Companion eligibility.
6. Add skills or conditions only when needed.
7. Select **ADD CREATURE TO ROSTER**.
8. Confirm the creature appears in the Roster.

The Creature tab is an authoring tool. Creating a record does not automatically create a runtime enemy, model, encounter, or AI behavior.

### 4.5 Skills & Conditions tab — only when needed

This tab authors pending definitions. Use it only if the character test needs a skill or condition that is not already in the canonical Skill Pool.

#### Skill and action ledger

Fill in:

- **Skill name** — readable display name.
- **Skill ID** — unique lowercase snake_case ID, such as `marsh_strike`.
- **Category** — Yōma, Companion, Autonomous, Class, Discipline, or Spell.
- **Effect domain** — Combat, Field, or Combat and field.
- **Cost type** — None, HP, MP, or GP.
- **Cost amount** — non-negative integer.
- **Target** — Self, Single enemy, All enemies, Single friendly, Party, or Field target.

Then define the ordered stacks:

1. **Activation conditions** — optional condition slots describing when the skill is eligible.
2. **Effects** — one or more ordered effect slots.

Each slot can be enabled or disabled, moved up or down, or removed. The first effect slot is the primary effect; later slots are additional effects.

Select **CONFIRM AND ADD TO PENDING SKILL LEDGER**. This adds the definition to the session's pending data. It does not publish it or implement a runtime effect handler.

#### Condition and ailment ledger

Fill in:

- **Condition name**.
- **Condition ID**.
- **Type** — Ailment, Buff, Debuff, or Control.
- **Applies to** — Player, Yōma, Companion, or All actors.
- **Removal rule** — Duration expires, Cure skill, Battle end, or Field rest.

Then define:

1. **Condition criteria** — optional ordered criteria slots.
2. **Condition effects** — one or more ordered effects.

Select **CONFIRM AND ADD CONDITION**.

#### How to use ordered slots

- Slot 01 is the primary slot.
- Later slots extend the definition.
- **ON** means the slot contributes to the authored definition.
- **OFF** means the slot is retained but disabled.
- The up/down controls change priority order.
- **REMOVE** deletes a slot.
- AND / OR joins a condition slot to the previous slot; it does not define a trigger relationship.

### 4.6 Roster tab — inspect and preserve your work

The Roster tab shows the records currently held by the Studio session:

- Custom classes.
- Runtime Yōma catalogue entries.
- Heroes.
- Companions.
- Authored creatures.
- Pending skills.
- Pending conditions.

Use the counts and roster entries to check that your records exist before exporting.

**Export the authoring package** from the page header. The downloaded file is named:

`xanadu-character-authoring-package.json`

This is the session backup. It uses:

- Schema: `xanadu.character-authoring`
- Schema version: `2.0.0`

It contains collections for `classes`, `heroes`, `companions`, `creatures`, `pendingSkills`, and `pendingConditions`.

Use **IMPORT** to load a previously exported package. Import accepts the supported schema and version; malformed or unsupported packages are rejected.

## 5. Publishing pending skills and conditions

Skip this section if you only used existing canonical skills.

The Publisher applies pending skill and condition definitions from a Studio export to:

- `Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js`
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js`

Run it from the repository root:

```bash
node Authorities/07_GAMEPLAY/publish-character-authoring.mjs xanadu-character-authoring-package.json
```

Replace the filename with the actual path to your exported JSON file.

The Publisher checks:

1. The authoring schema is `xanadu.character-authoring`, version `2.0.0`.
2. Required pending arrays exist.
3. IDs use lowercase snake_case.
4. Names are present.
5. IDs are unique within the package and do not already exist in the Pool or Ledger.
6. Categories, effect domains, targets, conditions, and effect structures use supported values.
7. Generated Pool and Ledger JavaScript passes Node syntax checks.

Only after both generated files pass syntax validation does the Publisher write the two authorities.

**Publishing does not make a new effect executable.** New definitions are deliberately marked `rulesStatus: "effect_undefined"`. A matching runtime handler is still required. A successful Publisher message means canonical definitions were published, not that the skill can be used in combat.

## 6. Create the Movement Card

The Movement Card is authored separately from the Hero identity.

### 6.1 Author movement

Open:

`Data/Hero/LOCOMOTION_TUNER.html`

The Tuner is a movement authoring workspace. It includes:

- **Composition / Camera Viewer** — previews the active camera.
- **Dummy Gimbal** — optional articulated mannequin used to inspect pose and joint motion.
- **Connect dummy** — explicitly connects camera movement to the selected dummy mount. The camera can work independently when disconnected.
- **Walk / Jog** — preview gait cycles.
- **Turn left / Turn right / Turn back** — preview discrete turns.
- **Timeline** — edits movement by steps, not seconds.
- **Impulse and anatomy tracks** — organize movement channels and their values.
- **Key nodes** — store values at timeline steps with an interpolation mode.
- **Crossfade profile** — blends between two movement profiles over a defined step range.
- **Undo / Rebuild** — reverse supported edits or rebuild the active movement cache.
- **Load data** — imports supported movement JSON.
- **Save character** — exports the clean base movement source.
- **Export modifiers** — exports procedural modifier data separately; this is not the Movement Card source.

A simple first test does not require detailed animation. Use the default base profile, check that the camera and preview initialize, and save the character movement data.

### 6.2 Save the clean movement source

1. Confirm the Tuner has initialized.
2. Select or inspect the walk and jog cycles.
3. Check that the base preview works.
4. Select **Save character** in the header.
5. Keep the downloaded file named `hero-character-movedata.json`.

The export has:

- Schema: `xanadu.movedata.character`
- Version: `4`
- Base movement parameters.
- Walk and jog cycle selections.
- Cycle length in steps.
- Crossfade profile.
- Compiled base movement cache.
- Blend value.

Camera recording samples and gameplay procedural modifier preview state are not part of this clean movement export. Do not substitute the `.plyrmv` camera recording for the version-4 movement JSON.

### 6.3 Build and export the Movement Card

Open:

`Data/Hero/MOVEMENT_CARD_BUILDER.html`

1. In **Source movement data**, load `hero-character-movedata.json`.
2. Wait for the source validation message.
3. Enter a stable Movement Card ID, such as `mara_movement`.
4. Enter a display name, such as `Mara Base Movement`.
5. Enter an optional description.
6. Select **VALIDATE MOVEMENT SOURCE + BUILD CARD**.
7. Inspect the package preview.
8. When the Export button becomes enabled, select **EXPORT .XMOVE PACKAGE**.
9. Keep the resulting `mara_movement.xmove` file.

Movement Card IDs must use lowercase letters, numbers, dots, underscores, or hyphens. The ID must start with a lowercase letter or number.

The builder creates references for these profile slots:

- `idle`
- `walk`
- `jog`
- `run`
- `turnLeft`
- `turnRight`
- `turnBack`

The default profile ID is `default`.

The Movement Card declares:

- Skeleton ID: `xanadu.humanoid`
- Joint map version: `2.0.0`
- Card schema: `xanadu.character-movement`
- Card schema version: `1.0.0`

The Movement Card remains `runtimeReady: false` as an authoring source. The runtime performs its own validation.

## 7. Create the Character Profile

Open:

`Data/Hero/CHARACTER_PROFILE_BUILDER.html`

This tool binds the two source cards.

### 7.1 Load the Identity Card

Load the Character Identity Card `.xchar` or supported Character Card JSON.

The builder accepts gzip-compressed `.xchar` and JSON exports, and validates the Identity Card against `CHARACTER_CARD_SCHEMA.mjs`.

**Current blocker:** the linked `CHARACTER_BUILDER.html` page redirects to the integrated Studio, which exports a different package format. The Studio export cannot be loaded in the Identity Card field. Do not rename the Studio's JSON export to `.xchar`; changing the extension does not convert the schema.

A valid Identity Card must use:

- Schema: `xanadu.character-card`
- Schema version: `0.2.0`
- A unique character ID.
- A required name.
- One of the six canonical Player class IDs.
- Class-eligible canonical skill references.
- A valid starting build.
- Presentation metadata.
- `compiler.runtimeReady: false`.

### 7.2 Load the Movement Card

1. Select the Movement Card file field.
2. Load the `.xmove` package from Movement Card Builder.
3. Wait for both the Movement Card and embedded source to validate.
4. Confirm the Movement summary shows the card name, skeleton ID, and joint map version.

### 7.3 Optional associated skill definitions

If you created pending skills or conditions in the Studio:

1. Load the Studio's exported authoring JSON in **Associated skill definitions**.
2. The builder checks the authoring schema and version.
3. The profile can include canonical definitions for the Hero's assigned skill references.
4. During profile creation, the builder asks whether to create a separate publication package for pending skills and conditions.

This optional authoring package does not bypass the Publisher or create runtime effect handlers.

### 7.4 Create and publish the profile

1. Enter a Profile ID. The default is `default`.
2. Enter a Profile display name, such as `Mara Venn — Test Profile`.
3. Select **CREATE AND PUBLISH CHARACTER**.
4. If prompted about associated skills, choose whether to create the separate pending-skill publication package.
5. Keep the downloaded `.xprofile` file.
6. Keep any generated `.skill-publication.json` file with the profile's source materials.

The Profile ID must exist in the Movement Card's `profiles` collection. The default Movement Card Builder creates the `default` profile.

The profile binds:

- Identity Card ID.
- Movement Card ID.
- Movement Profile ID.

The authoring-side profile still declares `compiler.runtimeReady: false`. Performance validates it independently.

## 8. Load the profile in Performance

The intended paired-card test is:

1. Open the Performance build on the branch/environment containing the current character profile loader.
2. Open Character Select.
3. Select **LOAD .XPROFILE**.
4. Choose the profile package you created.
5. Allow validation to complete.
6. Confirm the selected profile is accepted before continuing into the game.

The Performance test path checks that both cards are present and that the Movement Card source and rig declaration are compatible. The legacy Player-class test option is a migration bridge; it is not a replacement for testing a real paired `.xprofile`.

A successful card-load test proves that the profile package and its referenced card data passed the runtime-facing checks. It does not prove every assigned skill has an executable effect handler. Test the character's class actions and skills separately in combat.

## 9. Visual reference: correctly filled character fields

The following is a compact filled-in example for a first test character. The values are examples, not new canonical game rules.

### 9.1 Character Authoring Studio — Hero tab

```text
┌────────────────────────────────────────────────────────────┐
│ HERO IDENTITY AND GAMEPLAY                                 │
├──────────────────────────────┬─────────────────────────────┤
│ Name                         │ Mara Venn                   │
│ Hero ID                      │ mara_venn                   │
│ Class                        │ Brawler                     │
│ Level                        │ 1                           │
│ HP                           │ 10                          │
│ MP                           │ 5                           │
│ WIT                          │ 1                           │
│ SOUL                         │ 1                           │
│ MIGHT                        │ 2                           │
│ HUMANITY                     │ 1                           │
│ Lore                         │ A disciplined close-range  │
│                              │ fighter.                    │
├──────────────────────────────┴─────────────────────────────┤
│ ABILITIES, ACTIONS AND DISCIPLINES                         │
├────────────────────────────────────────────────────────────┤
│ Class summary                                               │
│ Abilities: None                                             │
│ Combat actions: stinger, athletics                          │
│ Disciplines: Stance                                         │
│                                                            │
│ [x] Stance                                                  │
│ Available skill: athletics                                 │
│ Skill role: Combat action                                   │
│ [ ADD TO HERO ]                                             │
│ Hero skills: athletics                                     │
├────────────────────────────────────────────────────────────┤
│ COMPANION AND FIELD STATE                                  │
├──────────────────────────────┬─────────────────────────────┤
│ Starting Companion           │ None                        │
│ Field behavior                │ Follow                      │
└──────────────────────────────┴─────────────────────────────┘

[ ADD HERO TO ROSTER ]
```

The Hero record produced by this Studio uses this general shape:

```json
{
  "id": "mara_venn",
  "name": "Mara Venn",
  "classId": "brawler",
  "selectedDisciplineIds": ["stance"],
  "level": 1,
  "hp": 10,
  "mp": 5,
  "stats": {
    "wit": 1,
    "soul": 1,
    "might": 2,
    "humanity": 1
  },
  "skills": ["athletics"],
  "companionId": null,
  "fieldBehavior": "follow",
  "lore": "A disciplined close-range fighter."
}
```

This is a **Hero roster record inside the authoring package**, not a `.xchar` Identity Card.

### 9.2 Character Identity Card — expected schema shape

This is the data contract expected by Character Profile Builder. It is a schema example, not an export currently produced by the redirected Studio page.

```json
{
  "schema": "xanadu.character-card",
  "schemaVersion": "0.2.0",
  "id": "mara_venn",
  "lore": {
    "name": "Mara Venn",
    "title": "The Quiet Fist",
    "summary": "A disciplined close-range fighter.",
    "biography": "Mara studies an opponent before committing to a strike.",
    "traits": ["disciplined", "observant"]
  },
  "identityClassBuild": {
    "classId": "brawler",
    "skills": [
      {
        "skillId": "athletics",
        "source": {
          "type": "combat_action",
          "id": "brawler"
        },
        "notes": ""
      }
    ],
    "starting": {
      "level": 1,
      "resources": {
        "hp": null,
        "mp": null
      },
      "stats": {
        "wit": 1,
        "soul": 1,
        "humanity": 1,
        "might": 2
      },
      "equipment": []
    },
    "companion": {
      "enabled": false,
      "source": "none"
    }
  },
  "presentationArt": {
    "portrait": null,
    "portraitPosition": "center",
    "accent": "#b99b69",
    "notes": ""
  },
  "compiler": {
    "format": "XCHAR-GZIP",
    "compression": "gzip",
    "runtimeReady": false
  }
}
```

Identity Card validation rules to remember:

- `id` and `lore.name` are required.
- The class ID must be one of `dosa`, `mercenary`, `hunter`, `brawler`, `gambler`, or `soul_etcher`.
- Each skill must be canonical and eligible for the selected class.
- Each skill's `source` must match the class catalogue.
- Stats must be finite numbers of 0 or greater.
- Level must be a whole number of at least 1.
- HP/MP overrides can be a non-negative number or `null`.
- Equipment must be an array; each item needs a canonical-looking ID and positive whole-number quantity.
- Companion must be disabled, a valid class-compatible canonical Companion, or a structurally valid custom draft.
- Accent must be a six-digit hex color.
- `compiler.runtimeReady` must remain false.

### 9.3 Movement Card — expected visible fields

```text
┌────────────────────────────────────────────────────────────┐
│ MOVEMENT CARD BUILDER                                      │
├────────────────────────────────────────────────────────────┤
│ Source movement data                                       │
│ hero-character-movedata.json                               │
│ Status: Valid clean movement source loaded                 │
├────────────────────────────────────────────────────────────┤
│ Stable Movement Card ID     mara_movement                  │
│ Display name                Mara Base Movement             │
│ Description                 Mara's base humanoid gait.      │
├────────────────────────────────────────────────────────────┤
│ Profile: default                                           │
│   idle       → mara_movement.base / idle                   │
│   walk       → mara_movement.base / walk                   │
│   jog        → mara_movement.base / jog                    │
│   run        → mara_movement.base / run                    │
│   turnLeft   → mara_movement.base / turn-left              │
│   turnRight  → mara_movement.base / turn-right             │
│   turnBack   → mara_movement.base / turn-back              │
│                                                            │
│ Rig: xanadu.humanoid                                       │
│ Joint map: 2.0.0                                           │
│                                                            │
│ [ VALIDATE MOVEMENT SOURCE + BUILD CARD ]                  │
│ Status: Movement Card and source package validated         │
│ [ EXPORT .XMOVE PACKAGE ]                                  │
└────────────────────────────────────────────────────────────┘
```

### 9.4 Character Profile — expected pairing

```text
┌────────────────────────────────────────────────────────────┐
│ CHARACTER PROFILE BUILDER                                  │
├────────────────────────────────────────────────────────────┤
│ 01 · Character Identity Card                               │
│ File: mara_venn.xchar                                      │
│ Status: Identity Card loaded and validated                 │
├────────────────────────────────────────────────────────────┤
│ 02 · Movement Card                                         │
│ File: mara_movement.xmove                                  │
│ Status: Card and embedded source validated                 │
├────────────────────────────────────────────────────────────┤
│ 03 · Associated skill definitions (optional)               │
│ File: xanadu-character-authoring-package.json              │
│ Status: Optional package loaded                            │
├────────────────────────────────────────────────────────────┤
│ 04 · Create and publish                                    │
│ Profile ID: default                                        │
│ Profile display name: Mara Venn — Test Profile             │
│                                                            │
│ [ CREATE AND PUBLISH CHARACTER ]                            │
│                                                            │
│ Output: mara_venn.mara_movement.xprofile                   │
└────────────────────────────────────────────────────────────┘
```

## 10. Troubleshooting

### The page is blank or says a module failed to load

**Likely cause:** the HTML was opened using `file://`, or the server was started from the wrong directory.

**Fix:**

1. Open a terminal at the repository root.
2. Run `python -m http.server 8000`.
3. Use the `http://localhost:8000/...` address.
4. Open the browser developer console and read the first module/network error if it still fails.

### My Hero does not appear in the Roster

**Likely causes:**

- Name is empty.
- Hero ID is empty or duplicates an existing Hero ID.
- No valid class is selected.

**Fix:**

1. Enter a name.
2. Give the Hero a unique ID.
3. Select a class from the catalogue.
4. Select **ADD HERO TO ROSTER** again.
5. Read the Hero status line.

### My custom class does not appear in the Hero class selector

**Likely causes:**

- The class was not added successfully.
- The ID already exists in the canonical or custom class catalogue.
- A Discipline line does not match the required syntax.

**Fix:**

- Use a unique class ID.
- Use lowercase snake_case for Discipline IDs.
- Follow `discipline_id: Discipline Name | skill_one, skill_two`.
- Read the Class status message before leaving the tab.

Remember: a custom class in the Studio catalogue is not automatically a runtime Player class or a valid class ID for the separate `.xchar` schema.

### A skill does not appear in a selector

**Likely causes:**

- The skill is not in the current runtime Skill Pool.
- It has only been added to the pending skill list and not yet published.
- The selector is populated from a different catalogue (for example, class-specific options versus the Studio's broad skill list).

**Fix:**

1. Check the Skill Pool ID and spelling.
2. Check the pending skill list in Roster.
3. If it is a new definition, export the package and use the Publisher.
4. Reload the Studio after publishing so its imported catalogue modules can see the updated source.
5. Confirm the selected skill is appropriate for the intended actor/class.

### Publisher rejects the authoring package

**Common reasons:**

- Wrong schema or schema version.
- Missing `pendingSkills` or `pendingConditions` arrays.
- Invalid ID format.
- Duplicate ID in the package or existing Pool/Ledger.
- Unsupported category, domain, target, condition type, or actor target.
- Invalid condition/effect slot.

**Fix:**

1. Re-export the package from the current Studio version.
2. Use IDs such as `iron_guard`, not display names or IDs with spaces.
3. Check each pending skill's category, domain, target, and enabled effect.
4. Check each condition slot has an ID, name, supported type, and supported target.
5. Run the Publisher from the repository root.
6. If it reports a JavaScript syntax failure, do not manually continue with a partial write. Inspect the reported authority source and restore/fix the syntax before retrying.

### Publisher succeeded, but the new skill cannot be used

This is expected until a runtime handler exists. The Publisher writes canonical identity and declarative rule data. It does not implement the skill's gameplay effect or add it to the execution authority's supported handlers.

A published definition is not proof of runtime execution.

### Companion cannot be saved

The Studio requires:

- A name.
- A unique ID.
- At least one assigned skill.

Add a skill before selecting **ADD COMPANION TO ROSTER**.

### Movement source is rejected

**Check:**

- The file came from the Tuner's **Save character** action.
- It is a JSON file with schema `xanadu.movedata.character`.
- It is version `4`.
- It contains movement parameters, walk/jog cycle selections, a cycle length from 1 to 16 steps, and a version-4 runtime cache with tracks.
- It does not contain gameplay procedural modifier data.

Do not load a `.plyrmv` camera recording, a modifier export, or an older movement JSON in place of the clean version-4 source.

### Movement Card export button is disabled

The source must load and validate first.

1. Check the source status.
2. Enter a valid lowercase Movement Card ID.
3. Enter a non-empty display name.
4. Select **VALIDATE MOVEMENT SOURCE + BUILD CARD**.
5. Export only after validation succeeds.

### Movement Card validation reports a rig or profile error

The current schema expects:

- Skeleton ID `xanadu.humanoid`.
- Joint map version `2.0.0`.
- At least one profile.
- Each non-empty profile slot references an asset declared by the card.
- The compiler metadata remains `runtimeReady: false`.

Use the current Movement Card Builder rather than manually changing rig IDs or profile references.

### Character Profile Builder rejects the Identity Card

Check the actual file content, not just its extension.

The Identity Card field does not accept the Studio's `xanadu.character-authoring` package. It expects `xanadu.character-card` version `0.2.0`.

The current `CHARACTER_BUILDER.html` redirect is an integration gap: it sends users to the Studio, whose export is not the `.xchar` format. Renaming the exported JSON does not fix this. A compatible Identity Card export path must be restored or implemented before this part of the tutorial can be completed through the linked UI.

### Character Profile Builder says the Movement Card source is missing

The `.xmove` package must contain a source entry whose `assetId` matches the first declared card asset. Rebuild the package using Movement Card Builder; do not remove or rename its embedded source entry.

### Character Profile Builder says the selected movement profile does not exist

The Profile ID must be a key under the Movement Card's `profiles` object. The default builder creates `default`. Use `default` unless you have deliberately authored another profile ID.

### Performance refuses the profile

Check that:

1. The `.xprofile` file is the output of Character Profile Builder.
2. Both Identity and Movement cards were valid when the profile was assembled.
3. The Movement Card rig declaration matches the supported skeleton and joint-map versions.
4. The profile and embedded source are intact.
5. You are testing in the Performance build that contains the paired-card loader.

If the package passes authoring validation but fails in Performance, capture the runtime error. Do not change schema IDs or rig versions just to bypass the check.

### The character loads but a skill does not behave

Card loading and skill execution are separate tests.

- Check that the skill ID exists in the canonical Skill Pool.
- Check that the Ledger contains its rules.
- Check actor/class eligibility.
- Check that the Skill Execution Authority has a supported implementation for that skill.
- For newly published skills, verify that an actual runtime handler has been implemented.

Do not treat a visible card entry as proof that its behavior executes.

## 11. First proof-of-function checklist

Use this as the acceptance checklist for the first character:

- [ ] Character Authoring Studio opens over HTTP.
- [ ] A canonical class can be selected.
- [ ] Class abilities, combat actions, and Disciplines display from the selected class.
- [ ] A Hero can be added to the roster.
- [ ] The Hero appears in the Roster tab.
- [ ] The authoring package exports.
- [ ] The exported authoring package imports again without schema errors.
- [ ] Locomotion Tuner opens and renders its preview.
- [ ] Save character exports version-4 movement JSON.
- [ ] Movement Card Builder loads and validates that JSON.
- [ ] Movement Card Builder exports a valid `.xmove`.
- [ ] A valid `.xchar` Identity Card is available.
- [ ] Character Profile Builder validates both cards and exports `.xprofile`.
- [ ] Performance Character Select loads the paired `.xprofile`.
- [ ] The character enters the game with the expected identity and movement profile.
- [ ] At least one expected class action or skill is tested separately in combat.

**Do not mark the complete paired-card workflow as passed while the Identity Card export gap remains unresolved.** The Studio roster export, Movement Card export, and Profile Builder are distinct stages and should be checked independently.

## 12. Relevant source files

- `Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html`
- `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html` — currently redirects to the integrated Studio.
- `Authorities/07_GAMEPLAY/CHARACTER_BUILDER_DOSSIER.md`
- `Authorities/07_GAMEPLAY/CHARACTER_CARD_SCHEMA.mjs`
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js`
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js`
- `Authorities/07_GAMEPLAY/publish-character-authoring.mjs`
- `Authorities/07_GAMEPLAY/MOVEMENT_CARD_SCHEMA.mjs`
- `Data/Hero/LOCOMOTION_TUNER.html`
- `Data/Hero/MOVEMENT_CARD_BUILDER.html`
- `Data/Hero/CHARACTER_PROFILE_BUILDER.html`
- `Data/Hero/README.md`

---

**Guiding rule:** author the identity, author the movement, validate each card, bind them in a profile, then test the paired profile in Performance. Keep authoring data, canonical skill definitions, and executable gameplay behavior distinct.
