function renderVitals() {
    if (!state.data || !state.root) return;

    const player = state.data.player;
    const doggo = state.data.doggo;
    const hound = player.hound;

    const playerContainer = state.root.querySelector(
        '[data-role="player-vitals"]'
    );

    const doggoContainer = state.root.querySelector(
        '[data-role="doggo-vitals"]'
    );
    const houndContainer = state.root.querySelector('[data-role="hound-vitals"]');

    clear(playerContainer);
    clear(doggoContainer);
    clear(houndContainer);
    const doggoCard = doggoContainer?.closest(".xan-vital-card");
    if (doggoCard) doggoCard.hidden = player.class !== "onmyoji";
    const houndCard = houndContainer?.closest(".xan-vital-card");
    if (houndCard) houndCard.hidden = player.class !== "hunter";

    function addVital(container, label, value, maximum, barClass) {
        const line = element("div", "xan-vital-line");
        line.appendChild(element("span", "", label));

        line.appendChild(element(
            "strong",
            "",
            maximum === null
                ? `${value}/MAX`
                : maximum === undefined
                    ? value
                    : `${value}/${maximum}`
        ));

        container.appendChild(line);

        if (maximum !== undefined && maximum !== null) {
            setBar(container, value, maximum, barClass);
        }
    }

    const accessoryBonuses = getEquipmentBonuses();
    addVital(playerContainer, "HP", player.hp, player.maxHp + accessoryBonuses.maxHp, "xan-hp-fill");
    addVital(playerContainer, "MP", player.mp, player.maxMp + accessoryBonuses.maxMp, "xan-mp-fill");
    if (player.class === "hunter" && houndContainer) {
        addVital(houndContainer, "HP", hound.hp, hound.maxHp, "xan-hp-fill");
        addVital(houndContainer, "MP", hound.mp, hound.maxMp, "xan-mp-fill");
    }
    if (player.class === "onmyoji") {
        addVital(doggoContainer, "HP", doggo.hp, doggo.maxHp, "xan-hp-fill");
        addVital(doggoContainer, "MP", doggo.mp, doggo.maxMp, "xan-mp-fill");
        addVital(
            doggoContainer,
            "GP",
            doggo.gp,
            getDoggoGpCap(doggo.form),
            "xan-gp-fill"
        );
    }

    state.root.querySelector('[data-role="footer-level"]').textContent =
        `LEVEL ${player.level}`;

    state.root.querySelector('[data-role="footer-gold"]').textContent =
        `GOLD ${player.gold}`;
}

function renderVitals() {
    if (!state.data || !state.root) return;

    const strip = state.root.querySelector('[data-role="party-slots"]');
    if (!strip) return;

    const playerState = state.data.player || {};
    const doggoState = state.data.doggo || {};
    const playerParticipant = state.combatParticipants.find(participant => participant.id === "player");
    const companionParticipants = state.combatParticipants
        .filter(participant => participant.id !== "player" && participant.side === "party")
        .map((participant, index) => ({
            participant,
            declaredSlot: Number(participant.metadata?.companionSlot),
            fallbackSlot: participant.id === "doggo" ? 1 : index + 1
        }))
        .sort((a, b) => {
            const slotA = Number.isInteger(a.declaredSlot) && a.declaredSlot >= 1 && a.declaredSlot <= 2
                ? a.declaredSlot : a.fallbackSlot;
            const slotB = Number.isInteger(b.declaredSlot) && b.declaredSlot >= 1 && b.declaredSlot <= 2
                ? b.declaredSlot : b.fallbackSlot;
            return slotA - slotB;
        })
        .slice(0, 2)
        .map(entry => entry.participant);

    const fallbackCompanions = [];
    if (playerState.class === "onmyoji" && doggoState.present === true) {
        fallbackCompanions.push({
            id: "doggo",
            name: "Dog",
            category: "companion",
            vitals: {
                hp: doggoState.hp,
                maxHp: doggoState.maxHp,
                mp: doggoState.mp,
                maxMp: doggoState.maxMp,
                gp: doggoState.gp,
                maxGp: getDoggoGpCap(doggoState.form)
            }
        });
    } else if (playerState.class === "hunter" && playerState.hound) {
        fallbackCompanions.push({
            id: "hound",
            name: "Hound",
            category: "companion",
            vitals: playerState.hound
        });
    }

    const companions = state.combatParticipants.length > 0
        ? companionParticipants
        : fallbackCompanions;

    const slots = [
        {
            id: "player",
            label: "PLAYER",
            name: playerParticipant?.name || playerState.name || "PLAYER",
            participant: playerParticipant || {
                id: "player",
                vitals: {
                    hp: playerState.hp,
                    maxHp: playerState.maxHp + getEquipmentBonuses().maxHp,
                    mp: playerState.mp,
                    maxMp: playerState.maxMp + getEquipmentBonuses().maxMp
                }
            }
        },
        { id: "companion-1", label: "COMPANION 1", participant: companions[0] || null },
        { id: "companion-2", label: "COMPANION 2", participant: companions[1] || null }
    ];

    function appendVital(container, label, value, maximum, barClass) {
        if (value === undefined || value === null) return;
        const line = element("div", "xan-vital-line");
        line.appendChild(element("span", "", label));
        line.appendChild(element("strong", "", maximum === undefined || maximum === null
            ? String(value)
            : String(value) + "/" + String(maximum)));
        container.appendChild(line);
        if (maximum !== undefined && maximum !== null) setBar(container, Number(value), Number(maximum), barClass);
    }

    for (const slot of slots) {
        const card = strip.querySelector('[data-party-slot="' + slot.id + '"]');
        if (!card) continue;
        clear(card);
        card.classList.toggle("is-active", state.activeCombatTurn?.actorId === (slot.id === "player"
            ? "player" : slot.participant?.id));
        card.classList.toggle("is-empty", !slot.participant);
        card.appendChild(element("div", "xan-party-slot-label", slot.label));

        if (!slot.participant) {
            card.appendChild(element("div", "xan-party-empty", "EMPTY SLOT"));
            continue;
        }

        const participant = slot.participant;
        const vitals = participant.vitals || {};
        const name = participant.id === "doggo" ? "DOG" : participant.name || slot.label;
        card.appendChild(element("div", "xan-party-name", name));
        const values = element("div", "xan-party-vitals");

        appendVital(values, "HP", vitals.hp, vitals.maxHp, "xan-hp-fill");
        if (vitals.mp !== undefined || (participant.id === "doggo" && doggoState.mp !== undefined)) {
            const mp = vitals.mp !== undefined ? vitals.mp : doggoState.mp;
            const maxMp = vitals.maxMp !== undefined ? vitals.maxMp : doggoState.maxMp;
            appendVital(values, "MP", mp, maxMp, "xan-mp-fill");
        }
        if (vitals.gp !== undefined || (participant.id === "doggo" && doggoState.gp !== undefined)) {
            const gp = vitals.gp !== undefined ? vitals.gp : doggoState.gp;
            const gpMax = vitals.maxGp !== undefined ? vitals.maxGp :
                participant.id === "doggo" ? getDoggoGpCap(doggoState.form) : null;
            appendVital(values, "GP", gp, gpMax, "xan-gp-fill");
        }
        if (participant.id === "player") {
            appendVital(values, "LV", playerState.level, null, "");
        }
        card.appendChild(values);
    }

    const level = state.root.querySelector('[data-role="footer-level"]');
    const gold = state.root.querySelector('[data-role="footer-gold"]');
    if (level) level.textContent = "LEVEL " + playerState.level;
    if (gold) gold.textContent = "GOLD " + playerState.gold;
}

function renderTurnMenu() {
    if (!state.root) return;
    const menu = state.root.querySelector('[data-role="turn-menu"]');
    const heading = state.root.querySelector('[data-role="turn-menu-heading"]');
    const options = state.root.querySelector('[data-role="turn-menu-options"]');
    if (!menu || !heading || !options) return;

    const turn = state.activeCombatTurn;
    if (!turn || state.menuActive) {
        menu.hidden = true;
        return;
    }

    const card = state.root.querySelector('[data-party-slot="' +
        (turn.actorId === "player" ? "player" :
            state.combatParticipants.findIndex(participant => participant.id === turn.actorId) === -1
                ? "companion-1"
                : (function () {
                    const companions = state.combatParticipants.filter(participant =>
                        participant.id !== "player" && participant.side === "party");
                    const index = companions.findIndex(participant => participant.id === turn.actorId);
                    return index === 1 ? "companion-2" : "companion-1";
                })()) + '"]');

    if (!card) {
        menu.hidden = true;
        return;
    }

    options.replaceChildren();
    const participantName = turn.actorId === "doggo" ? "DOG" :
        turn.participant?.name || turn.actorId.toUpperCase();
    heading.textContent = turn.kind === "player" ? "PLAYER COMMANDS" :
        turn.kind === "doggo" ? "DOG COMMANDS" :
        participantName.toUpperCase() + " // AUTOMATIC ACTION";

    function addOption(label, command, readOnly = false) {
        if (readOnly) {
            options.appendChild(element("div", "xan-turn-option is-readonly", label));
            return;
        }
        const button = makeCommand(label, command);
        button.classList.add("xan-turn-option");
        options.appendChild(button);
    }

    if (turn.kind === "player") {
        addOption("INSPECT", "ability.inspect");
        addOption("GUARD", "ability.guard");
        addOption("GUARD COMPANION", "companion.guard");
        const classId = String(state.data.player?.class || "onmyoji").toLowerCase();
        const classAbilities = PLAYER_CLASS_ABILITIES[classId] || [];
        for (const skillId of classAbilities) {
            if (skillId === "substitute") continue;
            addOption(skillId.replace(/_/g, " ").toUpperCase(), "ability." + skillId);
        }
    } else {
        const skills = Array.isArray(turn.skills) ? turn.skills :
            Array.isArray(turn.participant?.abilities) ? turn.participant.abilities : [];
        const uniqueSkills = [...new Set(skills.filter(skill => typeof skill === "string"))];
        if (uniqueSkills.length === 0) {
            addOption(turn.kind === "doggo" ? "NO AVAILABLE SKILLS" : "AUTOMATIC ACTION", "", true);
        } else {
            for (const skillId of uniqueSkills) {
                const label = skillId.replace(/_/g, " ").toUpperCase();
                if (turn.kind === "doggo") addOption(label, "doggo." + skillId);
                else addOption(label, "", true);
            }
        }
    }

    menu.hidden = false;
    const rootRect = state.root.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const width = menuRect.width || 204;
    const height = menuRect.height || 180;
    let left = cardRect.right - rootRect.left + 8;
    if (left + width > rootRect.width - 8) left = cardRect.left - rootRect.left - width - 8;
    left = Math.max(8, Math.min(left, rootRect.width - width - 8));
    let top = cardRect.top - rootRect.top + (cardRect.height - height) / 2;
    top = Math.max(56, Math.min(top, rootRect.height - height - 128));
    menu.style.left = left + "px";
    menu.style.top = top + "px";
}

function setCombatTurn(turn = null) {
    if (!turn || !["player", "doggo"].includes(turn.phase)) {
        state.activeCombatTurn = null;
    } else {
        state.activeCombatTurn = {
            phase: turn.phase,
            actorId: turn.actorId || turn.activeActorId || null,
            kind: turn.kind || (turn.actorId === "player" ? "player" : "automatic"),
            participant: turn.participant ? { ...turn.participant } : null,
            skills: Array.isArray(turn.skills) ? [...turn.skills] : []
        };
    }
    if (state.root) {
        renderVitals();
        renderTurnMenu();
    }
    return state.activeCombatTurn ? { ...state.activeCombatTurn } : null;
}

/* =========================================================
   STANDARD PANELS
   ========================================================= *//* =========================================================
   STANDARD PANELS
   ========================================================= */

function renderStatusService(panel) {
    renderStatus(panel);

    const toggle = element("button", "xan-status-session-toggle", "◷");
    toggle.type = "button";
    toggle.dataset.statusSessionToggle = "true";
    toggle.title = "Session Status";
    toggle.setAttribute("aria-label", "Expand Session Status");
    toggle.setAttribute("aria-expanded", String(state.statusSessionExpanded));
    panel.appendChild(toggle);

    if (state.statusSessionExpanded) {
        const submenu = element("section", "xan-status-session-submenu");
        submenu.appendChild(element("h3", "xan-section-title", "SESSION STATUS"));
        renderSession(submenu);
        panel.appendChild(submenu);
    }
}

function renderStatus(panel) {
    const player = state.data.player;
    const doggo = state.data.doggo;

    const playerSection = makeSection("PLAYER");
    const playerStats = element("div", "xan-stats-grid");

    playerStats.appendChild(makeStat("HP", `${player.hp}/${player.maxHp}`));
    playerStats.appendChild(makeStat("MP", `${player.mp}/${player.maxMp}`));
    playerStats.appendChild(makeStat("LEVEL", player.level));
    playerStats.appendChild(makeStat("XP", `${player.experience}/${getPlayerExperienceToNextLevel(player, doggo)}`));
    playerStats.appendChild(makeStat("GOLD", player.gold));
    playerStats.appendChild(makeStat("KILLS", player.kills));

    playerSection.appendChild(playerStats);
    const accessoryBonuses = getEquipmentBonuses();
    const effectiveStats = element("div", "xan-stats-grid");
    for (const stat of ["wit", "soul", "humanity", "might"]) {
        effectiveStats.appendChild(makeStat(stat.toUpperCase(), player.stats[stat] + accessoryBonuses.stats[stat]));
    }
    playerSection.appendChild(effectiveStats);
    panel.appendChild(playerSection);

    if (player.class === "onmyoji") {
        const doggoSection = makeSection("DOGGO");
        const doggoStats = element("div", "xan-stats-grid");

        doggoStats.appendChild(makeStat("HP", `${doggo.hp}/${doggo.maxHp}`));
        const doggoGpCap = getDoggoGpCap(doggo.form);
        doggoStats.appendChild(makeStat(
            "GP",
            doggoGpCap === null ? "MAX" : `${doggo.gp}/${doggoGpCap}`
        ));
        doggoStats.appendChild(makeStat("FORM", doggo.form));
        doggoStats.appendChild(makeStat(
            "PRESENCE",
            doggo.present ? "PRESENT" : "VANISHED"
        ));

        doggoSection.appendChild(doggoStats);
        panel.appendChild(doggoSection);
    }

    const conditionSection = makeSection("ACTIVE CONDITIONS");
    conditionSection.appendChild(makeList(
        state.data.conditions,
        "No active conditions."
    ));
    panel.appendChild(conditionSection);

    const equipmentSection = makeSection("EQUIPMENT");
    equipmentSection.appendChild(makeList(
        state.data.equipment,
        "No equipment recorded."
    ));
    panel.appendChild(equipmentSection);
}

function getEquipmentBonuses(equipment = state.data?.equipment || []) {
    const totals = { stats: { wit: 0, soul: 0, humanity: 0, might: 0 }, maxHp: 0, maxMp: 0 };
    for (const item of equipment) {
        if (!item || typeof item !== "object" || String(item.category || item.type || item.itemType || "").toUpperCase() !== "ACCESSORY") continue;
        const stat = String(item.stat || "").toLowerCase();
        if (Object.prototype.hasOwnProperty.call(totals.stats, stat)) totals.stats[stat] += Number(item.statBonus) || 0;
        totals.maxHp += Number(item.maxHpBonus) || 0;
        totals.maxMp += Number(item.maxMpBonus) || 0;
    }
    return totals;
}

function renderEquipment(panel) {
    const slots = [
        ["head_face", "HEAD / FACE"], ["ring_1", "RING 1"], ["ring_2", "RING 2"],
        ["earring", "EARRING"], ["brooch", "BROOCH"], ["amulet", "AMULET"]
    ];
    const equipment = Array.isArray(state.data.equipment) ? state.data.equipment : [];
    const section = makeSection("ACCESSORY SLOTS");
    for (const [slot, label] of slots) {
        const row = element("div", "xan-list-item");
        row.appendChild(element("strong", "xan-item-name", label));
        const index = equipment.findIndex(item => item && typeof item === "object" && item.category === "ACCESSORY" && item.equipmentSlot === slot);
        if (index < 0) {
            row.appendChild(element("span", "xan-empty", "EMPTY"));
        } else {
            const item = equipment[index];
            row.appendChild(element("span", "xan-item-name", item.name));
            row.appendChild(element("span", "xan-item-description", `${String(item.rarity || "COMMON")} · ${String(item.stat || "").toUpperCase()} +${item.statBonus}`));
            if (item.maxHpBonus) row.appendChild(element("span", "xan-item-description", `MAX HP +${item.maxHpBonus}`));
            if (item.maxMpBonus) row.appendChild(element("span", "xan-item-description", `MAX MP +${item.maxMpBonus}`));
            row.appendChild(makeCommand("UNEQUIP", "equipment.unequip." + index));
        }
        section.appendChild(row);
    }
    panel.appendChild(section);
    const totals = getEquipmentBonuses(equipment);
    const summary = makeSection("ACTIVE EQUIPMENT BONUSES");
    const stats = element("div", "xan-stats-grid");
    for (const stat of ["wit", "soul", "humanity", "might"]) stats.appendChild(makeStat(stat.toUpperCase(), "+" + totals.stats[stat]));
    stats.appendChild(makeStat("MAX HP", "+" + totals.maxHp));
    stats.appendChild(makeStat("MAX MP", "+" + totals.maxMp));
    summary.appendChild(stats);
    panel.appendChild(summary);
    const inventoryButton = element("button", "xan-command", "OPEN INVENTORY");
    inventoryButton.type = "button";
    inventoryButton.dataset.service = "BAG";
    panel.appendChild(inventoryButton);
}

function getInventoryItems() {
    return (Array.isArray(state.data.inventory) ? state.data.inventory : [])
        .map((item, index) => {
            if (typeof item === "string") return {
                id: "inventory-" + index, inventoryIndex: index,
                name: item, category: "OTHER",
                description: "", quantity: 1, details: []
            };
            if (!item || typeof item !== "object") return null;
            const category = String(item.category || item.type || item.itemType || "OTHER")
                .trim().toUpperCase();
            return {
                ...item,
                id: item.id || "inventory-" + index,
                inventoryIndex: index,
                name: item.name || item.title || item.id || "Unknown item",
                category: category || "OTHER",
                description: item.description || "",
                quantity: Number.isFinite(item.quantity) ? item.quantity :
                    Number.isFinite(item.count) ? item.count : 1,
                details: Array.isArray(item.contents) ? item.contents :
                    Array.isArray(item.details) ? item.details : []
            };
        })
        .filter(Boolean);
}

function createInventoryCard(item) {
    const card = element("article", "xan-product");
    const art = element("div",
        "xan-product-art" + (item.category === "CHARM" ? " charm" : "")
    );
    art.appendChild(createIconNode(
        item.iconSrc || item.src || "",
        getCategoryGlyph(item.category),
        "xan-product-icon",
        item.category
    ));
    const body = element("div", "xan-product-body");
    body.appendChild(element("div", "xan-product-type", item.category));
    body.appendChild(element("h3", "xan-product-name", item.name));
    if (item.description) body.appendChild(element(
        "div", "xan-product-description", item.description
    ));
    if (item.category === "CHARM" && item.rarity) {
        body.appendChild(element("div", "xan-product-rarity", "RARITY: " + item.rarity));
        if (Number.isInteger(item.battlesRemaining)) {
            body.appendChild(element("div", "xan-product-rarity", "REMAINING SUMMONS: " + item.battlesRemaining + " BATTLES"));
        } else if (Object.prototype.hasOwnProperty.call(item, "battlesRemaining")) {
            body.appendChild(element("div", "xan-product-rarity", "DOES NOT BREAK"));
        }
    }
    if (item.details.length) {
        const details = element("ul", "xan-product-details");
        for (const detail of item.details) details.appendChild(element(
            "li", "",
            typeof detail === "string" ? detail :
                detail?.description || detail?.name || "Item detail"
        ));
        body.appendChild(details);
    }
    if (item.quantity > 1) {
        const quantity = element("span", "xan-product-quantity", "×" + item.quantity);
        card.appendChild(quantity);
    }

    if (state.talkEncounter?.inventoryMode) {
        body.appendChild(makeCommand("GIVE ITEM", "talk.giveItem." + item.inventoryIndex));
    } else {
        if (item.category === "ACCESSORY") {
            body.appendChild(makeCommand("EQUIP", "equipment.equip." + item.inventoryIndex));
        }
        if (String(item.category || "").toUpperCase() === "SPELLBOOK") {
            body.appendChild(makeCommand("OPEN", "inventory.openSpellbook." + item.inventoryIndex));
        }

        if (String(item.category || "").toUpperCase() === "CHARM") {
            body.appendChild(makeCommand(
                "CALL YŌMA",
                "inventory.callCharm." + item.inventoryIndex
            ));
            if (state.data.player?.class === "soul_etcher") {
                const charmId = item.charmId || item.charm || item.name;
                body.appendChild(makeCommand("SUBSTITUTE", "ability.substitute:" + charmId));
            }
        }

        if (
            (item.category === "TAROT" || item.category === "LUCKY TAROT") &&
            typeof item.skill === "string" &&
            item.skill.trim().length > 0
        ) {
            if (state.data.player?.class === "onmyoji" && state.data.doggo?.present === true) {
                body.appendChild(makeCommand("FEED DOGGO", "inventory.feedTarot." + item.inventoryIndex));
            }
            if (state.data.player?.class === "soul_etcher" && state.data.player?.subclass === "homunculus_arts") {
                body.appendChild(makeCommand("USE HOMUNCULUS ARTS", "ability.homunculus_arts:" + item.inventoryIndex));
            }

            const doggoAbilities = Array.isArray(state.data.doggo?.abilities)
                ? state.data.doggo.abilities
                : [];
            if (state.data.player?.class === "onmyoji" &&
                doggoAbilities.includes("infuse") &&
                state.data.doggo?.present === true &&
                state.data.doggo?.hp > 0) {
                body.appendChild(makeCommand(
                    "INFUSE INTO DOGGO",
                    "inventory.infuseTarot." + item.inventoryIndex
                ));
            }
        }
    }

    card.appendChild(art);
    card.appendChild(body);
    return card;
}

function renderBag(panel) {
    const shop = element("div", "xan-shop");
    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker",
        state.talkEncounter?.inventoryMode ? "TALKER OFFERING" : "PERSONAL INVENTORY"));
    banner.appendChild(element("h3", "xan-shop-heading", "Inventory"));
    banner.appendChild(element("div", "xan-shop-subtitle",
        state.talkEncounter?.inventoryMode
            ? "Requested: " + state.talkEncounter.demandLabel + ". Select the exact requested item."
            : "Items currently carried by the Player."));
    shop.appendChild(banner);

    if (state.talkEncounter?.inventoryMode) {
        shop.appendChild(makeCommand("RETURN TO TALK", "talk.back"));
        if (!state.talkEncounter.hasRequestedItem) {
            shop.appendChild(element("p", "xan-help-text",
                "The requested item is not in your inventory. Nothing has been consumed."));
        }
    }

    const search = element("input", "xan-shop-search");
    search.type = "search";
    search.placeholder = "Search inventory...";
    search.setAttribute("aria-label", "Search inventory");
    search.value = state.inventorySearch;
    search.dataset.inventorySearch = "true";
    shop.appendChild(search);

    const items = getInventoryItems();
    const categories = ["ALL", ...new Set(items.map(item => item.category).filter(category =>
        Boolean(category) && !["GOLD", "CURRENCY"].includes(String(category).toUpperCase())
    ))];
    if (!categories.includes(state.inventoryCategory)) state.inventoryCategory = "ALL";

    const categoryBar = element("div", "xan-shop-categories");
    for (const category of categories) {
        const button = element("button",
            "xan-shop-category " + (state.inventoryCategory === category ? "active" : ""),
            category
        );
        button.type = "button";
        button.dataset.inventoryCategory = category;
        addCategoryIcon(button, category, state.data.inventoryCategoryIcons?.[category] || "");
        categoryBar.appendChild(button);
    }
    shop.appendChild(categoryBar);

    const sort = element("select", "xan-inventory-sort");
    sort.setAttribute("aria-label", "Sort inventory");
    sort.dataset.inventorySort = "true";
    for (const pair of [["NAME", "SORT: NAME"], ["TYPE", "SORT: TYPE"], ["QUANTITY", "SORT: QUANTITY"]]) {
        const option = element("option", "", pair[1]);
        option.value = pair[0];
        option.selected = state.inventorySort === pair[0];
        sort.appendChild(option);
    }
    shop.appendChild(sort);

    const query = state.inventorySearch.trim().toLowerCase();
    const filtered = items.filter(item => {
        const categoryMatches = state.inventoryCategory === "ALL" ||
            item.category === state.inventoryCategory;
        const searchable = [item.name, item.category, item.description, ...item.details]
            .map(value => typeof value === "string" ? value : "")
            .join(" ").toLowerCase();
        return categoryMatches && searchable.includes(query);
    });
    filtered.sort((a, b) => {
        if (state.inventorySort === "TYPE")
            return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
        if (state.inventorySort === "QUANTITY")
            return b.quantity - a.quantity || a.name.localeCompare(b.name);
        return a.name.localeCompare(b.name);
    });

    const results = element("div", "xan-shop-results");
    results.appendChild(element("span", "", "CARRIED ITEMS"));
    results.appendChild(element("span", "", filtered.length + " ITEMS"));
    shop.appendChild(results);

    const grid = element("div", "xan-shop-grid");
    if (state.talkEncounter?.inventoryMode && state.talkEncounter.demandType === "gold") {
        const goldCard = element("article", "xan-product");
        const goldArt = element("div", "xan-product-art");
        goldArt.appendChild(createIconNode("", getCategoryGlyph("GOLD"), "xan-product-icon", "GOLD"));
        const goldBody = element("div", "xan-product-body");
        goldBody.appendChild(element("div", "xan-product-type", "CURRENCY"));
        goldBody.appendChild(element("h3", "xan-product-name", "Gold"));
        goldBody.appendChild(element("div", "xan-product-payment",
            "AVAILABLE · " + String(state.data.player?.gold ?? 0)));
        goldBody.appendChild(makeCommand("GIVE 1 GOLD", "talk.giveGold"));
        goldCard.appendChild(goldArt);
        goldCard.appendChild(goldBody);
        grid.appendChild(goldCard);
    }
    if (!filtered.length && !(state.talkEncounter?.inventoryMode && state.talkEncounter.demandType === "gold")) {
        grid.appendChild(element("div", "xan-shop-empty",
            items.length ? "No matching items." : "Your inventory is empty."));
    } else {
        for (const item of filtered) grid.appendChild(createInventoryCard(item));
    }
    shop.appendChild(grid);

    if (Number.isInteger(state.selectedSpellbookIndex)) {
        const selectedItem = getInventoryItems().find(item =>
            item.inventoryIndex === state.selectedSpellbookIndex &&
            item.category === "SPELLBOOK"
        );
        if (selectedItem) {
            const context = element("section", "xan-item-context");
            context.appendChild(element("h3", "xan-item-context-heading", selectedItem.name));
            context.appendChild(element("p", "xan-item-context-copy",
                state.spellbookReadView ? "CONTENTS RECORDED IN THIS SPELLBOOK" : "SELECT AN ACTION."
            ));

            if (state.spellbookReadView) {
                const catalogue = getSpellbook(selectedItem.spellbookId);
                const contents = element("ul", "xan-item-context-content");
                if (catalogue) {
                    for (const skillId of catalogue.spells || []) {
                        const skill = getSkillRules(skillId);
                        const skillName = skill?.name ||
                            skillId.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
                        contents.appendChild(element("li", "", "Spell: " + skillName));
                    }
                    for (const conditionId of catalogue.conditions || []) {
                        const condition = getSkillRules(conditionId);
                        const conditionName = condition?.name ||
                            conditionId.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
                        const description = condition?.description;
                        contents.appendChild(element(
                            "li", "",
                            "Condition: " + conditionName + (description ? " — " + description : "")
                        ));
                    }
                } else {
                    contents.appendChild(element("li", "", "No catalogue entry is available for this Spellbook."));
                }
                context.appendChild(contents);
            }

            const actions = element("div", "xan-item-context-actions");
            if (!state.spellbookReadView) {
                const read = makeCommand("READ", "inventory.readSpellbook." + selectedItem.inventoryIndex);
                read.dataset.spellbookAction = "read";
                actions.appendChild(read);
                const transmog = makeCommand("TRANSMOG", "purification.transmog." + selectedItem.inventoryIndex);
                transmog.dataset.spellbookAction = "transmog";
                actions.appendChild(transmog);
                const transferBook = getSpellbook(selectedItem.spellbookId);
                const currentClass = String(state.data.player?.class || "onmyoji").toLowerCase().replace(/[ōö]/g, "o").replace(/[\s-]+/g, "_");
                if (currentClass === "onmyoji" && state.data.doggo.form >= 13 && (transferBook?.conditions || []).length > 0) {
                    const transfer = makeCommand("TRANSFER", "inventory.transferSpellbook." + selectedItem.inventoryIndex);
                    transfer.dataset.spellbookAction = "transfer";
                    actions.appendChild(transfer);
                }
            }
            const close = makeCommand("CLOSE", "inventory.closeSpellbook");
            close.dataset.spellbookAction = "close";
            actions.appendChild(close);
            context.appendChild(actions);
            shop.appendChild(context);
        } else {
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
        }
    }

    panel.appendChild(shop);
}

function renderDosaMysticArts(panel) {
    const section = makeSection("MYSTIC ARTS // PURIFICATION & OCCULTISM");
    const wheel = element("div", "xan-mystic-wheel");

    const purification = element("section", "xan-mystic-half purification");
    purification.appendChild(element("h3", "xan-mystic-half-title", "PURIFICATION"));
    const purificationNodes = element("div", "xan-mystic-nodes");
    for (const [label, command] of [
        ["SEAL", "purification.seal"],
        ["OSMOSE", "purification.osmose"],
        ["TRANSMOG", "purification.transmog"]
    ]) {
        const button = makeCommand(label, command);
        button.classList.add("xan-mystic-node");
        purificationNodes.appendChild(button);
    }
    purification.appendChild(purificationNodes);

    const occult = element("section", "xan-mystic-half occult");
    occult.appendChild(element("h3", "xan-mystic-half-title", "OCCULTISM"));
    const occultNodes = element("div", "xan-mystic-nodes");
    for (const [label, command] of [
        ["EMBALM", "occult.embalm"],
        ["CREATE TAROT", "occult.createTarot"],
        ["FUSE TAROTS", "occult.fuseTarots"]
    ]) {
        const button = makeCommand(label, command);
        button.classList.add("xan-mystic-node");
        occultNodes.appendChild(button);
    }
    occult.appendChild(occultNodes);

    wheel.appendChild(purification);
    wheel.appendChild(occult);
    wheel.appendChild(element("div", "xan-mystic-emblem", "☯"));
    section.appendChild(wheel);
    section.appendChild(element("p", "xan-help-text", "Mystic Arts are separate from Player Class Abilities. Call a Charm from Inventory to summon its Yōma."));
    panel.appendChild(section);
}

function renderAbilities(panel) {
    const currentClass = String(state.data.player?.class || "onmyoji").toLowerCase();
    if (currentClass === "onmyoji") {
        renderDosaMysticArts(panel);
        return;
    }

    const subclassId = String(state.data.player?.subclass || "").trim().toLowerCase();
    const subclassAbilities = PLAYER_SUBCLASS_ABILITIES[currentClass]?.[subclassId] || [];
    if (!subclassId || subclassAbilities.length === 0) {
        panel.appendChild(element("div", "xan-empty", "Select a discipline in Character Select to display its interface here."));
        return;
    }

    const section = makeSection("DISCIPLINE // " + subclassId.replace(/_/g, " ").toUpperCase());
    if (currentClass === "gambler" && subclassId === "twelve_chambers") {
        const discipline = element("div", "xan-gambler-discipline");
        discipline.appendChild(element("p", "xan-help-text", "The Gambler's revolver and the Sharpshooter's ghost cylinder resolve through one matching chamber."));
        discipline.appendChild(makeCommand("ACTIVATE 12 CHAMBERS", "ability.twelve_chambers"));
        const outcomes = element("div", "xan-gambler-outcomes");
        for (const name of ["DEVIL", "EMPRESS", "TOWER", "JUDGEMENT", "HIEROPHANT", "FOOL"]) {
            outcomes.appendChild(element("div", "xan-gambler-outcome", name));
        }
        discipline.appendChild(outcomes);
        section.appendChild(discipline);
        panel.appendChild(section);
        return;
    }

    const commands = element("div", "xan-command-grid");
    const legacyCommands = {
        embalm: "occult.embalm",
        create_tarot: "occult.createTarot",
        fuse_tarots: "occult.fuseTarots",
        seal: "purification.seal",
        osmose: "purification.osmose",
        transmog: "purification.transmog"
    };
    let visibleActions = 0;
    for (const skillId of subclassAbilities) {
        if (skillId === "homunculus_arts") {
            section.appendChild(element("p", "xan-help-text", "Select a Tarot in Inventory to use Homunculus Arts."));
            continue;
        }
        const command = legacyCommands[skillId] || "ability." + skillId;
        commands.appendChild(makeCommand(skillId.replace(/_/g, " ").toUpperCase(), command));
        visibleActions += 1;
    }
    if (visibleActions === 0) {
        section.appendChild(element("div", "xan-empty", "No direct action is available in this discipline panel."));
    } else {
        section.appendChild(commands);
    }
    panel.appendChild(section);
}

function renderDoggo(panel) {
    const section = makeSection("DOGGO COMMANDS");
    const commands = element("div", "xan-command-grid");

    commands.appendChild(makeCommand("SWIPE", "doggo.swipe"));
    commands.appendChild(makeCommand("GNASH", "doggo.gnash"));
    commands.appendChild(makeCommand("GUARD", "doggo.guard"));
    const acquiredSkills = Array.isArray(state.data.doggo.acquiredSkills)
        ? state.data.doggo.acquiredSkills
        : [];
    if (acquiredSkills.includes("devour")) {
        commands.appendChild(makeCommand("DEVOUR", "doggo.devour"));
    }
    commands.appendChild(makeCommand(
        "BARGAIN",
        "doggo.bargain",
        Number(state.data.doggo.hp) > 0
    ));

    section.appendChild(commands);
    panel.appendChild(section);

    const info = makeSection("DOGGO STATUS");
    const doggo = state.data.doggo;
    const cap = getDoggoGpCap(doggo.form);
    info.appendChild(element(
        "div",
        "xan-empty",
        cap === null
            ? "Doggo has reached the final form."
            : `Form ${doggo.form} · GP ${doggo.gp}/${cap}`
    ));
    panel.appendChild(info);

    const conditionSlot = makeSection("SPELLBOOK CONDITION SLOT");
    const equippedCondition = doggo.spellbookConditionSlot;
    conditionSlot.appendChild(element(
        "div",
        "xan-empty",
        doggo.form < 13
            ? "Unlocks at Form 13."
            : equippedCondition?.name
                ? equippedCondition.name + " · " + equippedCondition.spellbookName
                : "Empty."
    ));
    panel.appendChild(conditionSlot);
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
    section.appendChild(element("p", "xan-help-text", "CALL: select a Charm in Inventory to summon its Yōma."));

    section.appendChild(commands);
    panel.appendChild(section);
}

/* =========================================================
   MERCHANT STOREFRONT
   ========================================================= */

function getMerchantProducts() {
    const supplied = state.data.merchant?.inventory;

    if (!Array.isArray(supplied) || supplied.length === 0) {
        return MERCHANT_CATALOG;
    }

    const overrides = new Map(
        supplied
            .filter(item => item && item.id)
            .map(item => [item.id, item])
    );

    return MERCHANT_CATALOG.map(product => ({
        ...product,
        ...(overrides.get(product.id) || {})
    }));
}

function getMerchantPayment(product) {
    if (product.resource === "GOLD") {
        if (Number.isFinite(product.price)) {
            return `${product.price} G`;
        }

        return "Gold price TBD";
    }

    if (product.resource === "TAROT") {
        if (Number.isFinite(product.tarotCost)) {
            const tarotType = String(product.tarotType || "TAROT").toUpperCase();
            return `${product.tarotCost} ${tarotType}`;
        }

        return "Tarot cost TBD";
    }

    return "Payment TBD";
}

function getMerchantTarotCount(category) {
    const inventory = Array.isArray(state.data?.inventory) ? state.data.inventory : [];
    return inventory.reduce((total, item) => {
        const itemCategory = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
        if (itemCategory !== category) return total;
        const quantity = Number.isInteger(item.quantity) ? item.quantity :
            Number.isInteger(item.count) ? item.count : 1;
        return total + Math.max(0, quantity);
    }, 0);
}

function createProductCard(product) {
    const card = element("article", "xan-product");

    const art = element(
        "div",
        `xan-product-art ${product.category === "CHARM" ? "charm" : ""}`
    );
    art.appendChild(createIconNode(
        product.iconSrc || product.src || "",
        getCategoryGlyph(product.category),
        "xan-product-icon",
        product.category
    ));

    const body = element("div", "xan-product-body");

    body.appendChild(element(
        "div",
        "xan-product-type",
        product.category === "CHARM" ? "CHARM" : "SPELLBOOK"
    ));

    body.appendChild(element("h3", "xan-product-name", product.name));
    if ((product.category === "SPELLBOOK" || product.category === "CHARM") && product.rarity) {
        body.appendChild(element(
            "div",
            "xan-product-rarity",
            `RARITY: ${product.rarity}`
        ));
    }
    if (product.category === "CHARM") {
        const durability = Number.isInteger(product.battlesToBreak)
            ? `BREAKS AFTER ${product.battlesToBreak} SUMMONED BATTLES`
            : product.rarity === "Master" ? "DOES NOT BREAK" : "";
        if (durability) body.appendChild(element("div", "xan-product-rarity", durability));
    }
    body.appendChild(element(
        "div",
        "xan-product-description",
        product.description
    ));

    const details = element("ul", "xan-product-details");

    for (const description of product.contents || []) {
        details.appendChild(element("li", "", description));
    }

    body.appendChild(details);

    const payment = element("div", "xan-product-payment");
    payment.appendChild(element("span", "", "PAYMENT"));
    payment.appendChild(element(
        "strong",
        "",
        getMerchantPayment(product)
    ));

    body.appendChild(payment);

    if (
        product.category === "SPELLBOOK" &&
        product.resource === "GOLD" &&
        Number.isFinite(product.price)
    ) {
        const canAfford = state.data.player.gold >= product.price;
        const button = makeCommand("PURCHASE", "merchant.buy." + product.id, !canAfford);
        if (!canAfford) button.title = "Not enough Gold.";
        body.appendChild(button);
    } else if (
        product.category === "CHARM" &&
        product.resource === "TAROT" &&
        ["TAROT", "LUCKY TAROT"].includes(String(product.tarotType || "").toUpperCase()) &&
        Number.isInteger(product.tarotCost) && product.tarotCost > 0
    ) {
        const tarotType = String(product.tarotType).toUpperCase();
        const canAfford = getMerchantTarotCount(tarotType) >= product.tarotCost;
        const button = makeCommand("PURCHASE", "merchant.buy." + product.id, !canAfford);
        if (!canAfford) button.title = "Requires " + product.tarotCost + " " + tarotType + ".";
        body.appendChild(button);
    } else {
        const button = element("button", "xan-product-buy", "COMING SOON");
        button.type = "button";
        button.disabled = true;
        button.title = "This product's purchase rules are not configured.";
        body.appendChild(button);
    }

    card.appendChild(art);
    card.appendChild(body);

    return card;
}

function renderOldHagShop(panel) {
    const shop = element("div", "xan-shop");
    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker", "OLD HAG // ACCESSORY TRADE"));
    banner.appendChild(element("h3", "xan-shop-heading", "Accessories"));
    banner.appendChild(element("div", "xan-shop-subtitle", "Each accessory costs 500 Gold. Its STAT is randomly assigned when purchased."));
    shop.appendChild(banner);
    const balance = element("div", "xan-shop-balance");
    balance.appendChild(element("span", "", "AVAILABLE FUNDS"));
    balance.appendChild(element("strong", "", `${state.data.player.gold} G`));
    shop.appendChild(balance);
    const products = [
        ["head_face", "Gold Mask", "+4 base STAT"], ["ring", "Gold Ring", "+1 base STAT"],
        ["earring", "Gold Earring", "+2 base STAT"], ["brooch", "Gold Brooch", "+2 base STAT · +1 MAX HP"],
        ["amulet", "Gold Amulet", "+3 base STAT · +1 MAX MP or MAX HP"]
    ];
    const grid = element("div", "xan-shop-grid");
    for (const [slot, name, effect] of products) {
        const card = element("article", "xan-product");
        const art = element("div", "xan-product-art");
        art.appendChild(createIconNode("", getCategoryGlyph("ACCESSORY"), "xan-product-icon", "ACCESSORY"));
        const body = element("div", "xan-product-body");
        body.appendChild(element("div", "xan-product-type", "ACCESSORY"));
        body.appendChild(element("h3", "xan-product-name", name));
        body.appendChild(element("div", "xan-product-description", effect + " before rarity bonus."));
        const payment = element("div", "xan-product-payment");
        payment.appendChild(element("span", "", "PRICE"));
        payment.appendChild(element("strong", "", "500 G"));
        body.appendChild(payment);
        body.appendChild(makeCommand("PURCHASE", "accessory.buy." + slot, state.data.player.gold < 500));
        card.appendChild(art);
        card.appendChild(body);
        grid.appendChild(card);
    }
    shop.appendChild(grid);
    shop.appendChild(makeCommand("RETURN TO TALK", "talk.shopBack"));
    panel.appendChild(shop);
}

function renderMerchant(panel) {
    if (state.talkEncounter?.active && state.talkEncounter.shopMode && state.talkEncounter.talkerId === "yamauba") {
        renderOldHagShop(panel);
        return;
    }
    const shop = element("div", "xan-shop");

    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker", "XANADU EXCHANGE"));
    banner.appendChild(element("h3", "xan-shop-heading", "Merchant"));
    banner.appendChild(element(
        "div",
        "xan-shop-subtitle",
        "Rare texts, occult instruments, and unusual companions."
    ));
    shop.appendChild(banner);

    const balance = element("div", "xan-shop-balance");
    balance.appendChild(element("span", "", "AVAILABLE FUNDS"));
    balance.appendChild(element(
        "strong",
        "",
        `${state.data.player.gold} G`
    ));
    shop.appendChild(balance);

    const search = element("input", "xan-shop-search");
    search.type = "search";
    search.placeholder = "Search the shop...";
    search.setAttribute("aria-label", "Search merchant inventory");
    search.value = state.merchantSearch;
    search.dataset.merchantSearch = "true";
    shop.appendChild(search);

    const categories = element("div", "xan-shop-categories");

    for (const category of ["ALL", "SPELLBOOKS", "CHARMS"]) {
        const button = element(
            "button",
            `xan-shop-category ${state.merchantCategory === category ? "active" : ""}`,
            category
        );

        button.type = "button";
        button.dataset.merchantCategory = category;
        const iconCategory = category === "SPELLBOOKS" ? "SPELLBOOK" :
            category === "CHARMS" ? "CHARM" : "ALL";
        addCategoryIcon(
            button,
            iconCategory,
            state.data.merchantCategoryIcons?.[category] || ""
        );
        categories.appendChild(button);
    }

    shop.appendChild(categories);

    const products = getMerchantProducts();
    const normalizedSearch = state.merchantSearch.trim().toLowerCase();

    const filtered = products.filter(product => {
        const categoryMatches =
            state.merchantCategory === "ALL" ||
            (state.merchantCategory === "SPELLBOOKS" &&
                product.category === "SPELLBOOK") ||
            (state.merchantCategory === "CHARMS" &&
                product.category === "CHARM");

        const searchable = [
            product.name,
            product.description,
            ...(product.contents || [])
        ].join(" ").toLowerCase();

        return categoryMatches && searchable.includes(normalizedSearch);
    });

    const results = element("div", "xan-shop-results");
    results.appendChild(element("span", "", "CATALOG"));
    results.appendChild(element(
        "span",
        "",
        `${filtered.length} ITEMS`
    ));
    shop.appendChild(results);

    const grid = element("div", "xan-shop-grid");

    if (filtered.length === 0) {
        grid.appendChild(element(
            "div",
            "xan-shop-empty",
            "No matching merchandise."
        ));
    } else {
        for (const product of filtered) {
            grid.appendChild(createProductCard(product));
        }
    }

    shop.appendChild(grid);

    const note = element(
        "div",
        "xan-shop-note",
        "Spellbooks use session-assigned Gold prices. Yōma Charms use session-assigned rarity and are acquired with regular or Lucky Tarots."
    );

    const hideItems = getInventoryItems().filter(item => item.category === "HIDE");
    if (hideItems.length > 0) {
        const sellSection = makeSection("SELL MATERIALS");
        const sellRow = element("div", "xan-ability-row");
        for (const hide of hideItems) {
            sellRow.appendChild(makeCommand("SELL HIDE // 10 G EACH · ×" + hide.quantity, "merchant.sellHide." + hide.inventoryIndex));
        }
        sellSection.appendChild(sellRow);
        shop.appendChild(sellSection);
    }

    shop.appendChild(note);
    panel.appendChild(shop);
}

/* =========================================================
   SESSION
   ========================================================= */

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

/* =========================================================
   PANEL RENDERING
   ========================================================= */

function renderPanelContent(panel, panelName) {
    clear(panel);
    panel.appendChild(element(
        "h2",
        "xan-panel-title",
        panelName === "BAG" ? "INVENTORY" :
            panelName === "EQUIPMENT" ? "EQUIPMENT" :
            panelName === "SESSION" ? "SESSION STATUS" :
            panelName === "ABILITIES" ? (state.data.player?.class === "onmyoji" ? "MYSTIC ARTS" : "DISCIPLINE") : panelName
    ));

    switch (panelName) {
        case "STATUS": renderStatusService(panel); break;
        case "BAG": renderBag(panel); break;
        case "EQUIPMENT": renderEquipment(panel); break;
        case "ABILITIES": renderAbilities(panel); break;
        case "DOGGO": renderDoggo(panel); break;
        case "OCCULT": renderOccult(panel); break;
        case "PURIFICATION": renderPurification(panel); break;
        case "MERCHANT": renderMerchant(panel); break;
        case "SESSION": renderSession(panel); break;
        default:
            panel.appendChild(element("div", "xan-service-placeholder",
                "OPTIONS // CONFIGURATION PANEL NOT YET AVAILABLE"));
            break;
    }
}

function renderServicePane() {
    const pane = state.root.querySelector('[data-role="service-pane"]');
    const content = state.root.querySelector('[data-role="service-content"]');
    const title = state.root.querySelector('[data-role="service-title"]');
    if (!pane || !content || !title) return;

    if (!state.activeService) {
        pane.hidden = true;
        clear(content);
    } else {
        pane.hidden = false;
        title.textContent = SERVICE_PANEL_LABELS[state.activeService] || state.activeService;
        renderPanelContent(content, state.activeService);
    }

    for (const button of state.root.querySelectorAll("[data-service]")) {
        const active = button.dataset.service === state.activeService;
        button.classList.toggle("active", active);
        button.setAttribute("aria-expanded", String(active));
    }
}

function renderPanel() {
    if (!state.root || !state.data) return;
    if ((state.data.player?.class !== "onmyoji" &&
        ["DOGGO", "OCCULT", "PURIFICATION"].includes(state.activePanel)) ||
        (state.activePanel === "OCCULT" && state.data.player?.subclass !== "occultism") ||
        (state.activePanel === "PURIFICATION" && state.data.player?.subclass !== "purification")) {
        state.activePanel = "ABILITIES";
    }
    closeProductContext();
    const panel = state.root.querySelector('[data-role="panel"]');
    renderPanelContent(panel, state.activePanel);
    renderServicePane();
    for (const button of state.root.querySelectorAll("[data-panel]")) {
        button.classList.toggle("active", button.dataset.panel === state.activePanel);
    }
}

/* =========================================================
   EVENT LOG
   ========================================================= */

function renderLog() {
    if (!state.root || !state.data) return;

    const container = state.root.querySelector('[data-role="log"]');
    clear(container);

    const entries = Array.isArray(state.data.log)
        ? state.data.log.slice(-100)
        : [];

    for (const entry of entries) {
        container.appendChild(element(
            "div",
            `xan-log-entry ${entry.type || "system"}`,
            entry.text
        ));
    }

    container.scrollTop = container.scrollHeight;
}

function addLog(text, type = "system") {
    if (!state.gameplay) {
        throw new Error(
            "[XANADU] Cannot add a log entry before Gameplay Authority is connected."
        );
    }

    state.gameplay.addLog(String(text), type);
    return true;
}

/* =========================================================
   COMMAND EVENTS
   ========================================================= */

function emitCommand(command) {
    const detail = {
        command,
        panel: getPanel(),
        timestamp: Date.now()
    };

    state.root.dispatchEvent(new CustomEvent("xanadu:command", {
        detail,
        bubbles: true
    }));

    for (const listener of [...state.commandListeners]) {
        listener(detail);
    }
}

function renderCharacterSelect() {
    const classes = [
        {
            id: "onmyoji", name: "Onmyōji",
            role: "Occult practitioner // spell and spirit control",
            description: "A versatile occult combatant who manipulates damage over time, protects the party, harvests enemy abilities, and seals supernatural threats.",
            abilities: [
                ["Burn", "1 MP; 2-turn cooldown. Deals 1 damage immediately, then 1 damage per turn for 2 turns."],
                ["Shield", "Restores 1 Player HP for 1 turn and reduces incoming damage by 1 per hit for the party for 2 turns."]
            ],
            subclasses: [
                { id: "occultism", name: "Occultism", description: "Corpse rites, enemy-skill harvesting, and Tarot crafting.", abilities: [
                    ["Embalm", "Targets an enemy at 30% HP or less; deals 1 damage at each round end until death. Normal loot is forfeited; a Burial Mound remains after battle."],
                    ["Create Tarot", "Consumes a Burial Mound and creates one Tarot containing one randomly selected recorded Spell or Yōma ability from the fallen enemy."],
                    ["Fuse Tarot", "Consumes two regular Tarots to create one Lucky Tarot, retaining one stored ability at random with equal 50/50 odds."]
                ]},
                { id: "purification", name: "Purification", description: "Resource exchange, item conversion, and sealing.", abilities: [
                    ["Seal", "Consumes all current MP; 40% chance to instantly kill one eligible enemy. 3-turn cooldown. Boss and Swarm excluded; Stalkers eligible. A miss costs 1 HP."],
                    ["Osmose", "Exchanges 1 HP for 1 MP."],
                    ["Transmog", "Costs 1 MP; consumes the selected Spellbook and creates one Talisman."]
                ]}
            ]
        },
        {
            id: "mercenary", name: "Mercenary",
            role: "Direct-fire combatant // damage support",
            description: "A reliable shooter who strengthens allies, mitigates incoming damage, and uses specialized ammunition and area attacks.",
            abilities: [
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses."],
                ["Grenade", "2 MP; 3-turn cooldown. Medium Chance to hit all enemies for 2 shrapnel damage; Low Chance to inflict 1 damage per turn for the following 2 turns."]
            ],
            subclasses: [
                { id: "combat_stim", name: "Combat Stim", description: "Enhances friendly targets and controls damage over time.", abilities: [
                    ["Adrenaline", "0 cost; 2-turn cooldown. One friendly target deals +1 damage for 1 turn."],
                    ["Panacea", "No cost. Medium Chance (40%) to immediately end damage-per-turn effects on one friendly target."],
                    ["Ironhide", "2 MP. One friendly target receives half damage for 2 turns."]
                ]},
                { id: "bullet", name: "Bullet", description: "Elemental ammunition, specialized kills, and battlefield coverage.", abilities: [
                    ["Phosphorous", "1 MP. Adds fire damage to the next Shoot; target takes 1 damage per turn for 3 turns."],
                    ["Salpeter", "2 MP. Kills a Unit-class Yōma in one shot."],
                    ["Diamond Rain", "4 MP. Deals 1 damage to all enemies; Low Chance (20%) to deal double damage."]
                ]}
            ]
        },
        {
            id: "hunter", name: "Hunter",
            role: "Marksman // companion coordination",
            description: "A precision fighter who marks prey for increased Companion damage and wields a loyal werebeast Hound as a second skill set.",
            abilities: [
                ["Mark", "0 cost; 2-turn cooldown. Marks one enemy so Charm Yōma and Companions deal +1 damage to it. Active duration is unspecified."],
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses."]
            ],
            subclasses: [
                { id: "hound", name: "Hound", description: "A large werebeast Yōma, fully controlled by Hunter. It scouts, stalks, clears obstacles, and goads targets into Hunter's sights. Baseline: 12 HP, 8 MP, 0 GP; cannot evolve and levels like a human Player using human STATs. It does not learn new Yōma skills like Doggo.", abilities: [
                    ["Eat", "High Chance to consume a weakened enemy, restoring 3 HP and 1 MP to Hound."],
                    ["Bodyguard", "2 Hound MP. Takes the next blow intended for Hunter."],
                    ["Assault", "1 Hound MP. Deals 2 damage to Hunter's indicated target, or 3 while Mark is active."],
                    ["Roar / Swipe", "Hound Yōma skills; consult the Yōma Ability Ledger for their definitions."],
                    ["Poach", "1 MP; instant. Medium Chance to harvest Hide (10 Gold each); Low Chance to also harvest a Spellbook. Failure forfeits Hunter's next turn."]
                ]}
            ]
        },
        {
            id: "brawler", name: "Brawler",
            role: "Close-combatant // stance fighter",
            description: "A melee specialist who manages defensive and offensive stance gauges before committing to sweeping or chained attacks.",
            abilities: [
                ["Guard Stance", "Takes 1 less damage from all sources and deals 1 less damage; accumulates a 5-point damage-taken gauge. When leaving this stance, consuming its gauge makes the first hit in Killer Stance deal double damage."],
                ["Killer Stance", "Takes 2 more damage and deals 2 more damage; accumulates a 10-point damage-dealt gauge. When leaving this stance, consuming its gauge makes attackers take 1 damage whenever they act directly against Brawler, hit or miss."]
            ],
            subclasses: [
                { id: "berserk", name: "Berserk", description: "Trades personal vitality for attacks that strike the entire enemy group.", abilities: [
                    ["Wild Instinct", "4 MP. For 2 turns, hits affect all enemies. Brawler takes 1 HP damage at the end of the casting turn."]
                ]},
                { id: "pugilist", name: "Pugilist", description: "Jabs, sweeping strikes, and chained blows.", abilities: [
                    ["Stinger", "2 MP. Fires four jabs at random enemies; each has a Low Chance to hit and punctures resistance. Each successful hit adds 1 damage; base jab damage is unspecified."],
                    ["Roundhouse", "2 MP and 1 HP. Deals 2 damage to all enemies."],
                    ["Blitz", "3 MP. Hits one enemy three times for 1 damage per hit; the target forfeits its following turn if any hit lands."]
                ]}
            ]
        },
        {
            id: "gambler", name: "Gambler",
            role: "Risk specialist // deception and firearms",
            description: "A volatile combatant who manipulates enemy behavior, wagers resources for temporary advantages, and channels chance through a rotating chamber.",
            abilities: [
                ["Bluff", "Low Chance (20%) to convince one enemy to leave; failure draws enemy aggro."],
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses."],
                ["Coin Toss", "5 Gold and 1 MP; result lasts 2 turns. Heads: Shoot +1 damage and each successful shot drains 1 HP. Tails: Shoot deals 0 damage and Bluff chance becomes 50%."]
            ],
            subclasses: [
                { id: "miser", name: "Miser", description: "Turns bargaining and desperation into combat leverage.", abilities: [
                    ["Haggle", "1 HP and 1 Gold; lasts 1 turn and halves Gambler Class Ability costs."],
                    ["Extort", "3 MP. At 30% HP or less: Medium Chance to extort Tarot or Gold per enemy ledger and size; Low Chance to extort a Yōma Charm."]
                ]},
                { id: "twelve_chambers", name: "12 Chambers", description: "A double-tumbler weapon: the ghost gun spins opposite the actual gun. Both must match for the effect; identical ghost-gun landing satisfies the bonus condition. Explosion deals half each target's current HP.", abilities: [
                    ["Devil", "+1 damage; Gambler takes 1 damage per action per turn for 2 turns."],
                    ["Empress", "Enemies ignore Gambler for 1 turn."],
                    ["Tower", "Gambler takes 2 less damage for 2 turns."],
                    ["Judgement", "All enemies take 1 damage and 1 damage per action per turn for 3 turns."],
                    ["Hierophant", "Adds current HP value to MP without consuming HP."],
                    ["Fool", "Seals all abilities for 1 turn; the next ability cast gains +3 damage."]
                ]}
            ],
            note: "Gambler intentionally has three defining Class Abilities. Six of the twelve chamber outcomes are currently specified."
        },
        {
            id: "soul_etcher", name: "Soul Etcher",
            role: "Soul-energy combatant // Charm and Tarot techniques",
            description: "A supernatural fighter who weaponizes condensed soul energy, substitutes a Charm Yōma into danger, casts Tarot skills through Yōma techniques, and subsumes weakened beings.",
            abilities: [
                ["Crystalize", "Deals 1 damage. After a target takes three Crystalize hits, the third-hit sequence deals 2 damage to all enemies."],
                ["Substitute", "Summons a Charm Yōma to take incoming damage in Soul Etcher's place for 2 turns. If killed early, Soul Etcher takes 1 HP and 1 MP damage; the Charm item is not consumed."]
            ],
            subclasses: [
                { id: "homunculus_arts", name: "Homunculus Arts", description: "Uses stored enemy techniques through Tarot vessels.", abilities: [
                    ["Homunculus Arts", "1 HP. Uses Tarot skills as a Yōma would; the Tarot is destroyed after use."]
                ]},
                { id: "body_horror", name: "Body Horror", description: "Consumes weakened supernatural beings to regenerate.", abilities: [
                    ["Body Horror", "At 30% HP or less, subsumes a Charm Yōma or enemy Yōma, restoring 4 HP and 2 MP. The target becomes a corpse after 2 turns."]
                ]}
            ]
        }
    ];

    const currentClassId = String(state.data?.player?.class || "onmyoji")
        .trim().toLowerCase().replace(/[ōö]/g, "o").replace(/[\s-]+/g, "_");
    const selectedClass = classes.find(playerClass => playerClass.id === currentClassId) || classes[0];

    const abilityMarkup = ability => {
        const [name, description] = ability;
        return `
            <div class="xan-class-ability">
                <div class="xan-class-ability-head">
                    <strong>${name}</strong>
                </div>
                <p>${description}</p>
            </div>`;
    };

    const subclassMarkup = (subclass, classId) => `
        <section class="xan-class-subclass">
            <h5>${subclass.name}</h5>
            <p>${subclass.description}</p>
            ${subclass.abilities.map(abilityMarkup).join("")}
            <button class="xan-class-select" type="button"
                data-select-subclass="${classId}:${subclass.id}"
                aria-pressed="${state.data.player?.class === classId && state.data.player?.subclass === subclass.id}"
                ${state.data.player?.class !== classId ? "disabled" : ""}>
                ${state.data.player?.class === classId && state.data.player?.subclass === subclass.id ? "CURRENT DISCIPLINE" : "SELECT DISCIPLINE"}
            </button>
        </section>`;

    return `
        <section class="xan-menu-copy">
            <h2>CHARACTER SELECT</h2>
            <p class="xan-class-intro">Choose the Player class for this run. Select a class card to inspect its defining abilities and subclass disciplines; the selected class becomes the active Player identity used by gameplay.</p>
        </section>
        <section class="xan-class-framework" aria-label="Shared Player combat framework">
            <div>
                <h3>SHARED PLAYER ABILITIES</h3>
                <p><strong>Inspect / Talk:</strong> General Player interaction ability, independent of class.</p>
                <p><strong>Guard:</strong> Player-selected action; incoming damage to the guarding actor is capped at 1 per hit during the following enemy turn. Expires at round end. Doggo has Guard only in Onmyōji runs; summoned friendly Charm Yōma have Guard in every class.</p>
                <p><strong>Call / Dismiss:</strong> Available when a Charm is in Player inventory. Call summons its stored Yōma into an empty Companion slot for exactly 3 MP; no Talismans are consumed and no additional MP is drained. Doggo BARGAIN is separate.</p>
            </div>
            <div>
                <h3>PLAYER STAT PROFILE // STARTING VALUES</h3>
                <div class="xan-class-stat-grid">
                    <div class="xan-class-stat"><strong>WIT 01</strong><span>Spell damage</span></div>
                    <div class="xan-class-stat"><strong>SOUL 01</strong><span>Subclass damage</span></div>
                    <div class="xan-class-stat"><strong>HUMANITY 01</strong><span>Companion damage</span></div>
                    <div class="xan-class-stat"><strong>MIGHT 01</strong><span>Class Ability damage</span></div>
                </div>
                <p>All four stats begin at 1. On level-up, one stat is randomly increased by +1 to +3; the Player does not choose the stat or increment.</p>
                <p>Next-level XP = Player Level + (Doggo Form × lowest of WIT, SOUL, HUMANITY, and MIGHT).</p>
            </div>
        </section>
        <section class="xan-class-grid" aria-label="Selectable Player classes">
            ${classes.map((playerClass, index) => {
                const selected = playerClass.id === selectedClass.id;
                return `
                    <article class="xan-class-card ${selected ? "is-selected" : ""}">
                        <header class="xan-class-card-head">
                            <span class="xan-class-index">PLAYER CLASS // 0${index + 1}</span>
                            <h3>${playerClass.name}</h3>
                            <p class="xan-class-role">${playerClass.role}</p>
                        </header>
                        <p class="xan-class-description">${playerClass.description}</p>
                        <h4 class="xan-class-section-title">CLASS ABILITIES</h4>
                        ${playerClass.abilities.map(abilityMarkup).join("")}
                        <h4 class="xan-class-section-title">SUBCLASS DISCIPLINES</h4>
                        ${playerClass.subclasses.map(subclass => subclassMarkup(subclass, playerClass.id)).join("")}
                        ${playerClass.note ? `<p class="xan-class-shared-note">${playerClass.note}</p>` : ""}
                        <button class="xan-class-select" type="button"
                            data-select-class="${playerClass.id}"
                            data-class-name="${playerClass.name}"
                            aria-pressed="${selected}"
                            ${selected ? "disabled" : ""}>
                            ${selected ? "CURRENT CLASS" : "SELECT CLASS"}
                        </button>
                    </article>`;
            }).join("")}
        </section>
        <button class="xan-menu-button" type="button" data-menu-action="START"><span>BEGIN AS ${selectedClass.name.toUpperCase()}</span><span>→</span></button>
        <button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>`;
}

function renderMenuScreen(screen) {
    const content = state.root?.querySelector('[data-role="menu-content"]');
    if (!content) return;

    state.menuScreen = screen;
    const menuPanel = state.root?.querySelector(".xan-menu-panel");
    menuPanel?.classList.toggle("is-character-select", screen === "CHARACTER");

    if (screen === "CHARACTER") {
        content.innerHTML = renderCharacterSelect();
        return;
    }

    const pages = {
        HELP: {
            title: "HELP",
            body: "Explore the world, investigate its ruins, and use the available controls to move and interact. Further controls guidance will be added as the gameplay systems are finalized.",
            back: true
        },
        ABOUT: {
            title: "ABOUT XANADU",
            body: "Xanadu is a first-person fantasy exploration game. Its world is assembled from authored maps and connected gameplay systems.",
            back: true
        },
        QUIT: {
            title: "LEAVE XANADU",
            body: "A browser game cannot close its own tab unless it was opened by script. You may close this browser tab to leave the game.",
            back: true
        }
    };

    if (screen === "MAIN") {
        content.innerHTML = `
            <nav class="xan-menu-actions" aria-label="Main menu">
                <button class="xan-menu-button" type="button" data-menu-action="START"><span>START GAME</span><span>01</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="CHARACTER"><span>CHARACTER SELECT</span><span>02</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="HELP"><span>HELP</span><span>03</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="ABOUT"><span>ABOUT</span><span>04</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="QUIT"><span>QUIT GAME</span><span>05</span></button>
            </nav>`;
        return;
    }

    const page = pages[screen];
    if (!page) return;
    content.innerHTML = `
        <section class="xan-menu-copy">
            <h2>${page.title}</h2>
            <p>${page.body}</p>
        </section>
        <button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>`;
}

async function loadMenuBackground() {
    const image = state.root?.querySelector('[data-role="menu-map-background"]');
    const label = state.root?.querySelector('[data-role="menu-map-label"]');
    if (!image || !label) return;

    try {
        const mapId = window.XANADU_RUNTIME?.getAsset?.("worldMap")?.id;
        if (typeof mapId !== "string" || !/^[A-Za-z0-9_-]+$/.test(mapId)) {
            throw new Error("The selected world map is unavailable.");
        }

        const mapUrl = new URL(`../03_GEOMETRY/MAPS/${mapId}.bmp`, import.meta.url);
        const mapResponse = await fetch(mapUrl);
        if (!mapResponse.ok) throw new Error(`Map "${mapId}" request failed (HTTP ${mapResponse.status}).`);

        image.src = mapUrl.href;
        image.addEventListener("error", () => {
            label.textContent = "MAP BACKDROP UNAVAILABLE";
        }, { once: true });
        state.menuMapId = mapId;
        label.textContent = `MAP BACKDROP // ${mapId.toUpperCase()}`;
    } catch (error) {
        label.textContent = "MAP BACKDROP UNAVAILABLE";
        console.warn("[XANADU] Main menu map backdrop unavailable:", error);
    }
}

function closeProductContext() {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) {
        state.root?.querySelectorAll(".xan-product.selected").forEach(card => card.classList.remove("selected"));
        return;
    }
    context.classList.remove("is-open");
    const owner = context.__xanOwnerCard;
    if (owner && state.root.contains(owner)) {
        owner.appendChild(context);
        owner.classList.remove("selected");
    } else {
        context.remove();
    }
    context.__xanOwnerCard = null;
}

function positionProductContext() {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) return;
    const owner = context.__xanOwnerCard;
    if (!owner || !state.root.contains(owner)) {
        closeProductContext();
        return;
    }

    const anchor = owner.getBoundingClientRect();
    const bounds = context.getBoundingClientRect();
    const width = bounds.width || 220;
    const height = bounds.height || 120;
    const gap = 12;
    let left = anchor.right + gap;
    if (left + width > window.innerWidth - 8) left = anchor.left - width - gap;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = anchor.top;
    if (top + height > window.innerHeight - 8) top = window.innerHeight - height - 8;
    top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
    context.style.left = left + "px";
    context.style.top = top + "px";
}

function openProductContext(card) {
    closeProductContext();
    const context = card.querySelector(":scope > .xan-product-body");
    if (!context) return;
    card.classList.add("selected");
    context.__xanOwnerCard = card;
    state.root.appendChild(context);
    context.classList.add("is-open");
    positionProductContext();
}

function handleProductContextDocumentClick(event) {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) return;
    const target = event.target;
    if (target instanceof Node && context.contains(target)) return;
    const card = target instanceof Element ? target.closest(".xan-product") : null;
    if (card && state.root.contains(card)) return;
    if (!state.root.contains(target)) closeProductContext();
}

function handleClick(event) {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const openContext = state.root.querySelector(".xan-product-body.is-open");
    const clickedProduct = target.closest(".xan-product");
    if (openContext && !openContext.contains(target) &&
        !(clickedProduct && state.root.contains(clickedProduct))) {
        closeProductContext();
    }

    const subclassSelectionButton = target.closest("[data-select-subclass]");
    if (subclassSelectionButton && state.root.contains(subclassSelectionButton)) {
        const [classId, subclassId] = String(subclassSelectionButton.dataset.selectSubclass || "").split(":");
        if (state.data.player?.class !== classId || !PLAYER_SUBCLASS_ABILITIES[classId]?.[subclassId]) return;
        state.gameplay.updatePlayer({ subclass: subclassId });
        state.data = state.gameplay.getState();
        renderMenuScreen("CHARACTER");
        return;
    }

    const classSelectionButton = target.closest("[data-select-class]");
    if (classSelectionButton && state.root.contains(classSelectionButton)) {
        const classId = classSelectionButton.dataset.selectClass || "";
        const className = classSelectionButton.dataset.className || classId;
        if (!Object.prototype.hasOwnProperty.call(PLAYER_CLASS_ABILITIES, classId)) {
            return;
        }

        state.gameplay.updateState({
            player: {
                class: classId,
                name: className,
                subclass: null
            },
            doggo: {
                present: classId === "onmyoji"
            }
        });
        state.data = state.gameplay.getState();
        renderMenuScreen("CHARACTER");
        return;
    }

    const menuButton = target.closest("[data-menu-action]");
    if (menuButton && state.root.contains(menuButton)) {
        const action = menuButton.dataset.menuAction;
        if (action === "START") {
            state.menuActive = false;
            state.root.classList.remove("xan-menu-active");
            state.root.querySelector('[data-role="main-menu"]')?.remove();
            return;
        }
        if (action === "BACK") {
            renderMenuScreen("MAIN");
            return;
        }
        renderMenuScreen(action);
        return;
    }

    const statusSessionToggle = target.closest("[data-status-session-toggle]");
    if (statusSessionToggle && state.root.contains(statusSessionToggle)) {
        state.statusSessionExpanded = !state.statusSessionExpanded;
        renderPanel();
        return;
    }

    const serviceButton = target.closest("[data-service]");
    if (serviceButton && state.root.contains(serviceButton)) {
        const requested = serviceButton.dataset.service;
        state.activeService = state.activeService === requested ? null : requested;
        renderPanel();
        return;
    }

    const serviceClose = target.closest("[data-service-close]");
    if (serviceClose && state.root.contains(serviceClose)) {
        state.activeService = null;
        renderPanel();
        return;
    }

    const panelButton = target.closest("[data-panel]");
    if (panelButton && state.root.contains(panelButton)) {
        const requestedPanel = panelButton.dataset.panel;
        if ((state.data.player?.class !== "onmyoji" &&
            ["DOGGO", "OCCULT", "PURIFICATION"].includes(requestedPanel)) ||
            (requestedPanel === "OCCULT" && state.data.player?.subclass !== "occultism") ||
            (requestedPanel === "PURIFICATION" && state.data.player?.subclass !== "purification")) return;
        state.activePanel = requestedPanel;
        state.activeService = null;
        renderPanel();
        return;
    }

    const categoryButton = target.closest("[data-merchant-category]");

    if (categoryButton && state.root.contains(categoryButton)) {
        state.merchantCategory = categoryButton.dataset.merchantCategory;
        renderPanel();
        return;
    }

    const inventoryCategoryButton = target.closest("[data-inventory-category]");
    if (inventoryCategoryButton && state.root.contains(inventoryCategoryButton)) {
        state.inventoryCategory = inventoryCategoryButton.dataset.inventoryCategory;
        renderPanel();
        return;
    }

    const commandButton = target.closest("[data-command]");

    if (
        commandButton &&
        state.root.contains(commandButton) &&
        !commandButton.disabled
    ) {
        const command = commandButton.dataset.command || "";
        if (command.startsWith("inventory.openSpellbook.")) {
            closeProductContext();
            state.selectedSpellbookIndex = Number(command.split(".").pop());
            state.spellbookReadView = false;
            renderPanel();
            return;
        }
        const action = commandButton.dataset.spellbookAction;
        if (action === "read" || action === "transfer") {
            closeProductContext();
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
            emitCommand(commandButton.dataset.command);
            return;
        }
        if (action === "close") {
            closeProductContext();
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
            renderPanel();
            return;
        }
        if (action === "transmog") {
            closeProductContext();
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
            emitCommand(commandButton.dataset.command);
            return;
        }
        closeProductContext();
        emitCommand(commandButton.dataset.command);
        return;
    }

    const itemCard = target.closest(".xan-product");
    if (itemCard && state.root.contains(itemCard)) {
        const activeContext = state.root.querySelector(".xan-product-body.is-open");
        if (activeContext?.__xanOwnerCard === itemCard) {
            closeProductContext();
        } else {
            openProductContext(itemCard);
        }
    }
}

function handleInput(event) {
    const target = event.target;

    if (target instanceof HTMLInputElement && target.matches("[data-minimap-opacity]")) {
        state.minimapOpacity = Math.max(0.25, Math.min(1, Number(target.value) / 100));
        const panel = state.root?.querySelector('[data-role="minimap-window"]');
        panel?.style.setProperty("--xan-minimap-opacity", String(state.minimapOpacity));
        return;
    }

    if (
        target instanceof HTMLInputElement &&
        (target.matches("[data-merchant-search]") ||
         target.matches("[data-inventory-search]"))
    ) {
        const inventorySearch = target.matches("[data-inventory-search]");
        const cursorPosition = target.selectionStart;
        if (inventorySearch) state.inventorySearch = target.value;
        else state.merchantSearch = target.value;
        renderPanel();
        const selector = inventorySearch ? "[data-inventory-search]" : "[data-merchant-search]";
        const replacement = state.root.querySelector(selector);
        replacement?.focus();
        if (cursorPosition !== null)
            replacement?.setSelectionRange(cursorPosition, cursorPosition);
    }
}

function handleChange(event) {
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.matches("[data-inventory-sort]")) {
        state.inventorySort = target.value;
        renderPanel();
    }
}

/* =========================================================
   DATA API
   ========================================================= */

function setState(nextData = {}) {
    if (
        !nextData ||
        typeof nextData !== "object" ||
        Array.isArray(nextData)
    ) {
        throw new TypeError(
            "[XANADU] Interface state must be an object."
        );
    }

    if (!state.gameplay) {
        throw new Error(
            "[XANADU] Gameplay Authority is not connected."
        );
    }

    state.gameplay.updateState(nextData);
    state.data = state.gameplay.getState();
    render();

    return getState();
}

function patchState(nextData = {}) {
    return setState(nextData);
}

function getState() {
    return state.gameplay
        ? state.gameplay.getState()
        : state.data;
}

function getPanel() {
    return state.activeService || state.activePanel;
}

function setTalkEncounter(encounter = null) {
    state.talkEncounter = encounter && typeof encounter === "object"
        ? { ...encounter }
        : null;
    if (state.talkEncounter?.inventoryMode) {
        state.inventoryCategory = "ALL";
        state.inventorySearch = "";
        state.selectedSpellbookIndex = null;
        state.spellbookReadView = false;
    }
    if (state.root) render();
    return state.talkEncounter ? { ...state.talkEncounter } : null;
}

function setPanel(panel) {
    const normalized = String(panel).toUpperCase();
    if (!ALL_PANELS.includes(normalized)) {
        throw new Error(`[XANADU] Unknown interface panel: ${panel}`);
    }

    if (normalized === "SESSION") {
        state.activeService = "STATUS";
        state.statusSessionExpanded = true;
    } else if (SERVICE_PANELS.includes(normalized)) {
        state.activeService = normalized;
        if (normalized !== "STATUS") state.statusSessionExpanded = false;
    } else {
        state.activePanel = normalized;
        state.activeService = null;
    }

    if (state.root) renderPanel();
    return SERVICE_PANELS.includes(normalized) ? state.activeService : state.activePanel;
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
    if (!state.root || !state.data) return;

    renderVitals();
    renderPanel();
    renderLog();
    renderTurnMenu();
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
        connectGameplay(context);
        connectBattle(context);

        const mount =
            context.mounts?.interface ||
            context.mount ||
            document.getElementById("interface-root");

        if (!mount) {
            throw new Error(
                "[XANADU] Interface mount #interface-root not found."
            );
        }

        if (!(mount instanceof HTMLElement)) {
            throw new TypeError(
                "[XANADU] Interface mount must be an HTML element."
            );
        }

        state.mount = mount;
        state.style = createStyles();
        document.head.appendChild(state.style);
        state.root = createInterface(mount);
        state.root.querySelector('[data-role="minimap-window"]')?.style.setProperty(
            "--xan-minimap-opacity", String(state.minimapOpacity)
        );
        state.menuActive = true;
        state.menuScreen = "MAIN";
        state.root.classList.add("xan-menu-active");
        loadMenuBackground();

        const canvas =
            context.mounts?.world ||
            context.worldCanvas ||
            document.getElementById("world-canvas");

        if (canvas) mountWorldCanvas(canvas);

        const clickHandler = event => handleClick(event);
        const inputHandler = event => handleInput(event);
        const changeHandler = event => handleChange(event);
        const productContextLayoutHandler = () => positionProductContext();
        const productContextDocumentClickHandler = event => handleProductContextDocumentClick(event);
        const turnMenuLayoutHandler = () => renderTurnMenu();

        state.root.addEventListener("click", clickHandler);
        state.root.addEventListener("input", inputHandler);
        state.root.addEventListener("change", changeHandler);
        document.addEventListener("click", productContextDocumentClickHandler);
        document.addEventListener("scroll", productContextLayoutHandler, true);
        window.addEventListener("resize", productContextLayoutHandler);
        const minimapDragStart = event => beginMinimapDrag(event);
        const minimapDragMove = event => moveMinimapDrag(event);
        const minimapDragEnd = () => endMinimapDrag();
        state.root.querySelector("[data-minimap-drag]")?.addEventListener("pointerdown", minimapDragStart);
        document.addEventListener("pointermove", minimapDragMove);
        document.addEventListener("pointerup", minimapDragEnd);
        window.addEventListener("resize", drawMinimap);

        state.listeners.push(
            {
                target: state.root,
                type: "click",
                handler: clickHandler
            },
            {
                target: state.root,
                type: "input",
                handler: inputHandler
            },
            {
                target: state.root,
                type: "change",
                handler: changeHandler
            },
            {
                target: document,
                type: "click",
                handler: productContextDocumentClickHandler
            },
            {
                target: document,
                type: "scroll",
                handler: productContextLayoutHandler,
                options: true
            },
            {
                target: window,
                type: "resize",
                handler: productContextLayoutHandler
            },
            {
                target: state.root.querySelector("[data-minimap-drag]"),
                type: "pointerdown",
                handler: minimapDragStart
            },
            { target: document, type: "pointermove", handler: minimapDragMove },
            { target: document, type: "pointerup", handler: minimapDragEnd },
            { target: window, type: "resize", handler: drawMinimap },
            { target: window, type: "resize", handler: turnMenuLayoutHandler }
        );

        state.status = "initialized";
        state.error = null;
        state.minimapLastPosition = null;
        state.minimapFrame = requestAnimationFrame(runMinimapFrame);

        render();

        console.info(
            "[XANADU] Interface Authority initialized."
        );

        return state.root;

    } catch (error) {
        if (typeof state.unsubscribeGameplay === "function") {
            state.unsubscribeGameplay();
        }

        state.unsubscribeGameplay = null;
        state.gameplay = null;

        state.status = "failed";
        state.error = error;

        if (state.root?.parentNode) {
            state.root.parentNode.removeChild(state.root);
        }

        if (state.style?.parentNode) {
            state.style.parentNode.removeChild(state.style);
        }

        state.mount = null;
        state.root = null;
        state.style = null;
        state.data = null;

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") return state.root;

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
        activeService: state.activeService,
        worldCanvasAvailable: Boolean(state.worldCanvas),
        gameplayConnected: Boolean(state.gameplay),
        battleConnected: Boolean(state.battle),
        activeCombatActorId: state.activeCombatTurn?.actorId || null,
        error: state.error ? state.error.message : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    if (state.minimapFrame) cancelAnimationFrame(state.minimapFrame);
    state.minimapFrame = 0;
    state.minimapDrag = null;
    state.minimapLastPosition = null;

    for (const listener of state.listeners) {
        listener.target.removeEventListener(
            listener.type,
            listener.handler,
            listener.options || false
        );
    }

    state.listeners.length = 0;
    state.commandListeners.length = 0;

    if (typeof state.unsubscribeGameplay === "function") {
        state.unsubscribeGameplay();
    }
    if (typeof state.unsubscribeBattle === "function") {
        state.unsubscribeBattle();
    }

    state.unsubscribeGameplay = null;
    state.gameplay = null;
    state.unsubscribeBattle = null;
    state.battle = null;
    state.combatParticipants = [];
    state.activeCombatTurn = null;

    restoreWorldCanvas();

    if (state.root?.parentNode) {
        state.root.parentNode.removeChild(state.root);
    }

    if (state.style?.parentNode) {
        state.style.parentNode.removeChild(state.style);
    }

    state.mount = null;
    state.root = null;
    state.style = null;
    state.data = null;

    state.activePanel = "ABILITIES";
    state.activeService = null;
    state.statusSessionExpanded = false;
    state.menuActive = true;
    state.menuScreen = "MAIN";
    state.menuMapId = null;
    state.minimapOpacity = 0.88;
    state.talkEncounter = null;
    state.merchantCategory = "ALL";
    state.merchantSearch = "";
    state.inventoryCategory = "ALL";
    state.inventorySearch = "";
    state.inventorySort = "NAME";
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
    setTalkEncounter,
    setCombatTurn,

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
    setTalkEncounter,
    setCombatTurn,

    mountWorldCanvas,
    onCommand
};

export default INTERFACE_AUTHORITY;
