import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteSaveSlot,
  exportFullBackupCode,
  getCarryoverCardsFromBook1,
  importFullBackupCode,
  loadBookSram,
  recordMinigameHighScore,
  resetAllGameProgress,
  writeSaveSlot,
} from '../utils/storage';
import { CARTRIDGES } from '../wizarding-rpg-engine/cartridgeRegistry';
import {
  applyBattleDefeatRespawn,
  calculateSpellDamage,
  calculateSwordStrikeDamage,
  canCastCardCombo,
  computeMemberStats,
  consumeComboCards,
  createNewSaveSlot,
  getFolioCompletionSummary,
  grantBattleRewards,
} from '../wizarding-rpg-engine/engineLogic';
import {
  createMinigameRuntime,
  handleMinigameButtonPress,
  stepMinigameRuntime,
} from '../wizarding-rpg-engine/minigameRunner';

describe('wizarding-rpg-engine & Book 1 / Book 2 Cartridges', () => {
  beforeEach(() => {
    resetAllGameProgress();
  });

  it('loads valid 6-chapter Book 1 and Book 2 cartridges with 8 minigames each', () => {
    const b1 = CARTRIDGES.book_01;
    const b2 = CARTRIDGES.book_02;

    expect(b1.bookId).toBe('book_01');
    expect(b1.chapters).toHaveLength(6);
    expect(b1.minigames).toHaveLength(8);
    expect(b1.enableFolioCarryover).toBe(false);
    expect(b1.wizardCards).toHaveLength(24);

    expect(b2.bookId).toBe('book_02');
    expect(b2.chapters).toHaveLength(6);
    expect(b2.minigames).toHaveLength(8);
    expect(b2.enableFolioCarryover).toBe(true);
    expect(b2.enemies.the_basilisk.maxHp).toBe(720);
    expect(b1.enemies.quirrell_voldemort.maxHp).toBe(520);
  });

  it('consumes Common/Uncommon cards in Folio Triplicus combos while preserving Rare gold cards', () => {
    const b1 = CARTRIDGES.book_01;
    // combo_avalon_tempest uses: card_merlin (rare), card_morgana (uncommon), card_circe (common)
    const avalonCombo = b1.cardCombos.find((c) => c.id === 'combo_avalon_tempest')!;
    const initialCounts = {
      card_merlin: 1,
      card_morgana: 2,
      card_circe: 1,
    };

    expect(canCastCardCombo(avalonCombo, initialCounts)).toBe(true);
    const { nextCounts, consumedNames, preservedRareNames } = consumeComboCards(
      b1,
      avalonCombo,
      initialCounts
    );

    // Rare Merlin MUST remain at 1!
    expect(nextCounts.card_merlin).toBe(1);
    expect(preservedRareNames).toContain('Merlin');
    // Uncommon Morgana (2 -> 1) and Common Circe (1 -> 0) consumed
    expect(nextCounts.card_morgana).toBe(1);
    expect(nextCounts.card_circe).toBe(0);
    expect(consumedNames).toHaveLength(2);
  });

  it('carries over collected Wizard Cards from Book 1 SRAM into a new Book 2 save slot', () => {
    const b1 = CARTRIDGES.book_01;
    const b2 = CARTRIDGES.book_02;

    const b1Save = createNewSaveSlot(b1, 0, 'HARRY');
    b1Save.folioMagiCounts.card_dumbledore = 1;
    b1Save.folioMagiCounts.card_gryffindor = 1;
    b1Save.folioMagiCounts.card_flamel = 2;
    writeSaveSlot('book_01', 0, b1Save);

    const carryover = getCarryoverCardsFromBook1();
    expect(carryover.card_dumbledore).toBe(1);
    expect(carryover.card_flamel).toBe(2);

    const b2Save = createNewSaveSlot(b2, 1, 'HARRY', carryover);
    expect(b2Save.carriedOverFromBook1).toBe(true);
    expect(b2Save.folioMagiCounts.card_dumbledore).toBe(1);
    expect(b2Save.folioMagiCounts.card_gryffindor).toBe(1);
    expect(b2Save.folioMagiCounts.card_flamel).toBe(2);

    const folio = getFolioCompletionSummary(b2, b2Save);
    expect(folio.magiOwned).toBeGreaterThanOrEqual(6);
  });

  it('enforces canonical Basilisk spell immunity while allowing Sword of Gryffindor strikes', () => {
    const b2 = CARTRIDGES.book_02;
    const save = createNewSaveSlot(b2, 0, 'HARRY');
    save.partyState.harry.equipment.wand = 'gryffindor_sword';
    const harryStats = computeMemberStats(b2, save.partyState.harry, save.folioMagiCounts);
    const basilisk = b2.enemies.the_basilisk;

    const spellAttempt = calculateSpellDamage(harryStats, b2.spells.incendio, 3, basilisk);
    expect(spellAttempt.blockedByScales).toBe(true);
    expect(spellAttempt.damage).toBe(0);

    const swordStrike = calculateSwordStrikeDamage(harryStats, basilisk);
    expect(swordStrike.isWeakness).toBe(true);
    expect(swordStrike.damage).toBeGreaterThan(120);

    // Starter Flipendo Uno should NOT one-shot early enemies (Giant Dungeon Rat has 24 HP)
    const b1 = CARTRIDGES.book_01;
    const b1Save = createNewSaveSlot(b1, 0, 'HARRY');
    const lv1Harry = computeMemberStats(b1, b1Save.partyState.harry, b1Save.folioMagiCounts);
    const rat = b1.enemies.giant_rat;
    const starterHit = calculateSpellDamage(lv1Harry, b1.spells.flipendo, 1, rat);
    expect(starterHit.damage).toBeGreaterThanOrEqual(10);
    expect(starterHit.damage).toBeLessThan(rat.maxHp);
  });

  it('respawns defeated party at chapter safe hub with full HP/MP while keeping used items spent', () => {
    const b1 = CARTRIDGES.book_01;
    const save = createNewSaveSlot(b1, 0, 'HARRY');
    save.chapterNumber = 3;
    save.mapId = 'third_floor_corridor';
    save.partyState.harry.hp = 0;
    save.partyState.harry.mp = 2;
    save.inventory.wiggenweld_potion = 1; // spent 2 during battle

    const respawned = applyBattleDefeatRespawn(b1, save);
    expect(respawned.mapId).toBe('hogwarts_entrance_hall');
    expect(respawned.partyState.harry.hp).toBe(respawned.partyState.harry.maxHp);
    expect(respawned.partyState.harry.mp).toBe(respawned.partyState.harry.maxMp);
    // Spent potions remain spent!
    expect(respawned.inventory.wiggenweld_potion).toBe(1);
  });

  it('awards XP, levels up party members, unlocks higher spell tiers, and supports SRAM backups', () => {
    const b1 = CARTRIDGES.book_01;
    let save = createNewSaveSlot(b1, 2, 'HARRY');
    const res = grantBattleRewards(
      b1,
      save,
      [b1.enemies.mountain_troll],
      () => 0.2 // deterministic RNG for guaranteed card drop
    );
    save = res.nextSave;
    expect(save.partyState.harry.level).toBeGreaterThanOrEqual(3);
    expect(save.learnedSpells.flipendo).toBeGreaterThanOrEqual(2);
    expect(res.droppedCardName).toBe('Godric Gryffindor');

    writeSaveSlot('book_01', 2, save);
    const backup = exportFullBackupCode();
    deleteSaveSlot('book_01', 2);
    expect(loadBookSram('book_01').slots[2]).toBeNull();

    expect(importFullBackupCode(backup)).toBe(true);
    expect(loadBookSram('book_01').slots[2]?.playerName).toBe('HARRY');
  });

  it('runs minigame state machine and persists Easy/Medium/Hard high scores', () => {
    const mgSpec = CARTRIDGES.book_01.minigames[0]; // Gringotts Vault Cart
    const rt = createMinigameRuntime(mgSpec, 'medium', false);
    expect(rt.phase).toBe('briefing');
    handleMinigameButtonPress(rt, 'A');
    expect(rt.phase).toBe('playing');

    stepMinigameRuntime(rt, 0.6, new Set());
    expect(rt.timeLeft).toBeLessThan(mgSpec.durationSec);

    const rec = recordMinigameHighScore('book_01', mgSpec.id, 'medium', 165);
    expect(rec.isNewBest).toBe(true);
    expect(loadBookSram('book_01').highScores[mgSpec.id]?.medium).toBe(165);
  });
});
