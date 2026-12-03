import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { gbcAudio } from '../audio/gbcAudio';
import type { LcdMode } from '../config/appDefaults';
import { triggerHaptic, type HapticPattern } from '../utils/haptics';
import {
  deleteSaveSlot,
  getCarryoverCardsFromBook1,
  loadBookSram,
  recordMinigameHighScore,
  writeSaveSlot,
} from '../utils/storage';
import { CARTRIDGES } from './cartridgeRegistry';
import {
  applyBattleDefeatRespawn,
  calculateSpellDamage,
  calculateSwordStrikeDamage,
  canCastCardCombo,
   computeMemberStats,
  consumeComboCards,
  createNewSaveSlot,
  grantBattleRewards,
  healPartyFull,
} from './engineLogic';
import {
  createMinigameRuntime,
  handleMinigameButtonPress,
  stepMinigameRuntime,
} from './minigameRunner';
import {
  ITEM_CATEGORIES_ORDER,
  renderEngineCanvas,
  type CombatEnemyInstance,
  type EngineViewState,
  type PauseTab,
  type RoamingCloud,
} from './pixelRenderer';
import type {
  BookId,
  CartridgeData,
  Direction,
  GbcButton,
  MapNpcSpec,
  MinigameDifficulty,
  SaveSlotData,
  TileMapSpec,
} from './types';

export interface WizardingRpgHandle {
  pressButton: (btn: GbcButton) => void;
  releaseButton: (btn: GbcButton) => void;
}

interface WizardingRpgScreenProps {
  bookId: BookId;
  lcdMode: LcdMode;
  turboEnabled: boolean;
  hapticsEnabled: boolean;
  unlockAllMinigames: boolean;
  onSramChanged?: () => void;
}

const PAUSE_TABS: PauseTab[] = ['status', 'items', 'folios', 'save', 'quit'];
const DIFFICULTIES: MinigameDifficulty[] = ['easy', 'medium', 'hard'];

function spawnCloudsForMap(map: TileMapSpec): RoamingCloud[] {
  if (map.cloudCount <= 0 || map.encounterPool.length === 0) return [];
  const walkableSpots: Array<[number, number]> = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      const ch = map.grid[y]?.[x];
      if (ch !== '.' && ch !== ',') continue;
      if (map.portals.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) <= 1)) continue;
      if (map.npcs.some((n) => Math.abs(n.x - x) + Math.abs(n.y - y) <= 1)) continue;
      walkableSpots.push([x, y]);
    }
  }
  const clouds: RoamingCloud[] = [];
  const dirs: Direction[] = ['left', 'right', 'up', 'down'];
  for (let i = 0; i < map.cloudCount && walkableSpots.length > 0; i++) {
    const pickIdx = Math.floor(((i + 0.5) / map.cloudCount) * walkableSpots.length);
    const [cx, cy] = walkableSpots[pickIdx] ?? walkableSpots[0];
    clouds.push({
      id: i + 1,
      x: cx,
      y: cy,
      dir: dirs[i % dirs.length],
      stepTimer: 0.7 + i * 0.25,
      defeated: false,
    });
  }
  return clouds;
}

export const WizardingRpgScreen = React.forwardRef<WizardingRpgHandle, WizardingRpgScreenProps>(
  ({ bookId, lcdMode, turboEnabled, hapticsEnabled, unlockAllMinigames, onSramChanged }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const heldButtonsRef = useRef<Set<GbcButton>>(new Set());
    const moveCooldownRef = useRef<number>(0);
    const storyMinigameTriggerNpcRef = useRef<MapNpcSpec | null>(null);

    const propsRef = useRef({ turboEnabled, hapticsEnabled, unlockAllMinigames, onSramChanged });
    propsRef.current = { turboEnabled, hapticsEnabled, unlockAllMinigames, onSramChanged };

    const stateRef = useRef<EngineViewState | null>(null);

    const initForBook = (id: BookId): EngineViewState => {
      const cart = CARTRIDGES[id];
      const sram = loadBookSram(id);
      const b1Cards = id === 'book_02' ? Object.keys(getCarryoverCardsFromBook1()).length : 0;
      return {
        screen: 'boot',
        cart,
        sram,
        tick: 0,
        bootTimer: 0,
        introIdx: 0,
        titleCursor: 0,
        confirmDeleteSlot: null,
        book1CarryoverCount: b1Cards,
        arcadeCursor: 0,
        arcadeDifficulty: 'easy',
        unlockAllMinigames,
        save: null,
        clouds: [],
        showLocationBanner: false,
        bannerTimer: 0,
        dialogue: null,
        pauseTab: 'status',
        pauseMemberIdx: 0,
        pauseItemCatIdx: 0,
        pauseCursor: 0,
        pauseFolioSubIdx: 0,
        pauseStatusMsg: '',
        combat: null,
        minigame: null,
      };
    };

    if (!stateRef.current || stateRef.current.cart.bookId !== bookId) {
      stateRef.current = initForBook(bookId);
    }
    stateRef.current.unlockAllMinigames = unlockAllMinigames;

    useEffect(() => {
      stateRef.current = initForBook(bookId);
      heldButtonsRef.current.clear();
      gbcAudio.setTrack('none');
      gbcAudio.playSfx('gbBootDing');
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bookId]);

    const buzz = (pattern: HapticPattern) => {
      triggerHaptic(propsRef.current.hapticsEnabled, pattern);
    };

    const syncMusicForScreen = (st: EngineViewState) => {
      if (st.screen === 'boot') gbcAudio.setTrack('none');
      else if (st.screen === 'intro' || st.screen === 'title' || st.screen === 'arcade')
        gbcAudio.setTrack('title');
      else if (st.screen === 'overworld' || st.screen === 'pause') gbcAudio.setTrack('overworld');
      else if (st.screen === 'minigame') gbcAudio.setTrack('minigame');
      else if (st.screen === 'combat') {
        if (st.combat?.phase === 'victory') gbcAudio.setTrack('victory');
        else if (st.combat?.isBossBattle) gbcAudio.setTrack('boss');
        else gbcAudio.setTrack('battle');
      }
    };

    const autoSaveActiveSlot = (st: EngineViewState) => {
      if (!st.save) return;
      const idx = (st.save.slotIndex ?? 0) as 0 | 1 | 2;
      st.save.savedAtIso = new Date().toISOString();
      st.sram = writeSaveSlot(st.cart.bookId, idx, st.save);
      propsRef.current.onSramChanged?.();
    };

    const startCombat = (
      st: EngineViewState,
      enemyIds: string[],
      opts?: {
        isBoss?: boolean;
        bossDefeatFlag?: string;
        advancesToChapter?: number;
        partyOverride?: string[];
        guestOverride?: string | null;
        grantsSpell?: { id: string; tier: 1 | 2 | 3 };
        grantsItem?: string;
        grantsCard?: string;
      }
    ) => {
      if (!st.save) return;
      const instances: CombatEnemyInstance[] = enemyIds
        .map((id, idx) => {
          const spec = st.cart.enemies[id];
          if (!spec) return null;
          return {
            uid: `${id}_${idx}`,
            spec,
            hp: spec.maxHp,
            maxHp: spec.maxHp,
            stunnedTurns: 0,
            defReduced: false,
          };
        })
        .filter(Boolean) as CombatEnemyInstance[];

      if (instances.length === 0) return;
      const isBoss = Boolean(opts?.isBoss || instances.some((e) => e.spec.isBoss));

      st.combat = {
        enemies: instances,
        isBossBattle: isBoss,
        bossDefeatFlag: opts?.bossDefeatFlag,
        advancesToChapter: opts?.advancesToChapter,
        postWinPartyOverride: opts?.partyOverride,
        postWinGuestOverride: opts?.guestOverride,
        postWinGrantsSpell: opts?.grantsSpell,
        postWinGrantsItem: opts?.grantsItem,
        postWinGrantsCard: opts?.grantsCard,
        phase: 'command',
        activeActorIdx: 0,
        cmdCursor: 0,
        subMode: 'spells',
        subCursor: 0,
        selectedSpellTier: 3,
        targetCursor: 0,
        magicBoostActive: false,
        partyShieldTurns: 0,
        logQueue: [],
        effectFlash: null,
      };
      st.screen = 'combat';
      gbcAudio.playSfx('spellCast');
      buzz('spell');
      syncMusicForScreen(st);
    };

    const advanceCombatTurnOrEnemyPhase = (st: EngineViewState) => {
      const { save, combat, cart } = st;
      if (!save || !combat) return;

      // Check if all enemies defeated!
      if (combat.enemies.every((e) => e.hp <= 0)) {
        const defeatedSpecs = combat.enemies.map((e) => e.spec);
        const rewardRes = grantBattleRewards(cart, save, defeatedEnemiesFromList(defeatedSpecs));
        st.save = rewardRes.nextSave;

        const winMsgs: string[] = [
          `VICTORY! Gained +${rewardRes.totalXp} XP and +${rewardRes.totalSickles} Sickles!`,
        ];
        if (rewardRes.leveledUpNames.length > 0) {
          winMsgs.push(`LEVEL UP! ${rewardRes.leveledUpNames.join(', ')}!`);
        }
        if (rewardRes.unlockedSpellNotes.length > 0) {
          winMsgs.push(`Learned ${rewardRes.unlockedSpellNotes.join(', ')}!`);
        }
        if (rewardRes.droppedCardName) {
          winMsgs.push(`Found Wizard Card: ${rewardRes.droppedCardName}!`);
        }

        if (combat.bossDefeatFlag) {
          st.save.flags[combat.bossDefeatFlag] = true;
        }
        if (combat.advancesToChapter && combat.advancesToChapter > st.save.chapterNumber) {
          st.save.chapterNumber = combat.advancesToChapter;
          winMsgs.push(`Entered Chapter ${combat.advancesToChapter}!`);
        }
        if (combat.postWinPartyOverride) {
          st.save.activePartyIds = [...combat.postWinPartyOverride];
        }
        if (combat.postWinGuestOverride !== undefined) {
          st.save.activeGuestId = combat.postWinGuestOverride;
        }
        if (combat.postWinGrantsSpell) {
          const curT = st.save.learnedSpells[combat.postWinGrantsSpell.id] ?? 0;
          if (combat.postWinGrantsSpell.tier > curT) {
            st.save.learnedSpells[combat.postWinGrantsSpell.id] = combat.postWinGrantsSpell.tier;
            const spName = cart.spells[combat.postWinGrantsSpell.id]?.name ?? combat.postWinGrantsSpell.id;
            winMsgs.push(`Spell Unlocked: ${spName}!`);
          }
        }
        if (combat.postWinGrantsItem) {
          const itemId = combat.postWinGrantsItem;
          st.save.inventory[itemId] = (st.save.inventory[itemId] ?? 0) + 1;
          const itemSpec = cart.items[itemId];
          if (itemSpec?.equipSlot) {
            st.save.partyState.harry.equipment[itemSpec.equipSlot] = itemId;
            winMsgs.push(`Equipped ${itemSpec.name}!`);
          }
        }
        if (combat.postWinGrantsCard) {
          const cid = combat.postWinGrantsCard;
          st.save.folioMagiCounts[cid] = (st.save.folioMagiCounts[cid] ?? 0) + 1;
          const cSpec = cart.wizardCards.find((c) => c.id === cid);
          if (cSpec) winMsgs.push(`Received Rare Card: ${cSpec.name}!`);
        }

        combat.phase = 'victory';
        combat.logQueue.push(...winMsgs);
        gbcAudio.playSfx('cardFanfare');
        buzz('fanfare');
        syncMusicForScreen(st);
        autoSaveActiveSlot(st);
        return;
      }

      // Fix target cursor onto living enemy
      if (!combat.enemies[combat.targetCursor] || combat.enemies[combat.targetCursor].hp <= 0) {
        const nextAlive = combat.enemies.findIndex((e) => e.hp > 0);
        combat.targetCursor = Math.max(0, nextAlive);
      }

      // Move to next living party actor
      let nextActor = combat.activeActorIdx + 1;
      while (
        nextActor < save.activePartyIds.length &&
        (save.partyState[save.activePartyIds[nextActor]]?.hp ?? 0) <= 0
      ) {
        nextActor += 1;
      }

      if (nextActor < save.activePartyIds.length) {
        combat.activeActorIdx = nextActor;
        combat.cmdCursor = 0;
        combat.phase = combat.logQueue.length > 0 ? 'log' : 'command';
        return;
      }

      // Guest Assist Phase (Hagrid / Lockhart / Fawkes)!
      if (save.activeGuestId) {
        const gSpec = cart.partyMembers[save.activeGuestId];
        const target = combat.enemies.find((e) => e.hp > 0);
        if (gSpec && target) {
          const dmg = gSpec.guestAssistPower ?? 20;
          target.hp = Math.max(0, target.hp - dmg);
          if (gSpec.guestAssistHeal) {
            for (const pid of save.activePartyIds) {
              const m = save.partyState[pid];
              if (m && m.hp > 0) {
                const stMax = computeMemberStats(cart, m, save.folioMagiCounts).maxHp;
                m.hp = Math.min(stMax, m.hp + gSpec.guestAssistHeal);
              }
            }
          }
          combat.logQueue.push(
            `${gSpec.name} uses ${gSpec.guestAssistName}! ${dmg} DMG${gSpec.guestAssistHeal ? ` & +${gSpec.guestAssistHeal} HP` : ''}!`
          );
          if (combat.enemies.every((e) => e.hp <= 0)) {
            advanceCombatTurnOrEnemyPhase(st);
            return;
          }
        }
      }

      // Enemy Attack Phase!
      for (const en of combat.enemies) {
        if (en.hp <= 0) continue;
        if (en.stunnedTurns > 0) {
          en.stunnedTurns -= 1;
          combat.logQueue.push(`${en.spec.name} is stunned and can't move!`);
          continue;
        }
        const livingIds = save.activePartyIds.filter((pid) => (save.partyState[pid]?.hp ?? 0) > 0);
        if (livingIds.length === 0) break;
        const victimId = livingIds[Math.floor(Math.random() * livingIds.length)];
        const victim = save.partyState[victimId];
        const vStats = computeMemberStats(cart, victim, save.folioMagiCounts);

        let dmg = Math.max(4, en.spec.atk - Math.floor(vStats.def * 0.55));
        if (en.spec.specialRule === 'fixed_80_strike' && Math.random() < 0.35) {
          dmg = 80;
          combat.logQueue.push(`Aragog lunges with Venomous Pincers for 80 DMG!`);
        } else if (en.spec.specialRule === 'mirror_counter' && Math.random() < 0.3) {
          const reflect = 38;
          en.hp = Math.max(0, en.hp - reflect);
          combat.logQueue.push(`The Mirror of Erised sears Quirrell for ${reflect} counter DMG!`);
          continue;
        } else {
          if (combat.partyShieldTurns > 0) {
            dmg = Math.max(2, Math.round(dmg * 0.65));
          }
          combat.logQueue.push(
            `${en.spec.name} strikes ${cart.partyMembers[victimId]?.name ?? victimId} for ${dmg} DMG!`
          );
        }
        victim.hp = Math.max(0, victim.hp - dmg);
      }

      if (combat.partyShieldTurns > 0) combat.partyShieldTurns -= 1;

      // Check Party Defeat!
      const anyoneAlive = save.activePartyIds.some((pid) => (save.partyState[pid]?.hp ?? 0) > 0);
      if (!anyoneAlive) {
        combat.phase = 'defeat';
        combat.logQueue = [
          'The party fainted! Returning to the nearest safe hub with full HP & MP (used items stay spent)...',
        ];
        gbcAudio.playSfx('defeat');
        buzz('damage');
        return;
      }

      // Reset to first living party member for next round
      const firstLiving = save.activePartyIds.findIndex((pid) => (save.partyState[pid]?.hp ?? 0) > 0);
      combat.activeActorIdx = Math.max(0, firstLiving);
      combat.cmdCursor = 0;
      combat.phase = combat.logQueue.length > 0 ? 'log' : 'command';
    };

    function defeatedEnemiesFromList(list: CartEnemyList): CartEnemyList {
      return list;
    }
    type CartEnemyList = CartridgeData['enemies'][string][];

    const handleOverworldInteract = (st: EngineViewState) => {
      const { cart, save } = st;
      if (!save) return;
      const map = cart.maps[save.mapId];
      if (!map) return;

      const delta: Record<Direction, [number, number]> = {
        up: [0, -1],
        down: [0, 1],
        left: [-1, 0],
        right: [1, 0],
      };
      const [dx, dy] = delta[save.facing];
      const tx = save.x + dx;
      const ty = save.y + dy;

      // Check NPC at facing tile (or any adjacent tile for forgiving touch ergonomics!)
      const npc =
        map.npcs.find(
          (n) =>
            n.x === tx &&
            n.y === ty &&
            (!n.requiredFlag || save.flags[n.requiredFlag]) &&
            (!n.hideIfFlag || !save.flags[n.hideIfFlag])
        ) ??
        map.npcs.find(
          (n) =>
            Math.abs(n.x - save.x) + Math.abs(n.y - save.y) === 1 &&
            (!n.requiredFlag || save.flags[n.requiredFlag]) &&
            (!n.hideIfFlag || !save.flags[n.hideIfFlag])
        );

      if (npc) {
        const doneFlag = npc.setsFlag || npc.minigameWinFlag || npc.bossDefeatFlag;
        const alreadyDone = Boolean(doneFlag && save.flags[doneFlag]);
        const pages =
          alreadyDone && npc.afterFlagDialogue ? [...npc.afterFlagDialogue] : [...npc.dialogue];

        gbcAudio.playSfx('confirm');
        buzz('confirm');

        st.dialogue = {
          speaker: npc.name,
          pages,
          pageIdx: 0,
          onFinish: () => {
            if (!st.save) return;
            if (npc.healsParty) {
              st.save = healPartyFull(cart, st.save);
              gbcAudio.playSfx('heal');
            }
            if (!alreadyDone) {
              if (npc.setsFlag) st.save.flags[npc.setsFlag] = true;
              if (npc.partyOverride) st.save.activePartyIds = [...npc.partyOverride];
              if (npc.guestOverride !== undefined) st.save.activeGuestId = npc.guestOverride;
              if (npc.grantsSpellId) {
                const tier = npc.grantsSpellTier ?? 1;
                const prev = st.save.learnedSpells[npc.grantsSpellId] ?? 0;
                if (tier > prev) st.save.learnedSpells[npc.grantsSpellId] = tier;
              }
              if (npc.grantsItemId) {
                const qty = npc.grantsItemQty ?? 1;
                st.save.inventory[npc.grantsItemId] =
                  (st.save.inventory[npc.grantsItemId] ?? 0) + qty;
                const itemSpec = cart.items[npc.grantsItemId];
                if (itemSpec?.equipSlot) {
                  st.save.partyState.harry.equipment[itemSpec.equipSlot] = npc.grantsItemId;
                }
              }
              if (npc.grantsCardId) {
                st.save.folioMagiCounts[npc.grantsCardId] =
                  (st.save.folioMagiCounts[npc.grantsCardId] ?? 0) + 1;
                gbcAudio.playSfx('cardFanfare');
              }

              if (npc.startsMinigameId) {
                const mgSpec = cart.minigames.find((m) => m.id === npc.startsMinigameId);
                if (mgSpec) {
                  storyMinigameTriggerNpcRef.current = npc;
                  st.minigame = createMinigameRuntime(mgSpec, 'easy', true);
                  st.screen = 'minigame';
                  syncMusicForScreen(st);
                  return;
                }
              }

              if (npc.startsBossEnemyIds && npc.startsBossEnemyIds.length > 0) {
                startCombat(st, npc.startsBossEnemyIds, {
                  isBoss: true,
                  bossDefeatFlag: npc.bossDefeatFlag,
                  advancesToChapter: npc.advancesToChapter,
                  partyOverride: npc.partyOverride,
                  guestOverride: npc.guestOverride,
                  grantsSpell: npc.grantsSpellId
                    ? { id: npc.grantsSpellId, tier: npc.grantsSpellTier ?? 1 }
                    : undefined,
                  grantsItem: npc.grantsItemId,
                  grantsCard: npc.grantsCardId,
                });
                return;
              }

              if (npc.advancesToChapter && npc.advancesToChapter > st.save.chapterNumber) {
                st.save.chapterNumber = npc.advancesToChapter;
              }
              autoSaveActiveSlot(st);
            }
          },
        };
        return;
      }

      // Check Searchable Container!
      const container =
        map.containers.find((c) => c.x === tx && c.y === ty) ??
        map.containers.find((c) => Math.abs(c.x - save.x) + Math.abs(c.y - save.y) <= 1);

      if (container) {
        if (save.openedContainers.includes(container.id)) {
          gbcAudio.playSfx('cursor');
          st.dialogue = {
            speaker: container.label,
            pages: ['Already searched — nothing else hidden inside.'],
            pageIdx: 0,
          };
          return;
        }

        save.openedContainers.push(container.id);
        let msg = '';
        if (container.rewardType === 'sickles') {
          const amt = container.rewardAmount ?? 20;
          save.sickles += amt;
          msg = `Searched ${container.label}: Found ${amt} Silver Sickles!`;
          gbcAudio.playSfx('chest');
        } else if (container.rewardType === 'item' && container.rewardId) {
          const amt = container.rewardAmount ?? 1;
          save.inventory[container.rewardId] = (save.inventory[container.rewardId] ?? 0) + amt;
          const itemSpec = cart.items[container.rewardId];
          if (itemSpec?.equipSlot && !save.partyState.harry.equipment[itemSpec.equipSlot]) {
            save.partyState.harry.equipment[itemSpec.equipSlot] = container.rewardId;
            msg = `Found & equipped ${itemSpec.name}! (${itemSpec.description})`;
          } else {
            msg = `Searched ${container.label}: Found ${amt}x ${itemSpec?.name ?? container.rewardId}!`;
          }
          gbcAudio.playSfx('chest');
        } else if (container.rewardType === 'card' && container.rewardId) {
          save.folioMagiCounts[container.rewardId] =
            (save.folioMagiCounts[container.rewardId] ?? 0) + 1;
          const cSpec = cart.wizardCards.find((c) => c.id === container.rewardId);
          msg = `FOLIO MAGI DISCOVERY! Found ${cSpec?.rarity.toUpperCase() ?? ''} Wizard Card: ${cSpec?.name ?? container.rewardId}!`;
          gbcAudio.playSfx('cardFanfare');
          buzz('fanfare');
        } else if (container.rewardType === 'spell' && container.rewardId) {
          const tier = container.spellTier ?? 2;
          const cur = save.learnedSpells[container.rewardId] ?? 0;
          save.learnedSpells[container.rewardId] = Math.max(cur, tier) as 1 | 2 | 3;
          const sp = cart.spells[container.rewardId];
          const tName = tier === 3 ? 'Tria' : tier === 2 ? 'Duo' : 'Uno';
          msg = `DUELING SPELL CHEST! Unlocked ${sp?.name ?? container.rewardId} (${tName})!`;
          gbcAudio.playSfx('cardFanfare');
          buzz('fanfare');
        }

        // Discover newly unlocked combos
        for (const cb of cart.cardCombos) {
          if (
            !save.discoveredCombos.includes(cb.id) &&
            canCastCardCombo(cb, save.folioMagiCounts)
          ) {
            save.discoveredCombos.push(cb.id);
          }
        }

        st.dialogue = {
          speaker: container.label,
          pages: [msg],
          pageIdx: 0,
        };
        autoSaveActiveSlot(st);
      }
    };

    const tryMoveOverworld = (st: EngineViewState, dir: Direction) => {
      const { cart, save } = st;
      if (!save || st.dialogue) return;
      const map = cart.maps[save.mapId];
      if (!map) return;

      save.facing = dir;
      const nx = save.x + (dir === 'left' ? -1 : dir === 'right' ? 1 : 0);
      const ny = save.y + (dir === 'up' ? -1 : dir === 'down' ? 1 : 0);
      if (nx < 0 || nx >= map.width || ny < 0 || ny >= map.height) return;

      // Check NPC collision
      const blockingNpc = map.npcs.find(
        (n) =>
          n.x === nx &&
          n.y === ny &&
          (!n.requiredFlag || save.flags[n.requiredFlag]) &&
          (!n.hideIfFlag || !save.flags[n.hideIfFlag])
      );
      if (blockingNpc) return;

      // Check non-floor container collision
      const blockingContainer = map.containers.find(
        (c) => c.x === nx && c.y === ny && c.kind !== 'wall_hole'
      );
      if (blockingContainer) return;

      const tile = map.grid[ny]?.[nx] ?? '#';
      const canCrossEctoplasm = tile === '~' && Boolean(save.learnedSpells.skurge);
      if (tile !== '.' && tile !== ',' && !canCrossEctoplasm) {
        if (tile === '~' && !save.learnedSpells.skurge && cart.bookId === 'book_02') {
          st.dialogue = {
            speaker: 'Sticky Ectoplasm',
            pages: ['Green ectoplasm blocks this shortcut! Learn Skurge in DADA to scour it clean!'],
            pageIdx: 0,
          };
        }
        return;
      }

      save.x = nx;
      save.y = ny;
      gbcAudio.playSfx('step');

      // Check Portal!
      const portal = map.portals.find((p) => p.x === nx && p.y === ny);
      if (portal) {
        if (portal.requiredFlag && !save.flags[portal.requiredFlag]) {
          gbcAudio.playSfx('cancel');
          st.dialogue = {
            speaker: portal.label,
            pages: [portal.lockedMessage ?? 'Complete your current chapter task first!'],
            pageIdx: 0,
          };
          return;
        }
        const destMap = cart.maps[portal.targetMap];
        if (destMap) {
          save.mapId = destMap.id;
          save.mapName = destMap.name;
          save.x = portal.targetX;
          save.y = portal.targetY;
          st.clouds = spawnCloudsForMap(destMap);
          st.bannerTimer = 2.6;
          gbcAudio.playSfx('confirm');
          return;
        }
      }

      // Check Roaming Blue Encounter Cloud!
      const hitCloud = st.clouds.find((c) => !c.defeated && c.x === nx && c.y === ny);
      if (hitCloud && map.encounterPool.length > 0) {
        hitCloud.defeated = true;
        const count = Math.random() < 0.35 ? 2 : 1;
        const picks: string[] = [];
        for (let i = 0; i < count; i++) {
          picks.push(map.encounterPool[Math.floor(Math.random() * map.encounterPool.length)]);
        }
        startCombat(st, picks);
      }
    };

    const handlePress = (btn: GbcButton) => {
      const st = stateRef.current;
      if (!st) return;
      gbcAudio.unlock();
      buzz('tap');

      if (st.screen === 'boot') {
        st.screen = 'intro';
        st.introIdx = 0;
        syncMusicForScreen(st);
        return;
      }

      if (st.screen === 'intro') {
        if (btn === 'START') {
          st.screen = 'title';
          gbcAudio.playSfx('confirm');
          syncMusicForScreen(st);
          return;
        }
        if (btn === 'A' || btn === 'B') {
          if (st.introIdx + 1 < st.cart.introScenes.length) {
            st.introIdx += 1;
            gbcAudio.playSfx('cursor');
          } else {
            st.screen = 'title';
            gbcAudio.playSfx('confirm');
            syncMusicForScreen(st);
          }
        }
        return;
      }

      if (st.screen === 'title') {
        if (st.confirmDeleteSlot !== null) {
          if (btn === 'A') {
            st.sram = deleteSaveSlot(st.cart.bookId, st.confirmDeleteSlot as 0 | 1 | 2);
            st.confirmDeleteSlot = null;
            gbcAudio.playSfx('cancel');
            propsRef.current.onSramChanged?.();
          } else if (btn === 'B' || btn === 'SELECT') {
            st.confirmDeleteSlot = null;
            gbcAudio.playSfx('cursor');
          }
          return;
        }

        if (btn === 'UP') {
          st.titleCursor = (st.titleCursor + 3) % 4;
          gbcAudio.playSfx('cursor');
        } else if (btn === 'DOWN') {
          st.titleCursor = (st.titleCursor + 1) % 4;
          gbcAudio.playSfx('cursor');
        } else if (btn === 'SELECT' && st.titleCursor < 3) {
          if (st.sram.slots[st.titleCursor]) {
            st.confirmDeleteSlot = st.titleCursor;
            gbcAudio.playSfx('cursor');
          }
        } else if (btn === 'A' || btn === 'START') {
          if (st.titleCursor === 3) {
            st.screen = 'arcade';
            st.arcadeCursor = 0;
            gbcAudio.playSfx('confirm');
            return;
          }
          const slotIdx = st.titleCursor as 0 | 1 | 2;
          const existing = st.sram.slots[slotIdx];
          let activeSave: SaveSlotData;
          if (existing) {
            activeSave = JSON.parse(JSON.stringify(existing)) as SaveSlotData;
          } else {
            const carryover = st.cart.enableFolioCarryover
              ? getCarryoverCardsFromBook1()
              : undefined;
            activeSave = createNewSaveSlot(st.cart, slotIdx, 'HARRY', carryover);
            st.sram = writeSaveSlot(st.cart.bookId, slotIdx, activeSave);
            propsRef.current.onSramChanged?.();
          }
          st.save = activeSave;
          const map = st.cart.maps[activeSave.mapId] ?? st.cart.maps[st.cart.startingMap];
          st.clouds = spawnCloudsForMap(map);
          st.bannerTimer = 3.2;
          st.screen = 'overworld';
          gbcAudio.playSfx('confirm');
          syncMusicForScreen(st);
        }
        return;
      }

      if (st.screen === 'arcade') {
        const total = st.cart.minigames.length;
        if (btn === 'UP') {
          st.arcadeCursor = (st.arcadeCursor + total - 1) % total;
          gbcAudio.playSfx('cursor');
        } else if (btn === 'DOWN') {
          st.arcadeCursor = (st.arcadeCursor + 1) % total;
          gbcAudio.playSfx('cursor');
        } else if (btn === 'LEFT' || btn === 'RIGHT') {
          const curIdx = DIFFICULTIES.indexOf(st.arcadeDifficulty);
          const nextIdx =
            btn === 'RIGHT' ? (curIdx + 1) % 3 : (curIdx + 2) % 3;
          st.arcadeDifficulty = DIFFICULTIES[nextIdx];
          gbcAudio.playSfx('cursor');
        } else if (btn === 'B') {
          st.screen = 'title';
          gbcAudio.playSfx('cancel');
        } else if (btn === 'A' || btn === 'START') {
          const mg = st.cart.minigames[st.arcadeCursor];
          const unlocked =
            st.unlockAllMinigames ||
            st.sram.unlockedMinigames.includes(mg.id) ||
            st.arcadeCursor === 0;
          if (!unlocked) {
            gbcAudio.playSfx('cancel');
            return;
          }
          storyMinigameTriggerNpcRef.current = null;
          st.minigame = createMinigameRuntime(mg, st.arcadeDifficulty, false);
          st.screen = 'minigame';
          gbcAudio.playSfx('confirm');
          syncMusicForScreen(st);
        }
        return;
      }

      if (st.screen === 'minigame' && st.minigame) {
        const res = handleMinigameButtonPress(st.minigame, btn);
        if (res.sfx) gbcAudio.playSfx(res.sfx);
        if (res.doneResult) {
          const mg = st.minigame;
          if (mg.score > 0 || res.doneResult === 'win') {
            recordMinigameHighScore(st.cart.bookId, mg.spec.id, mg.difficulty, mg.score);
            st.sram = loadBookSram(st.cart.bookId);
          }
          if (mg.isStoryMode && st.save) {
            const npc = storyMinigameTriggerNpcRef.current;
            if (res.doneResult === 'win') {
              if (!st.save.unlockedMinigames.includes(mg.spec.id)) {
                st.save.unlockedMinigames.push(mg.spec.id);
              }
              // Unlock companion chapter arcade modes when discovered!
              for (const extra of st.cart.minigames) {
                if (
                  extra.chapterNumber <= st.save.chapterNumber &&
                  !st.save.unlockedMinigames.includes(extra.id)
                ) {
                  st.save.unlockedMinigames.push(extra.id);
                }
              }
              st.save.sickles += mg.spec.rewardSickles;
              if (npc?.minigameWinFlag) st.save.flags[npc.minigameWinFlag] = true;
              if (npc?.advancesToChapter && npc.advancesToChapter > st.save.chapterNumber) {
                st.save.chapterNumber = npc.advancesToChapter;
              }
              autoSaveActiveSlot(st);
            }
            storyMinigameTriggerNpcRef.current = null;
            st.minigame = null;
            st.screen = 'overworld';
            syncMusicForScreen(st);
          } else {
            st.minigame = null;
            st.screen = 'arcade';
            syncMusicForScreen(st);
          }
        }
        return;
      }

      if (st.screen === 'overworld') {
        if (st.dialogue) {
          if (btn === 'A' || btn === 'B' || btn === 'START') {
            if (st.dialogue.pageIdx + 1 < st.dialogue.pages.length) {
              st.dialogue.pageIdx += 1;
              gbcAudio.playSfx('cursor');
            } else {
              const cb = st.dialogue.onFinish;
              st.dialogue = null;
              gbcAudio.playSfx('confirm');
              cb?.();
            }
          }
          return;
        }

        if (btn === 'START') {
          st.screen = 'pause';
          st.pauseStatusMsg = '';
          st.pauseCursor = 0;
          gbcAudio.playSfx('confirm');
          return;
        }
        if (btn === 'SELECT') {
          st.showLocationBanner = !st.showLocationBanner;
          gbcAudio.playSfx('cursor');
          return;
        }
        if (btn === 'A') {
          handleOverworldInteract(st);
          return;
        }
        if (btn === 'UP' || btn === 'DOWN' || btn === 'LEFT' || btn === 'RIGHT') {
          const dirMap: Record<'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Direction> = {
            UP: 'up',
            DOWN: 'down',
            LEFT: 'left',
            RIGHT: 'right',
          };
          tryMoveOverworld(st, dirMap[btn]);
          moveCooldownRef.current = propsRef.current.turboEnabled ? 0.09 : 0.16;
        }
        return;
      }

      if (st.screen === 'pause' && st.save) {
        if (btn === 'START' || btn === 'B') {
          st.screen = 'overworld';
          gbcAudio.playSfx('cancel');
          return;
        }
        if (btn === 'SELECT') {
          const cur = PAUSE_TABS.indexOf(st.pauseTab);
          st.pauseTab = PAUSE_TABS[(cur + 1) % PAUSE_TABS.length];
          st.pauseCursor = 0;
          st.pauseStatusMsg = '';
          gbcAudio.playSfx('cursor');
          return;
        }

        if (st.pauseTab === 'status') {
          if (btn === 'LEFT' || btn === 'RIGHT') {
            const len = st.save.activePartyIds.length;
            st.pauseMemberIdx =
              btn === 'RIGHT' ? (st.pauseMemberIdx + 1) % len : (st.pauseMemberIdx + len - 1) % len;
            gbcAudio.playSfx('cursor');
          }
        } else if (st.pauseTab === 'items') {
          const cat = ITEM_CATEGORIES_ORDER[st.pauseItemCatIdx % ITEM_CATEGORIES_ORDER.length];
          const owned = Object.entries(st.save.inventory)
            .filter(
              ([id, q]) =>
                q > 0 && st.cart.items[id] && (cat === 'All' || st.cart.items[id].category === cat)
            )
            .map(([id]) => st.cart.items[id]);

          if (btn === 'LEFT' || btn === 'RIGHT') {
            st.pauseItemCatIdx =
              btn === 'RIGHT'
                ? (st.pauseItemCatIdx + 1) % ITEM_CATEGORIES_ORDER.length
                : (st.pauseItemCatIdx + ITEM_CATEGORIES_ORDER.length - 1) %
                  ITEM_CATEGORIES_ORDER.length;
            st.pauseCursor = 0;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'UP' && owned.length > 0) {
            st.pauseCursor = (st.pauseCursor + owned.length - 1) % owned.length;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'DOWN' && owned.length > 0) {
            st.pauseCursor = (st.pauseCursor + 1) % owned.length;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'A' && owned[st.pauseCursor]) {
            const item = owned[st.pauseCursor];
            if (item.equipSlot) {
              const targetId =
                st.save.activePartyIds[st.pauseMemberIdx % st.save.activePartyIds.length] ?? 'harry';
              st.save.partyState[targetId].equipment[item.equipSlot] = item.id;
              st.pauseStatusMsg = `Equipped ${item.name}!`;
              gbcAudio.playSfx('confirm');
            } else if (item.teachesSpellId) {
              const tier = item.teachesSpellTier ?? 1;
              const prev = st.save.learnedSpells[item.teachesSpellId] ?? 0;
              st.save.learnedSpells[item.teachesSpellId] = Math.max(prev, tier) as 1 | 2 | 3;
              st.save.inventory[item.id] = Math.max(0, (st.save.inventory[item.id] ?? 1) - 1);
              st.pauseStatusMsg = `Learned ${st.cart.spells[item.teachesSpellId]?.name ?? item.teachesSpellId}!`;
              gbcAudio.playSfx('cardFanfare');
            } else if (item.healHp || item.healMp) {
              // Heal party member needing it most
              const pid = st.save.activePartyIds[0] ?? 'harry';
              const mem = st.save.partyState[pid];
              const stats = computeMemberStats(st.cart, mem, st.save.folioMagiCounts);
              mem.hp = Math.min(stats.maxHp, mem.hp + (item.healHp ?? 0));
              mem.mp = Math.min(stats.maxMp, mem.mp + (item.healMp ?? 0));
              st.save.inventory[item.id] = Math.max(0, (st.save.inventory[item.id] ?? 1) - 1);
              st.pauseStatusMsg = `Used ${item.name} on ${st.cart.partyMembers[pid]?.name}!`;
              gbcAudio.playSfx('heal');
            }
            st.pauseCursor = 0;
          }
        } else if (st.pauseTab === 'folios') {
          const listLen =
            st.pauseFolioSubIdx % 3 === 0
              ? st.cart.wizardCards.length
              : st.pauseFolioSubIdx % 3 === 1
                ? st.cart.cardCombos.length
                : Object.keys(st.cart.enemies).length;
          if (btn === 'LEFT' || btn === 'RIGHT') {
            st.pauseFolioSubIdx =
              btn === 'RIGHT' ? (st.pauseFolioSubIdx + 1) % 3 : (st.pauseFolioSubIdx + 2) % 3;
            st.pauseCursor = 0;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'UP' && listLen > 0) {
            st.pauseCursor = (st.pauseCursor + listLen - 1) % listLen;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'DOWN' && listLen > 0) {
            st.pauseCursor = (st.pauseCursor + 1) % listLen;
            gbcAudio.playSfx('cursor');
          }
        } else if (st.pauseTab === 'save') {
          if (btn === 'UP') {
            st.pauseCursor = (st.pauseCursor + 2) % 3;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'DOWN') {
            st.pauseCursor = (st.pauseCursor + 1) % 3;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'A') {
            const slotIdx = st.pauseCursor as 0 | 1 | 2;
            st.save.slotIndex = slotIdx;
            st.save.savedAtIso = new Date().toISOString();
            st.sram = writeSaveSlot(st.cart.bookId, slotIdx, st.save);
            st.pauseStatusMsg = `Saved to SRAM Slot ${slotIdx + 1}!`;
            gbcAudio.playSfx('cardFanfare');
            buzz('confirm');
            propsRef.current.onSramChanged?.();
          }
        } else if (st.pauseTab === 'quit') {
          if (btn === 'A') {
            st.sram = loadBookSram(st.cart.bookId);
            st.save = null;
            st.screen = 'title';
            gbcAudio.playSfx('confirm');
            syncMusicForScreen(st);
          }
        }
        return;
      }

      if (st.screen === 'combat' && st.save && st.combat) {
        const { combat, save, cart } = st;

        if (combat.phase === 'log') {
          if (btn === 'A' || btn === 'B' || btn === 'START') {
            combat.logQueue.shift();
            gbcAudio.playSfx('cursor');
            if (combat.logQueue.length === 0) {
              combat.phase = 'command';
            }
          }
          return;
        }

        if (combat.phase === 'victory') {
          if (btn === 'A' || btn === 'START') {
            combat.logQueue.shift();
            if (combat.logQueue.length === 0) {
              st.combat = null;
              st.screen = 'overworld';
              syncMusicForScreen(st);
            } else {
              gbcAudio.playSfx('cursor');
            }
          }
          return;
        }

        if (combat.phase === 'defeat') {
          if (btn === 'A' || btn === 'START') {
            st.save = applyBattleDefeatRespawn(cart, save);
            const hubMap = cart.maps[st.save.mapId] ?? cart.maps[cart.startingMap];
            st.clouds = spawnCloudsForMap(hubMap);
            st.combat = null;
            st.screen = 'overworld';
            st.bannerTimer = 2.8;
            autoSaveActiveSlot(st);
            syncMusicForScreen(st);
          }
          return;
        }

        const actorId = save.activePartyIds[combat.activeActorIdx] ?? 'harry';
        const actorMem = save.partyState[actorId];
        const actorStats = computeMemberStats(cart, actorMem, save.folioMagiCounts);
        const basiliskRule = combat.enemies.some(
          (e) => e.hp > 0 && e.spec.specialRule === 'basilisk_no_spells'
        );

        if (combat.phase === 'command') {
          if (btn === 'LEFT' || btn === 'RIGHT') {
            combat.cmdCursor = combat.cmdCursor ^ 1;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'UP' || btn === 'DOWN') {
            combat.cmdCursor = (combat.cmdCursor + 2) % 4;
            gbcAudio.playSfx('cursor');
          } else if (btn === 'SELECT') {
            // Cycle living enemy target
            const total = combat.enemies.length;
            for (let step = 1; step <= total; step++) {
              const cand = (combat.targetCursor + step) % total;
              if (combat.enemies[cand].hp > 0) {
                combat.targetCursor = cand;
                gbcAudio.playSfx('cursor');
                break;
              }
            }
          } else if (btn === 'A') {
            if (combat.cmdCursor === 0) {
              if (actorId === 'harry' && basiliskRule) {
                // Canonical Sword of Gryffindor strike vs The Basilisk!
                const target = combat.enemies[combat.targetCursor];
                const { damage } = calculateSwordStrikeDamage(
                  actorStats,
                  target.spec,
                  target.defReduced
                );
                target.hp = Math.max(0, target.hp - damage);
                combat.effectFlash = {
                  color: 'rgba(250, 204, 21, 0.7)',
                  timer: 0.45,
                  label: `-${damage}`,
                  x: 112,
                  y: 34,
                };
                combat.logQueue.push(
                  `Harry slashes ${target.spec.name} with Gryffindor's Sword for ${damage} DMG!`
                );
                gbcAudio.playSfx('spellHit');
                buzz('spell');
                advanceCombatTurnOrEnemyPhase(st);
                return;
              }
              combat.subMode = 'spells';
              combat.subCursor = 0;
              combat.selectedSpellTier = 3;
              combat.phase = 'submenu';
              gbcAudio.playSfx('confirm');
            } else if (combat.cmdCursor === 1) {
              combat.subMode = 'special';
              combat.subCursor = 0;
              combat.phase = 'submenu';
              gbcAudio.playSfx('confirm');
            } else if (combat.cmdCursor === 2) {
              combat.subMode = 'items';
              combat.subCursor = 0;
              combat.phase = 'submenu';
              gbcAudio.playSfx('confirm');
            } else if (combat.cmdCursor === 3) {
              if (combat.isBossBattle) {
                combat.logQueue.push("Can't flee from a Boss Duel!");
                combat.phase = 'log';
                gbcAudio.playSfx('cancel');
              } else {
                gbcAudio.playSfx('flee');
                st.combat = null;
                st.screen = 'overworld';
                syncMusicForScreen(st);
              }
            }
          }
          return;
        }

        if (combat.phase === 'submenu') {
          if (btn === 'B') {
            combat.phase = 'command';
            gbcAudio.playSfx('cancel');
            return;
          }

          const target =
            combat.enemies[combat.targetCursor]?.hp > 0
              ? combat.enemies[combat.targetCursor]
              : combat.enemies.find((e) => e.hp > 0)!;

          if (combat.subMode === 'spells') {
            const spellIds = Object.keys(save.learnedSpells);
            if (btn === 'UP') {
              combat.subCursor = (combat.subCursor + spellIds.length - 1) % spellIds.length;
              gbcAudio.playSfx('cursor');
            } else if (btn === 'DOWN') {
              combat.subCursor = (combat.subCursor + 1) % spellIds.length;
              gbcAudio.playSfx('cursor');
            } else if (btn === 'LEFT' || btn === 'RIGHT') {
              const sid = spellIds[combat.subCursor];
              const maxT = save.learnedSpells[sid] ?? 1;
              if (maxT > 1) {
                const cur = Math.min(maxT, combat.selectedSpellTier);
                const next = btn === 'RIGHT' ? (cur % maxT) + 1 : ((cur + maxT - 2) % maxT) + 1;
                combat.selectedSpellTier = next as 1 | 2 | 3;
                gbcAudio.playSfx('cursor');
              }
            } else if (btn === 'A') {
              const sid = spellIds[combat.subCursor];
              const sp = cart.spells[sid];
              if (!sp) return;
              const maxT = save.learnedSpells[sid] ?? 1;
              const tier = Math.min(maxT, combat.selectedSpellTier) as 1 | 2 | 3;
              const mpCost = sp.mpCosts[tier - 1] ?? 0;

              if (actorMem.mp < mpCost) {
                combat.logQueue.push(`Not enough MP! Need ${mpCost} MP.`);
                combat.phase = 'log';
                gbcAudio.playSfx('cancel');
                return;
              }
              actorMem.mp -= mpCost;

              if (sp.effect === 'scan') {
                if (!save.folioBrutiScanned.includes(target.spec.id)) {
                  save.folioBrutiScanned.push(target.spec.id);
                }
                combat.logQueue.push(
                  `INFORMOUS! Logged ${target.spec.name} (${target.hp}/${target.maxHp} HP, Weak: ${target.spec.weaknesses.join(', ')}) into Folio Bruti!`
                );
                gbcAudio.playSfx('cardFanfare');
                advanceCombatTurnOrEnemyPhase(st);
                return;
              }

              if (sp.effect === 'shield') {
                combat.partyShieldTurns = 3;
                combat.logQueue.push(`${cart.partyMembers[actorId]?.name} casts ${sp.name}! Smoke shields the party!`);
                gbcAudio.playSfx('spellCast');
                advanceCombatTurnOrEnemyPhase(st);
                return;
              }

              const res = calculateSpellDamage(
                actorStats,
                sp,
                tier,
                target.spec,
                combat.magicBoostActive,
                target.defReduced
              );
              combat.magicBoostActive = false;

              if (res.blockedByScales) {
                combat.logQueue.push(
                  `${sp.name} bounces harmlessly off The Basilisk's armored scales! Use Sword Strike or Card Combos!`
                );
                gbcAudio.playSfx('cancel');
                advanceCombatTurnOrEnemyPhase(st);
                return;
              }

              target.hp = Math.max(0, target.hp - res.damage);
              if (sp.effect === 'stun' && Math.random() < 0.48) {
                target.stunnedTurns = 1;
              }
              if (sp.effect === 'weaken') {
                target.defReduced = true;
              }

              const tierName = tier === 3 ? ' Tria' : tier === 2 ? ' Duo' : '';
              combat.effectFlash = {
                color: res.isWeakness ? 'rgba(250, 204, 21, 0.75)' : 'rgba(56, 189, 248, 0.65)',
                timer: 0.45,
                label: `-${res.damage}${res.isWeakness ? '!' : ''}`,
                x: 112,
                y: 34,
              };
              combat.logQueue.push(
                `${cart.partyMembers[actorId]?.name} casts ${sp.name}${tierName}! ${res.damage} DMG${res.isWeakness ? ' (WEAKNESS HIT!)' : ''}!`
              );
              gbcAudio.playSfx('spellHit');
              buzz('spell');
              advanceCombatTurnOrEnemyPhase(st);
            }
          } else if (combat.subMode === 'special') {
            if (actorId === 'harry') {
              const total = cart.cardCombos.length;
              if (btn === 'UP') {
                combat.subCursor = (combat.subCursor + total - 1) % total;
                gbcAudio.playSfx('cursor');
              } else if (btn === 'DOWN') {
                combat.subCursor = (combat.subCursor + 1) % total;
                gbcAudio.playSfx('cursor');
              } else if (btn === 'A') {
                const combo = cart.cardCombos[combat.subCursor];
                if (!combo || !canCastCardCombo(combo, save.folioMagiCounts)) {
                  gbcAudio.playSfx('cancel');
                  return;
                }
                const { nextCounts, preservedRareNames } = consumeComboCards(
                  cart,
                  combo,
                  save.folioMagiCounts
                );
                save.folioMagiCounts = nextCounts;
                if (!save.discoveredCombos.includes(combo.id)) {
                  save.discoveredCombos.push(combo.id);
                }

                const dmg = Math.round(combo.power * (combat.magicBoostActive ? 1.35 : 1));
                combat.magicBoostActive = false;
                target.hp = Math.max(0, target.hp - dmg);
                if (combo.stunEnemy) target.stunnedTurns = 1;

                if (combo.healAllHp || combo.restoreAllMp) {
                  for (const pid of save.activePartyIds) {
                    const m = save.partyState[pid];
                    const mSt = computeMemberStats(cart, m, save.folioMagiCounts);
                    if (m.hp > 0) {
                      m.hp = Math.min(mSt.maxHp, m.hp + (combo.healAllHp ?? 0));
                      m.mp = Math.min(mSt.maxMp, m.mp + (combo.restoreAllMp ?? 0));
                    }
                  }
                }

                combat.effectFlash = {
                  color: 'rgba(234, 179, 8, 0.8)',
                  timer: 0.5,
                  label: `-${dmg}!`,
                  x: 112,
                  y: 34,
                };
                const rareMsg =
                  preservedRareNames.length > 0
                    ? ` (Gold ${preservedRareNames.join('/')} preserved!)`
                    : '';
                combat.logQueue.push(
                  `FOLIO TRIPLICUS: ${combo.name}! Deals ${dmg} DMG${rareMsg}!`
                );
                gbcAudio.playSfx('cardFanfare');
                buzz('fanfare');
                advanceCombatTurnOrEnemyPhase(st);
              }
            } else {
              const list = actorId === 'ron' ? cart.ronAbilities : cart.hermioneAbilities;
              if (btn === 'UP') {
                combat.subCursor = (combat.subCursor + list.length - 1) % list.length;
                gbcAudio.playSfx('cursor');
              } else if (btn === 'DOWN') {
                combat.subCursor = (combat.subCursor + 1) % list.length;
                gbcAudio.playSfx('cursor');
              } else if (btn === 'A') {
                const ab = list[combat.subCursor];
                if (!ab || actorMem.mp < ab.mpCost) {
                  gbcAudio.playSfx('cancel');
                  return;
                }
                actorMem.mp -= ab.mpCost;

                if (ab.effect === 'party_heal_def' || ab.effect === 'party_mp_shield') {
                  for (const pid of save.activePartyIds) {
                    const m = save.partyState[pid];
                    const mSt = computeMemberStats(cart, m, save.folioMagiCounts);
                    if (m.hp > 0) {
                      m.hp = Math.min(mSt.maxHp, m.hp + ab.power);
                      if (ab.effect === 'party_mp_shield') {
                        m.mp = Math.min(mSt.maxMp, m.mp + 8);
                      }
                    }
                  }
                  combat.partyShieldTurns = 2;
                  combat.logQueue.push(`${cart.partyMembers[actorId]?.name}: "${ab.name}" Party healed & shielded!`);
                  gbcAudio.playSfx('heal');
                } else if (ab.effect === 'boost_magic') {
                  combat.magicBoostActive = true;
                  combat.logQueue.push(`Hermione lectures on "${ab.name}"! Next spell/combo boosted +35%!`);
                  gbcAudio.playSfx('confirm');
                } else {
                  const dmg = Math.max(8, ab.power + Math.round(actorStats.atk * 0.6) - Math.floor(target.spec.def * 0.4));
                  target.hp = Math.max(0, target.hp - dmg);
                  if (ab.effect === 'debuff_def') target.defReduced = true;
                  if (ab.effect === 'stun_scold') target.stunnedTurns = 1;
                  if (ab.effect === 'steal_damage') save.sickles += 6;
                  combat.effectFlash = {
                    color: 'rgba(249, 115, 22, 0.75)',
                    timer: 0.45,
                    label: `-${dmg}`,
                    x: 112,
                    y: 34,
                  };
                  combat.logQueue.push(`${cart.partyMembers[actorId]?.name} uses ${ab.name} for ${dmg} DMG!`);
                  gbcAudio.playSfx('spellHit');
                  buzz('spell');
                }
                advanceCombatTurnOrEnemyPhase(st);
              }
            }
          } else if (combat.subMode === 'items') {
            const battleItems = Object.entries(save.inventory)
              .filter(([id, q]) => q > 0 && cart.items[id] && (cart.items[id].healHp || cart.items[id].healMp))
              .map(([id]) => cart.items[id]);
            if (battleItems.length === 0) return;

            if (btn === 'UP') {
              combat.subCursor = (combat.subCursor + battleItems.length - 1) % battleItems.length;
              gbcAudio.playSfx('cursor');
            } else if (btn === 'DOWN') {
              combat.subCursor = (combat.subCursor + 1) % battleItems.length;
              gbcAudio.playSfx('cursor');
            } else if (btn === 'A') {
              const item = battleItems[combat.subCursor];
              save.inventory[item.id] = Math.max(0, (save.inventory[item.id] ?? 1) - 1);
              // Heal lowest HP ratio ally (or revive fainted ally if item.revive)
              let recipientId = actorId;
              let lowestRatio = 2;
              for (const pid of save.activePartyIds) {
                const m = save.partyState[pid];
                if (m.hp <= 0 && !item.revive) continue;
                const stMax = computeMemberStats(cart, m, save.folioMagiCounts).maxHp;
                const r = m.hp / stMax;
                if (r < lowestRatio) {
                  lowestRatio = r;
                  recipientId = pid;
                }
              }
              const rec = save.partyState[recipientId];
              const recStats = computeMemberStats(cart, rec, save.folioMagiCounts);
              rec.hp = Math.min(recStats.maxHp, rec.hp + (item.healHp ?? 0));
              rec.mp = Math.min(recStats.maxMp, rec.mp + (item.healMp ?? 0));
              combat.logQueue.push(
                `Used ${item.name} on ${cart.partyMembers[recipientId]?.name}!`
              );
              gbcAudio.playSfx('heal');
              advanceCombatTurnOrEnemyPhase(st);
            }
          }
        }
      }
    };

    useImperativeHandle(ref, () => ({
      pressButton: (btn: GbcButton) => {
        if (!heldButtonsRef.current.has(btn)) {
          heldButtonsRef.current.add(btn);
          handlePress(btn);
        }
      },
      releaseButton: (btn: GbcButton) => {
        heldButtonsRef.current.delete(btn);
      },
    }));

    // Main 60fps Game Boy Color Render & Simulation Loop
    useEffect(() => {
      let rafId = 0;
      let lastTime = performance.now();

      const frame = (now: number) => {
        const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;
        const speedMult = propsRef.current.turboEnabled ? 1.85 : 1.0;
        const dt = rawDt * speedMult;

        const st = stateRef.current;
        if (st) {
          st.tick += dt;

          if (st.screen === 'boot') {
            st.bootTimer += dt;
            if (st.bootTimer >= 1.25) {
              st.screen = 'intro';
              st.introIdx = 0;
              syncMusicForScreen(st);
            }
          } else if (st.screen === 'overworld' && st.save) {
            st.save.playtimeSeconds += rawDt;
            if (st.bannerTimer > 0) {
              st.bannerTimer = Math.max(0, st.bannerTimer - dt);
            }

            // Continuous held D-Pad walking
            if (!st.dialogue) {
              if (moveCooldownRef.current > 0) {
                moveCooldownRef.current = Math.max(0, moveCooldownRef.current - dt);
              } else {
                const held = heldButtonsRef.current;
                let moveDir: Direction | null = null;
                if (held.has('UP')) moveDir = 'up';
                else if (held.has('DOWN')) moveDir = 'down';
                else if (held.has('LEFT')) moveDir = 'left';
                else if (held.has('RIGHT')) moveDir = 'right';
                if (moveDir) {
                  tryMoveOverworld(st, moveDir);
                  moveCooldownRef.current = propsRef.current.turboEnabled ? 0.095 : 0.165;
                }
              }

              // Step Roaming Blue Encounter Clouds
              const map = st.cart.maps[st.save.mapId];
              if (map) {
                for (const cloud of st.clouds) {
                  if (cloud.defeated) continue;
                  cloud.stepTimer -= dt;
                  if (cloud.stepTimer <= 0) {
                    cloud.stepTimer = 0.85;
                    const dirs: Direction[] = ['up', 'down', 'left', 'right'];
                    const chosen =
                      Math.random() < 0.65 ? cloud.dir : dirs[Math.floor(Math.random() * 4)];
                    cloud.dir = chosen;
                    const nx = cloud.x + (chosen === 'left' ? -1 : chosen === 'right' ? 1 : 0);
                    const ny = cloud.y + (chosen === 'up' ? -1 : chosen === 'down' ? 1 : 0);
                    const tile = map.grid[ny]?.[nx];
                    if (
                      (tile === '.' || tile === ',') &&
                      !map.portals.some((p) => p.x === nx && p.y === ny) &&
                      !map.npcs.some((n) => n.x === nx && n.y === ny)
                    ) {
                      cloud.x = nx;
                      cloud.y = ny;
                      if (st.save && nx === st.save.x && ny === st.save.y) {
                        cloud.defeated = true;
                        startCombat(st, [
                          map.encounterPool[Math.floor(Math.random() * map.encounterPool.length)],
                        ]);
                        break;
                      }
                    } else {
                      cloud.dir = dirs[Math.floor(Math.random() * 4)];
                    }
                  }
                }
              }
            }
          } else if (st.screen === 'combat' && st.combat?.effectFlash) {
            st.combat.effectFlash.timer = Math.max(0, st.combat.effectFlash.timer - dt);
            if (st.combat.effectFlash.timer <= 0) {
              st.combat.effectFlash = null;
            }
          } else if (st.screen === 'minigame' && st.minigame) {
            const stepRes = stepMinigameRuntime(st.minigame, rawDt, heldButtonsRef.current);
            if (stepRes.sfx) gbcAudio.playSfx(stepRes.sfx);
          }

          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) {
            renderEngineCanvas(ctx, st);
          }
        }

        rafId = window.requestAnimationFrame(frame);
      };

      rafId = window.requestAnimationFrame(frame);
      return () => window.cancelAnimationFrame(rafId);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <div className={`gbc-lcd-viewport ${lcdMode === 'lcd' ? 'gbc-lcd-grid' : 'gbc-lcd-sharp'}`}>
        <canvas
          id="gbc-pixel-canvas"
          ref={canvasRef}
          width={640}
          height={576}
          className="gbc-pixel-canvas"
        />
      </div>
    );
  }
);

WizardingRpgScreen.displayName = 'WizardingRpgScreen';
