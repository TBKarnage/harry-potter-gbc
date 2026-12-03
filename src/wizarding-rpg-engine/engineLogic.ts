import type {
  CardComboSpec,
  CartridgeData,
  EnemySpec,
  EquipSlot,
  PartyMemberState,
  SaveSlotData,
  SpellSpec,
} from './types';

export interface ComputedStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  spd: number;
}

export function xpForNextLevel(level: number): number {
  return 35 + (level - 1) * 30;
}

export function computeCardPassiveBonuses(
  cart: CartridgeData,
  folioMagiCounts: Record<string, number>
): ComputedStats {
  let maxHp = 0;
  let maxMp = 0;
  let atk = 0;
  let def = 0;
  let spd = 0;

  const ownedUnique = new Set(
    Object.entries(folioMagiCounts)
      .filter(([, count]) => count > 0)
      .map(([id]) => id)
  );

  // Small per-card passive + bonus for completed sets
  for (const card of cart.wizardCards) {
    if (!ownedUnique.has(card.id)) continue;
    if (card.rarity === 'rare') {
      maxHp += 3;
      maxMp += 2;
      atk += 1;
    } else if (card.rarity === 'uncommon') {
      maxHp += 2;
      maxMp += 1;
    } else {
      maxHp += 1;
    }
  }

  const groups = ['Founders', 'Alchemists', 'Quidditch', 'Beasts', 'Headmasters', 'Duelists'] as const;
  for (const grp of groups) {
    const groupCards = cart.wizardCards.filter((c) => c.setGroup === grp);
    if (groupCards.length > 0 && groupCards.every((c) => ownedUnique.has(c.id))) {
      maxHp += 10;
      maxMp += 4;
      atk += 3;
      def += 2;
      spd += 2;
    }
  }

  return { maxHp, maxMp, atk, def, spd };
}

export function computeMemberStats(
  cart: CartridgeData,
  member: PartyMemberState,
  folioMagiCounts: Record<string, number>
): ComputedStats {
  const spec = cart.partyMembers[member.id];
  if (!spec) {
    return { maxHp: member.maxHp, maxMp: member.maxMp, atk: 12, def: 10, spd: 10 };
  }
  const lvlOffset = Math.max(0, member.level - 1);
  let maxHp = spec.baseHp + lvlOffset * spec.hpPerLevel;
  let maxMp = spec.baseMp + lvlOffset * spec.mpPerLevel;
  let atk = spec.baseAtk + lvlOffset * spec.atkPerLevel;
  let def = spec.baseDef + lvlOffset * spec.defPerLevel;
  let spd = spec.baseSpd + Math.floor(lvlOffset * 1.5);

  const slots: EquipSlot[] = ['wand', 'robe', 'boots', 'accessory'];
  for (const slot of slots) {
    const itemId = member.equipment[slot];
    if (!itemId) continue;
    const item = cart.items[itemId];
    if (!item) continue;
    atk += item.atkBonus ?? 0;
    def += item.defBonus ?? 0;
    spd += item.spdBonus ?? 0;
  }

  const cardBonuses = computeCardPassiveBonuses(cart, folioMagiCounts);
  maxHp += cardBonuses.maxHp;
  maxMp += cardBonuses.maxMp;
  atk += cardBonuses.atk;
  def += cardBonuses.def;
  spd += cardBonuses.spd;

  return { maxHp, maxMp, atk, def, spd };
}

export function createNewSaveSlot(
  cart: CartridgeData,
  slotIndex: 0 | 1 | 2,
  playerName = 'HARRY',
  carryoverCards?: Record<string, number>
): SaveSlotData {
  const folioMagiCounts: Record<string, number> = {};
  for (const cid of cart.startingCards) {
    folioMagiCounts[cid] = (folioMagiCounts[cid] ?? 0) + 1;
  }

  let carriedOver = false;
  if (cart.enableFolioCarryover && carryoverCards) {
    for (const [cid, count] of Object.entries(carryoverCards)) {
      if (count > 0 && cart.wizardCards.some((c) => c.id === cid)) {
        folioMagiCounts[cid] = Math.max(folioMagiCounts[cid] ?? 0, count);
        carriedOver = true;
      }
    }
  }

  const partyState: Record<string, PartyMemberState> = {};
  for (const [id, spec] of Object.entries(cart.partyMembers)) {
    if (spec.role === 'guest') continue;
    const baseEquipment: Partial<Record<EquipSlot, string>> =
      id === 'harry' ? { ...cart.startingEquipment } : { robe: 'winter_cloak' };
    const tempMember: PartyMemberState = {
      id,
      level: 1,
      xp: 0,
      hp: spec.baseHp,
      maxHp: spec.baseHp,
      mp: spec.baseMp,
      maxMp: spec.baseMp,
      equipment: baseEquipment,
    };
    const stats = computeMemberStats(cart, tempMember, folioMagiCounts);
    tempMember.maxHp = stats.maxHp;
    tempMember.hp = stats.maxHp;
    tempMember.maxMp = stats.maxMp;
    tempMember.mp = stats.maxMp;
    partyState[id] = tempMember;
  }

  const ch1 = cart.chapters[0];
  const startMap = cart.maps[cart.startingMap];

  return {
    slotIndex,
    playerName: playerName.trim().slice(0, 8).toUpperCase() || 'HARRY',
    bookId: cart.bookId,
    chapterNumber: 1,
    mapId: cart.startingMap,
    mapName: startMap?.name ?? 'Privet Drive',
    x: cart.startingX,
    y: cart.startingY,
    facing: 'down',
    playtimeSeconds: 0,
    sickles: 20,
    activePartyIds: ['harry'],
    activeGuestId: ch1?.defaultGuestId === 'hagrid' ? null : (ch1?.defaultGuestId ?? null),
    partyState,
    inventory: { ...cart.startingInventory },
    learnedSpells: { ...cart.startingSpells },
    folioMagiCounts,
    folioBrutiScanned: [],
    discoveredCombos: [cart.cardCombos[0]?.id].filter(Boolean) as string[],
    openedContainers: [],
    flags: {},
    unlockedMinigames: [],
    carriedOverFromBook1: carriedOver,
    savedAtIso: new Date().toISOString(),
  };
}

export interface FolioSummary {
  magiOwned: number;
  magiTotal: number;
  triplicusReady: number;
  triplicusTotal: number;
  brutiScanned: number;
  brutiTotal: number;
  overallPct: number;
}

export function getFolioCompletionSummary(cart: CartridgeData, save: SaveSlotData): FolioSummary {
  const magiTotal = cart.wizardCards.length;
  const magiOwned = cart.wizardCards.filter((c) => (save.folioMagiCounts[c.id] ?? 0) > 0).length;

  const triplicusTotal = cart.cardCombos.length;
  const triplicusReady = Math.max(
    save.discoveredCombos.length,
    cart.cardCombos.filter((cb) => canCastCardCombo(cb, save.folioMagiCounts)).length
  );

  const brutiTotal = Object.keys(cart.enemies).length;
  const brutiScanned = save.folioBrutiScanned.length;

  const totalPossible = magiTotal + triplicusTotal + brutiTotal;
  const totalDone = magiOwned + Math.min(triplicusTotal, triplicusReady) + Math.min(brutiTotal, brutiScanned);
  const overallPct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;

  return {
    magiOwned,
    magiTotal,
    triplicusReady: Math.min(triplicusTotal, triplicusReady),
    triplicusTotal,
    brutiScanned,
    brutiTotal,
    overallPct,
  };
}

export function canCastCardCombo(
  combo: CardComboSpec,
  folioMagiCounts: Record<string, number>
): boolean {
  // All 3 distinct card IDs in combo must have count >= 1 (or if repeated card IDs existed, tally required)
  const needed: Record<string, number> = {};
  for (const cid of combo.cardIds) {
    needed[cid] = (needed[cid] ?? 0) + 1;
  }
  return Object.entries(needed).every(([cid, req]) => (folioMagiCounts[cid] ?? 0) >= req);
}

/**
 * Canonical Folio Triplicus consumption rule:
 * - Common and Uncommon cards are consumed (-1 copy each).
 * - Rare gold-border cards (`rarity === 'rare'`) are NEVER consumed (preserved)!
 */
export function consumeComboCards(
  cart: CartridgeData,
  combo: CardComboSpec,
  folioMagiCounts: Record<string, number>
): { nextCounts: Record<string, number>; consumedNames: string[]; preservedRareNames: string[] } {
  const nextCounts = { ...folioMagiCounts };
  const consumedNames: string[] = [];
  const preservedRareNames: string[] = [];

  for (const cid of combo.cardIds) {
    const spec = cart.wizardCards.find((c) => c.id === cid);
    if (!spec) continue;
    if (spec.rarity === 'rare') {
      preservedRareNames.push(spec.name);
    } else {
      const cur = nextCounts[cid] ?? 0;
      nextCounts[cid] = Math.max(0, cur - 1);
      consumedNames.push(spec.name);
    }
  }

  return { nextCounts, consumedNames, preservedRareNames };
}

export function calculateSpellDamage(
  casterStats: ComputedStats,
  spell: SpellSpec,
  tier: 1 | 2 | 3,
  enemy: EnemySpec,
  magicBoostActive = false,
  enemyDefReduced = false
): { damage: number; isWeakness: boolean; isResisted: boolean; blockedByScales: boolean } {
  if (enemy.specialRule === 'basilisk_no_spells' && spell.element !== 'scan') {
    return { damage: 0, isWeakness: false, isResisted: true, blockedByScales: true };
  }

  const basePower = spell.powers[tier - 1] ?? spell.powers[0];
  // Balanced GBC RPG scaling: starter Flipendo Uno deals ~11-17 DMG (2-3 hits on early mobs),
  // while Duo/Tria and higher ATK scale smoothly for mid/late-game bosses.
  const raw = Math.round(basePower * 0.4 + casterStats.atk * 0.32);
  const effDef = enemyDefReduced ? Math.floor(enemy.def * 0.55) : enemy.def;
  let dmg = Math.max(3, raw - Math.floor(effDef * 0.65));

  const isWeakness = enemy.weaknesses.includes(spell.element);
  const isResisted = Boolean(enemy.resistances?.includes(spell.element));

  if (isWeakness) {
    dmg = Math.round(dmg * 1.3);
  } else if (isResisted) {
    dmg = Math.max(2, Math.round(dmg * 0.6));
  }

  if (magicBoostActive) {
    dmg = Math.round(dmg * 1.3);
  }

  return { damage: dmg, isWeakness, isResisted, blockedByScales: false };
}

export function calculateSwordStrikeDamage(
  harryStats: ComputedStats,
  enemy: EnemySpec,
  enemyDefReduced = false
): { damage: number; isWeakness: boolean } {
  const effDef = enemyDefReduced ? Math.floor(enemy.def * 0.5) : enemy.def;
  let dmg = Math.max(18, Math.round(harryStats.atk * 2.35) - Math.floor(effDef * 0.5));
  const isWeakness = enemy.weaknesses.includes('sword');
  if (isWeakness) {
    dmg = Math.round(dmg * 1.75);
  }
  return { damage: dmg, isWeakness };
}

/**
 * Defeat & Safe Hub Respawn Rule:
 * Returns party to chapter's safe hub (Hospital Wing / Leaky Cauldron / The Burrow)
 * with FULL HP & MP restored, while keeping used items and spent Common/Uncommon cards consumed!
 */
export function applyBattleDefeatRespawn(cart: CartridgeData, save: SaveSlotData): SaveSlotData {
  const chapter =
    cart.chapters.find((c) => c.number === save.chapterNumber) ?? cart.chapters[0];
  const hubMap = cart.maps[chapter.safeHubMapId] ?? cart.maps[cart.startingMap];

  const nextPartyState: Record<string, PartyMemberState> = {};
  for (const [id, m] of Object.entries(save.partyState)) {
    const stats = computeMemberStats(cart, m, save.folioMagiCounts);
    nextPartyState[id] = {
      ...m,
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      maxMp: stats.maxMp,
      mp: stats.maxMp,
    };
  }

  return {
    ...save,
    mapId: hubMap.id,
    mapName: hubMap.name,
    x: chapter.safeHubX,
    y: chapter.safeHubY,
    facing: 'down',
    partyState: nextPartyState,
  };
}

export function healPartyFull(cart: CartridgeData, save: SaveSlotData): SaveSlotData {
  const nextPartyState: Record<string, PartyMemberState> = {};
  for (const [id, m] of Object.entries(save.partyState)) {
    const stats = computeMemberStats(cart, m, save.folioMagiCounts);
    nextPartyState[id] = {
      ...m,
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      maxMp: stats.maxMp,
      mp: stats.maxMp,
    };
  }
  return {
    ...save,
    partyState: nextPartyState,
  };
}

export function grantBattleRewards(
  cart: CartridgeData,
  save: SaveSlotData,
  defeatedEnemies: EnemySpec[],
  rng: () => number = Math.random
): {
  nextSave: SaveSlotData;
  totalXp: number;
  totalSickles: number;
  leveledUpNames: string[];
  unlockedSpellNotes: string[];
  droppedCardName: string | null;
} {
  const totalXp = defeatedEnemies.reduce((acc, e) => acc + e.xpReward, 0);
  const totalSickles = defeatedEnemies.reduce((acc, e) => acc + e.sicklesReward, 0);
  const leveledUpNames: string[] = [];
  const unlockedSpellNotes: string[] = [];

  const nextPartyState: Record<string, PartyMemberState> = { ...save.partyState };
  const nextSpells: Record<string, 1 | 2 | 3> = { ...save.learnedSpells };
  const nextFolio = { ...save.folioMagiCounts };

  for (const id of save.activePartyIds) {
    const cur = nextPartyState[id];
    if (!cur) continue;
    let level = cur.level;
    let xp = cur.xp + totalXp;
    let didLevel = false;
    while (xp >= xpForNextLevel(level) && level < 20) {
      xp -= xpForNextLevel(level);
      level += 1;
      didLevel = true;
    }
    const updatedBase: PartyMemberState = {
      ...cur,
      level,
      xp,
      hp: Math.max(1, cur.hp),
    };
    const stats = computeMemberStats(cart, updatedBase, nextFolio);
    nextPartyState[id] = {
      ...updatedBase,
      maxHp: stats.maxHp,
      maxMp: stats.maxMp,
      hp: didLevel ? stats.maxHp : Math.min(stats.maxHp, Math.max(1, cur.hp)),
      mp: didLevel ? stats.maxMp : Math.min(stats.maxMp, cur.mp),
    };
    if (didLevel) {
      leveledUpNames.push(`${cart.partyMembers[id]?.name ?? id} Lv.${level}`);
      // Automatic Duo/Tria spell tier unlocks on milestone levels!
      if (id === 'harry') {
        if (level >= 3 && (nextSpells.flipendo ?? 1) < 2) {
          nextSpells.flipendo = 2;
          unlockedSpellNotes.push('Flipendo Duo');
        }
        if (level >= 4 && nextSpells.verdimillious && nextSpells.verdimillious < 2) {
          nextSpells.verdimillious = 2;
          unlockedSpellNotes.push('Verdimillious Duo');
        }
        if (level >= 5 && nextSpells.incendio && nextSpells.incendio < 2) {
          nextSpells.incendio = 2;
          unlockedSpellNotes.push('Incendio Duo');
        }
        if (level >= 6 && (nextSpells.flipendo ?? 1) < 3) {
          nextSpells.flipendo = 3;
          unlockedSpellNotes.push('Flipendo Tria');
        }
      }
    }
  }

  let droppedCardName: string | null = null;
  for (const enemy of defeatedEnemies) {
    if (enemy.dropCardIds && enemy.dropCardIds.length > 0) {
      const chance = enemy.isBoss ? 1.0 : 0.45;
      if (rng() <= chance) {
        const pickedId = enemy.dropCardIds[Math.floor(rng() * enemy.dropCardIds.length)];
        const cardSpec = cart.wizardCards.find((c) => c.id === pickedId);
        if (cardSpec) {
          nextFolio[pickedId] = (nextFolio[pickedId] ?? 0) + 1;
          droppedCardName = cardSpec.name;
          break;
        }
      }
    }
  }

  return {
    nextSave: {
      ...save,
      sickles: save.sickles + totalSickles,
      partyState: nextPartyState,
      learnedSpells: nextSpells,
      folioMagiCounts: nextFolio,
    },
    totalXp,
    totalSickles,
    leveledUpNames,
    unlockedSpellNotes,
    droppedCardName,
  };
}
