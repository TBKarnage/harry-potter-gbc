import {
  drawWrappedPixelText,
  renderMinigameCanvas,
  setCrispPixelFont,
  type MinigameRuntime,
} from './minigameRunner';
import {
  canCastCardCombo,
  computeMemberStats,
  getFolioCompletionSummary,
  xpForNextLevel,
} from './engineLogic';
import {
  drawSceneImageCover,
  drawSpriteAsset,
  resolveNpcSpriteKey,
  type SpriteAssetKey,
} from './sceneAssets';
import type {
  BookSramData,
  CartridgeData,
  EnemySpec,
  IntroSceneSpec,
  ItemCategory,
  MapTheme,
  MinigameDifficulty,
  SaveSlotData,
} from './types';

export interface RoamingCloud {
  id: number;
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  stepTimer: number;
  defeated: boolean;
}

export interface CombatEnemyInstance {
  uid: string;
  spec: EnemySpec;
  hp: number;
  maxHp: number;
  stunnedTurns: number;
  defReduced: boolean;
}

export interface CombatRuntime {
  enemies: CombatEnemyInstance[];
  isBossBattle: boolean;
  bossDefeatFlag?: string;
  advancesToChapter?: number;
  postWinPartyOverride?: string[];
  postWinGuestOverride?: string | null;
  postWinGrantsSpell?: { id: string; tier: 1 | 2 | 3 };
  postWinGrantsItem?: string;
  postWinGrantsCard?: string;

  phase: 'command' | 'submenu' | 'log' | 'victory' | 'defeat';
  activeActorIdx: number;
  cmdCursor: number; // 0: Spells/Sword, 1: Special (Triplicus/Scabbers/Lecture), 2: Items, 3: Flee
  subMode: 'spells' | 'special' | 'items';
  subCursor: number;
  selectedSpellTier: 1 | 2 | 3;
  targetCursor: number;

  magicBoostActive: boolean;
  partyShieldTurns: number;
  logQueue: string[];
  effectFlash: { color: string; timer: number; label: string; x: number; y: number } | null;
}

export type PauseTab = 'status' | 'items' | 'folios' | 'save' | 'quit';

export interface EngineViewState {
  screen: 'boot' | 'intro' | 'title' | 'arcade' | 'overworld' | 'pause' | 'combat' | 'minigame';
  cart: CartridgeData;
  sram: BookSramData;
  tick: number;

  // Boot & Intro
  bootTimer: number;
  introIdx: number;

  // Title & Arcade
  titleCursor: number; // 0, 1, 2 = Save Slots; 3 = Mini-Games Arcade
  confirmDeleteSlot: number | null;
  book1CarryoverCount: number;
  arcadeCursor: number;
  arcadeDifficulty: MinigameDifficulty;
  unlockAllMinigames: boolean;

  // Active Game Session
  save: SaveSlotData | null;
  clouds: RoamingCloud[];
  showLocationBanner: boolean;
  bannerTimer: number;
  dialogue: { speaker: string; pages: string[]; pageIdx: number; onFinish?: () => void } | null;

  // Pause Menu
  pauseTab: PauseTab;
  pauseMemberIdx: number;
  pauseItemCatIdx: number; // 0: All, 1: Potions, 2: Books, 3: Candies, 4: Misc
  pauseCursor: number;
  pauseFolioSubIdx: number; // 0: Magi, 1: Triplicus, 2: Bruti
  pauseStatusMsg: string;

  // Combat & Minigame
  combat: CombatRuntime | null;
  minigame: MinigameRuntime | null;
}

const THEME_PALETTES: Record<
  MapTheme,
  { wall: string; wallTop: string; floor: string; carpet: string; trim: string; water: string }
> = {
  cupboard: { wall: '#3f2e21', wallTop: '#5c4330', floor: '#a68b6a', carpet: '#8b2635', trim: '#d4a359', water: '#38bdf8' },
  hut: { wall: '#334155', wallTop: '#475569', floor: '#78716c', carpet: '#7c2d12', trim: '#cbd5e1', water: '#0284c7' },
  alley: { wall: '#582f28', wallTop: '#7f4339', floor: '#a8a29e', carpet: '#d6d3d1', trim: '#eab308', water: '#0ea5e9' },
  vault: { wall: '#27272a', wallTop: '#3f3f46', floor: '#71717a', carpet: '#ca8a04', trim: '#fde047', water: '#06b6d4' },
  castle: { wall: '#334155', wallTop: '#475569', floor: '#94a3b8', carpet: '#991b1b', trim: '#eab308', water: '#34d399' },
  lavatory: { wall: '#1e3a5f', wallTop: '#2d5488', floor: '#cbd5e1', carpet: '#64748b', trim: '#38bdf8', water: '#0ea5e9' },
  pitch: { wall: '#78350f', wallTop: '#92400e', floor: '#4d7c0f', carpet: '#d97706', trim: '#fde047', water: '#38bdf8' },
  library: { wall: '#451a03', wallTop: '#78350f', floor: '#b45309', carpet: '#7f1d1d', trim: '#fbbf24', water: '#38bdf8' },
  forest: { wall: '#14532d', wallTop: '#166534', floor: '#273b28', carpet: '#4b5563', trim: '#86efac', water: '#0d9488' },
  chamber: { wall: '#134e4a', wallTop: '#115e59', floor: '#334155', carpet: '#065f46', trim: '#34d399', water: '#10b981' },
  burrow: { wall: '#7c2d12', wallTop: '#9a3412', floor: '#65a30d', carpet: '#ca8a04', trim: '#fde047', water: '#38bdf8' },
  slytherin: { wall: '#064e3b', wallTop: '#065f46', floor: '#475569', carpet: '#047857', trim: '#6ee7b7', water: '#10b981' },
};

export const ITEM_CATEGORIES_ORDER: Array<'All' | ItemCategory> = [
  'All',
  'Potions',
  'Books',
  'Candies',
  'Misc',
];

export function renderEngineCanvas(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const scaleX = ctx.canvas ? ctx.canvas.width / 160 : 1;
  const scaleY = ctx.canvas ? ctx.canvas.height / 144 : 1;

  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.imageSmoothingEnabled = false;

  switch (state.screen) {
    case 'boot':
      renderBootScreen(ctx, state);
      break;
    case 'intro':
      renderIntroScreen(ctx, state);
      break;
    case 'title':
      renderTitleAndSaveScreen(ctx, state);
      break;
    case 'arcade':
      renderArcadeMenuScreen(ctx, state);
      break;
    case 'overworld':
      renderOverworldScreen(ctx, state);
      break;
    case 'pause':
      renderOverworldScreen(ctx, state);
      renderPauseOverlay(ctx, state);
      break;
    case 'combat':
      renderCombatScreen(ctx, state);
      break;
    case 'minigame':
      if (state.minigame) {
        renderMinigameCanvas(ctx, state.minigame, state.tick);
      }
      break;
  }

  ctx.restore();
}

function renderBootScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 160, 144);

  const colors = ['#ef4444', '#8b5cf6', '#22c55e', '#eab308', '#0ea5e9'];
  const title = 'GAME BOY';
  setCrispPixelFont(ctx, 14, true);
  for (let i = 0; i < title.length; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillText(title[i], 28 + i * 13, 66);
  }

  ctx.fillStyle = '#1e293b';
  setCrispPixelFont(ctx, 8, true);
  ctx.fillText('COLOR', 64, 80);

  const alpha = Math.min(1, state.bootTimer * 1.4);
  ctx.fillStyle = `rgba(30, 41, 59, ${alpha})`;
  setCrispPixelFont(ctx, 7, true);
  ctx.fillText('WIZARDING-RPG-ENGINE', 26, 108);
}

function renderIntroScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const scene: IntroSceneSpec | undefined = state.cart.introScenes[state.introIdx];
  if (!scene) return;

  // Backdrop
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 160, 144);

  // Custom GBC/16-bit pixel-art scene illustration (top panel: 160x86)
  const drewArt = drawSceneImageCover(ctx, scene.sceneArt, 0, 0, 160, 86);
  if (!drewArt) {
    // Fallback starry sky while image decodes on frame 0
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 160, 86);
  }

  // Subtle animated golden magical sparkles over the scene
  ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
  for (let i = 0; i < 6; i++) {
    const sx = (i * 29 + 13) % 154;
    const sy = (i * 13 + 7) % 62;
    if ((i + Math.floor(state.tick * 2.5)) % 3 === 0) {
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  // Subtle bottom fade into the story window
  const fadeGrad = ctx.createLinearGradient(0, 74, 0, 86);
  fadeGrad.addColorStop(0, 'rgba(9, 13, 22, 0)');
  fadeGrad.addColorStop(1, 'rgba(9, 13, 22, 0.92)');
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(0, 74, 160, 12);

  // Bottom GBC Story Window
  drawGbcBox(ctx, 4, 86, 152, 54, state.cart.labelAccent);
  ctx.fillStyle = state.cart.labelAccent;
  setCrispPixelFont(ctx, 7, true);
  ctx.fillText(scene.headline, 9, 97);

  ctx.fillStyle = '#f8fafc';
  setCrispPixelFont(ctx, 6.6, false);
  drawWrappedPixelText(ctx, scene.caption, 9, 108, 142, 9);

  ctx.fillStyle = '#cbd5e1';
  setCrispPixelFont(ctx, 6.2, true);
  ctx.fillText(`A:NEXT (${state.introIdx + 1}/${state.cart.introScenes.length})  START:SKIP`, 9, 135);
}

function renderTitleAndSaveScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const { cart, sram } = state;
  ctx.fillStyle = '#0c1222';
  ctx.fillRect(0, 0, 160, 144);

  // Header Banner with custom cartridge pixel-art backdrop + rich dark scrim
  const labelKey = cart.bookId === 'book_01' ? 'book_01_label' : 'book_02_label';
  const drewBanner = drawSceneImageCover(ctx, labelKey, 0, 0, 160, 30);
  if (!drewBanner) {
    ctx.fillStyle = cart.cartridgeColor;
    ctx.fillRect(0, 0, 160, 30);
  }
  const scrim = ctx.createLinearGradient(0, 0, 160, 0);
  scrim.addColorStop(0, 'rgba(10, 14, 28, 0.88)');
  scrim.addColorStop(0.65, 'rgba(10, 14, 28, 0.72)');
  scrim.addColorStop(1, 'rgba(10, 14, 28, 0.45)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 160, 30);

  ctx.strokeStyle = cart.labelAccent;
  ctx.strokeRect(0.5, 0.5, 159, 29);

  ctx.fillStyle = '#fef08a';
  setCrispPixelFont(ctx, 6.8, true);
  ctx.fillText(`HARRY POTTER • YEAR ${cart.yearNumber}`, 7, 11);
  ctx.fillStyle = '#ffffff';
  setCrispPixelFont(ctx, 8, true);
  ctx.fillText(cart.shortTitle.toUpperCase(), 7, 23);

  // Carryover badge for Book 2 if Book 1 cards exist
  if (cart.enableFolioCarryover && state.book1CarryoverCount > 0) {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(4, 32, 152, 11);
    ctx.fillStyle = '#6ee7b7';
    setCrispPixelFont(ctx, 5.8, true);
    ctx.fillText(`BOOK 1 SRAM: ${state.book1CarryoverCount} WIZARD CARDS LINKED!`, 7, 40);
  }

  const startY = cart.enableFolioCarryover && state.book1CarryoverCount > 0 ? 45 : 35;
  const slotH = 22;

  for (let i = 0; i < 3; i++) {
    const y = startY + i * (slotH + 2);
    const selected = state.titleCursor === i;
    const slot = sram.slots[i];

    ctx.fillStyle = selected ? '#1e293b' : '#111827';
    ctx.fillRect(6, y, 148, slotH);
    ctx.strokeStyle = selected ? cart.labelAccent : '#334155';
    ctx.strokeRect(6.5, y + 0.5, 147, slotH - 1);

    ctx.fillStyle = selected ? cart.labelAccent : '#cbd5e1';
    setCrispPixelFont(ctx, 6.6, true);
    if (!slot) {
      ctx.fillText(`${selected ? '>' : ' '} SLOT ${i + 1}: EMPTY (NEW GAME)`, 9, y + 13);
    } else {
      const folio = getFolioCompletionSummary(cart, slot);
      const mins = Math.floor(slot.playtimeSeconds / 60);
      const secs = String(Math.floor(slot.playtimeSeconds % 60)).padStart(2, '0');
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(
        `${selected ? '>' : ' '}${slot.playerName} C${slot.chapterNumber} ${mins}:${secs} F:${folio.overallPct}%`,
        9,
        y + 9
      );
      ctx.fillStyle = '#cbd5e1';
      setCrispPixelFont(ctx, 6.2, false);
      ctx.fillText(`  ${slot.mapName.slice(0, 22)}`, 9, y + 18);
    }
  }

  // Row 4: Mini-Games Arcade
  const arcadeY = startY + 3 * (slotH + 2) + 1;
  const arcSelected = state.titleCursor === 3;
  ctx.fillStyle = arcSelected ? '#312e81' : '#172554';
  ctx.fillRect(6, arcadeY, 148, 18);
  ctx.strokeStyle = arcSelected ? '#fde047' : '#3b82f6';
  ctx.strokeRect(6.5, arcadeY + 0.5, 147, 17);

  const unlockedCount = state.unlockAllMinigames
    ? cart.minigames.length
    : sram.unlockedMinigames.length;
  ctx.fillStyle = '#fde047';
  setCrispPixelFont(ctx, 6.8, true);
  ctx.fillText(
    `${arcSelected ? '>' : ' '} MINI-GAMES (${unlockedCount}/${cart.minigames.length})`,
    9,
    arcadeY + 12
  );

  // Footer prompt or delete confirmation
  if (state.confirmDeleteSlot !== null) {
    drawGbcBox(ctx, 14, 52, 132, 42, '#ef4444');
    ctx.fillStyle = '#fca5a5';
    setCrispPixelFont(ctx, 6.8, true);
    ctx.fillText(`ERASE SAVE SLOT ${state.confirmDeleteSlot + 1}?`, 20, 66);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A: ERASE   B: CANCEL', 20, 82);
  } else {
    ctx.fillStyle = '#cbd5e1';
    setCrispPixelFont(ctx, 6, true);
    ctx.fillText('A:SELECT   SEL:ERASE SLOT', 22, 141);
  }
}

function renderArcadeMenuScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const { cart, sram } = state;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 160, 144);

  ctx.fillStyle = cart.cartridgeColor;
  ctx.fillRect(0, 0, 160, 20);
  ctx.fillStyle = '#fde047';
  setCrispPixelFont(ctx, 7, true);
  ctx.fillText(`ARCADE • DIFF: < ${state.arcadeDifficulty.toUpperCase()} >`, 8, 13);

  const startIdx = Math.max(0, Math.min(cart.minigames.length - 5, state.arcadeCursor - 2));
  const visible = cart.minigames.slice(startIdx, startIdx + 5);

  visible.forEach((mg, idx) => {
    const realIdx = startIdx + idx;
    const y = 24 + idx * 20;
    const sel = realIdx === state.arcadeCursor;
    const unlocked =
      state.unlockAllMinigames ||
      sram.unlockedMinigames.includes(mg.id) ||
      realIdx === 0; // First chapter minigame always ready for instant arcade sampling!
    const best = sram.highScores[mg.id]?.[state.arcadeDifficulty] ?? 0;

    ctx.fillStyle = sel ? '#1e293b' : '#111827';
    ctx.fillRect(5, y, 150, 18);
    ctx.strokeStyle = sel ? cart.labelAccent : '#334155';
    ctx.strokeRect(5.5, y + 0.5, 149, 17);

    setCrispPixelFont(ctx, 6.5, true);
    if (unlocked) {
      ctx.fillStyle = sel ? '#fde047' : '#f8fafc';
      ctx.fillText(`${sel ? '>' : ' '}${mg.name.slice(0, 17)}`, 8, y + 8);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`HI:${best}`, 116, y + 8);
      ctx.fillStyle = '#94a3b8';
      setCrispPixelFont(ctx, 6, false);
      ctx.fillText(`Goal:${mg.targets[state.arcadeDifficulty]} (Ch.${mg.chapterNumber})`, 12, y + 15);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText(`${sel ? '>' : ' '}??? (Unlock in Ch.${mg.chapterNumber})`, 8, y + 11);
    }
  });

  ctx.fillStyle = '#cbd5e1';
  setCrispPixelFont(ctx, 6, false);
  ctx.fillText('L/R:DIFFICULTY  A:PLAY  B:BACK', 14, 138);
}

function renderOverworldScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const { cart, save } = state;
  if (!save) return;
  const map = cart.maps[save.mapId] ?? cart.maps[cart.startingMap];
  const pal = THEME_PALETTES[map.theme] ?? THEME_PALETTES.castle;

  // 160x144 = 10x9 tiles of 16x16px
  const camTileX = Math.max(0, Math.min(Math.max(0, map.width - 10), save.x - 5));
  const camTileY = Math.max(0, Math.min(Math.max(0, map.height - 9), save.y - 4));

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 160, 144);

  for (let vy = 0; vy < 9; vy++) {
    for (let vx = 0; vx < 10; vx++) {
      const mx = camTileX + vx;
      const my = camTileY + vy;
      const sx = vx * 16;
      const sy = vy * 16;
      const ch = map.grid[my]?.[mx] ?? '#';

      if (ch === '#') {
        ctx.fillStyle = pal.wall;
        ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(sx, sy, 16, 5);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(sx + 7, sy + 5, 1, 11);
        ctx.fillRect(sx, sy + 10, 16, 1);
      } else {
        ctx.fillStyle = ch === ',' ? pal.carpet : pal.floor;
        ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(sx + 1, sy + 1, 2, 2);

        if (ch === '~') {
          const skurgeCleared = Boolean(save.learnedSpells.skurge);
          ctx.fillStyle = skurgeCleared ? 'rgba(52,211,153,0.28)' : pal.water;
          ctx.fillRect(sx + 1, sy + 2, 14, 12);
          ctx.fillStyle = '#e0f2fe';
          const waveX = (Math.floor(state.tick * 4) + mx) % 8;
          ctx.fillRect(sx + 2 + waveX, sy + 6, 4, 2);
        } else if (ch === 'T') {
          ctx.fillStyle = map.theme === 'forest' || map.theme === 'pitch' || map.theme === 'burrow' ? '#14532d' : pal.trim;
          ctx.fillRect(sx + 3, sy + 2, 10, 12);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(sx + 5, sy + 3, 4, 4);
        } else if (ch === 'B') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(sx + 1, sy + 1, 14, 14);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sx + 3, sy + 3, 3, 5);
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(sx + 7, sy + 3, 3, 5);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(sx + 11, sy + 3, 2, 5);
        } else if (ch === '=') {
          ctx.fillStyle = '#713f12';
          ctx.fillRect(sx + 1, sy + 4, 14, 9);
          ctx.fillStyle = '#a16207';
          ctx.fillRect(sx + 2, sy + 5, 12, 5);
        }
      }
    }
  }

  // Portals & `?` Area Map Indicators
  for (const portal of map.portals) {
    const px = (portal.x - camTileX) * 16;
    const py = (portal.y - camTileY) * 16;
    if (px < -16 || px >= 160 || py < -16 || py >= 144) continue;

    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.fillRect(px + 2, py + 2, 12, 12);

    if (portal.showQuestionMark) {
      const bob = Math.floor(state.tick * 4) % 2;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 3, py + 1 + bob, 10, 11);
      ctx.strokeStyle = '#fde047';
      ctx.strokeRect(px + 3.5, py + 1.5 + bob, 9, 10);
      ctx.fillStyle = '#fde047';
      setCrispPixelFont(ctx, 8, true);
      ctx.fillText('?', px + 6, py + 10 + bob);
    }
  }

  // Searchable Containers (Chests, Dueling Chests, Dressers, Wall Holes, Bookshelves)
  for (const cont of map.containers) {
    const cx = (cont.x - camTileX) * 16;
    const cy = (cont.y - camTileY) * 16;
    if (cx < -16 || cx >= 160 || cy < -16 || cy >= 144) continue;
    const opened = save.openedContainers.includes(cont.id);

    if (cont.kind === 'wall_hole') {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(cx + 5, cy + 5, 6, 7);
      if (!opened) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx + 7, cy + 7, 2, 2);
      }
    } else {
      ctx.fillStyle = opened
        ? '#57534e'
        : cont.kind === 'dueling_chest'
          ? '#eab308'
          : '#92400e';
      ctx.fillRect(cx + 2, cy + 4, 12, 10);
      ctx.fillStyle = opened ? '#292524' : '#fde047';
      ctx.fillRect(cx + 6, cy + 7, 4, 3);
    }
  }

  // NPCs (Custom Pixel-Art Sprites)
  for (const npc of map.npcs) {
    if (npc.requiredFlag && !save.flags[npc.requiredFlag]) continue;
    if (npc.hideIfFlag && save.flags[npc.hideIfFlag]) continue;
    const nx = (npc.x - camTileX) * 16;
    const ny = (npc.y - camTileY) * 16;
    if (nx < -16 || nx >= 160 || ny < -16 || ny >= 144) continue;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(nx + 3, ny + 13, 10, 2);

    const npcSpriteKey = resolveNpcSpriteKey(npc.id, npc.name);
    const drewNpc = drawSpriteAsset(ctx, npcSpriteKey, nx - 2, ny - 4, 20, 20, false);
    if (!drewNpc) {
      drawCharacterSprite(ctx, nx, ny, npc.robeColor, npc.hairColor, false);
    }

    // Exclamation mark if quest/boss/minigame still active!
    const doneFlag = npc.setsFlag || npc.minigameWinFlag || npc.bossDefeatFlag;
    if (doneFlag && !save.flags[doneFlag]) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(nx + 6, ny - 9, 4, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(nx + 7, ny - 8, 2, 4);
    } else if (npc.healsParty) {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(nx + 6, ny - 6, 4, 2);
      ctx.fillRect(nx + 7, ny - 7, 2, 4);
    }
  }

  // Visible Roaming Blue Encounter Clouds!
  for (const cloud of state.clouds) {
    if (cloud.defeated) continue;
    const cx = (cloud.x - camTileX) * 16;
    const cy = (cloud.y - camTileY) * 16;
    if (cx < -16 || cx >= 160 || cy < -16 || cy >= 144) continue;
    const pulse = Math.floor(state.tick * 6) % 2;
    ctx.fillStyle = 'rgba(37, 99, 235, 0.75)';
    ctx.fillRect(cx + 2, cy + 4 + pulse, 12, 8);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx + 4, cy + 2 + pulse, 8, 8);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cx + 6, cy + 4 + pulse, 4, 3);
  }

  // Player Sprite (Harry — Custom Pixel-Art Sprite)
  const px = (save.x - camTileX) * 16;
  const py = (save.y - camTileY) * 16;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(px + 3, py + 13, 10, 2);
  const drewHarry = drawSpriteAsset(
    ctx,
    'harry',
    px - 2,
    py - 4,
    20,
    20,
    save.facing === 'left'
  );
  if (!drewHarry) {
    drawCharacterSprite(ctx, px, py, '#991b1b', '#111827', true);
  }

  // Subtle adjacent portal label when standing near `?`
  const nearPortal = map.portals.find(
    (p) => Math.abs(p.x - save.x) + Math.abs(p.y - save.y) <= 1
  );
  if (nearPortal && !state.dialogue) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(2, 131, 156, 12);
    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 6.5, false);
    ctx.fillText(`EXIT: ${nearPortal.label.slice(0, 23)}`, 6, 139);
  }

  // SELECT Location Banner
  if (state.showLocationBanner || state.bannerTimer > 0) {
    const ch = cart.chapters.find((c) => c.number === save.chapterNumber) ?? cart.chapters[0];
    drawGbcBox(ctx, 2, 2, 156, 38, cart.labelAccent);
    ctx.fillStyle = cart.labelAccent;
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText(`CH.${save.chapterNumber} • ${map.name.slice(0, 18)}`, 7, 11);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`${save.sickles}S`, 132, 11);
    ctx.fillStyle = '#e2e8f0';
    setCrispPixelFont(ctx, 6, false);
    drawWrappedPixelText(ctx, ch.objectiveSummary, 7, 20, 146, 8);
  }

  // Dialogue Box
  if (state.dialogue) {
    drawGbcBox(ctx, 3, 92, 154, 49, '#eab308');
    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText(state.dialogue.speaker.slice(0, 22), 8, 102);

    ctx.fillStyle = '#f8fafc';
    setCrispPixelFont(ctx, 6.5, false);
    const text = state.dialogue.pages[state.dialogue.pageIdx] ?? '';
    drawWrappedPixelText(ctx, text, 8, 112, 144, 8);

    if (Math.floor(state.tick * 4) % 2 === 0) {
      ctx.fillStyle = '#fde047';
      ctx.fillText('A>', 142, 137);
    }
  }
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  robeColor: string,
  hairColor: string,
  isHarry: boolean
): void {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 3, y + 13, 10, 2);
  // Robe body
  ctx.fillStyle = robeColor;
  ctx.fillRect(x + 4, y + 7, 8, 7);
  // Scarf accent for Harry
  if (isHarry) {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(x + 5, y + 7, 6, 2);
  }
  // Skin face
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 4, y + 3, 8, 4);
  // Hair
  ctx.fillStyle = hairColor;
  ctx.fillRect(x + 3, y + 1, 10, 3);
  // Glasses / eyes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 5, y + 4, 2, 2);
  ctx.fillRect(x + 9, y + 4, 2, 2);
  if (isHarry) {
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(x + 7, y + 4, 2, 1);
  }
}

function drawParchmentPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // Subtle dark drop shadow over the overworld
  ctx.fillStyle = 'rgba(12, 8, 5, 0.55)';
  ctx.fillRect(0, 0, 160, 144);

  // Aged parchment paper gradient
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#f5e7c6');
  grad.addColorStop(0.55, '#ebd6a7');
  grad.addColorStop(1, '#dec286');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Subtle weathered edge vignette
  ctx.fillStyle = 'rgba(120, 74, 30, 0.14)';
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.fillRect(x, y, 3, h);
  ctx.fillRect(x + w - 3, y, 3, h);

  // Faint parchment grain / ruled ledger lines
  ctx.fillStyle = 'rgba(139, 94, 43, 0.1)';
  for (let ly = y + 22; ly < y + h - 14; ly += 11) {
    ctx.fillRect(x + 6, ly, w - 12, 0.6);
  }

  // Ornate dark walnut & antique-gold double border
  ctx.strokeStyle = '#4a2c17';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.lineWidth = 1;

  // Brass corner flourishes
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(x + 2, y + 2, 3, 3);
  ctx.fillRect(x + w - 5, y + 2, 3, 3);
  ctx.fillRect(x + 2, y + h - 5, 3, 3);
  ctx.fillRect(x + w - 5, y + h - 5, 3, 3);
}

function renderPauseOverlay(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const { cart, save } = state;
  if (!save) return;

  drawParchmentPanel(ctx, 3, 3, 154, 138);

  const inkDark = '#26140c';
  const inkCrimson = '#8b1e24';
  const inkMuted = '#5c4033';
  const inkEmerald = '#14532d';
  const inkRoyal = '#1e3a8a';

  // Hogwarts Ribbon Bookmark Tabs
  const tabs: Array<{ id: PauseTab; label: string }> = [
    { id: 'status', label: 'STAT' },
    { id: 'items', label: 'ITEM' },
    { id: 'folios', label: 'FOLIO' },
    { id: 'save', label: 'SAVE' },
    { id: 'quit', label: 'EXIT' },
  ];

  tabs.forEach((t, idx) => {
    const tx = 7 + idx * 29.5;
    const active = state.pauseTab === t.id;
    ctx.fillStyle = active ? cart.cartridgeColor : '#d9c190';
    ctx.fillRect(tx, 6.5, 27.5, 11.5);
    ctx.strokeStyle = active ? '#4a2c17' : '#9a7b4f';
    ctx.strokeRect(tx + 0.5, 7, 26.5, 10.5);
    ctx.fillStyle = active ? '#fef3c7' : inkDark;
    setCrispPixelFont(ctx, 6.4, true);
    ctx.fillText(t.label, tx + 3, 14.5);
  });

  // Ink divider under tabs
  ctx.fillStyle = '#8b5e2b';
  ctx.fillRect(7, 19.5, 146, 1);

  if (state.pauseTab === 'status') {
    const memberId = save.activePartyIds[state.pauseMemberIdx % save.activePartyIds.length] ?? 'harry';
    const member = save.partyState[memberId];
    const spec = cart.partyMembers[memberId];
    const stats = computeMemberStats(cart, member, save.folioMagiCounts);

    // Hero parchment portrait on top-right
    const heroSprite: SpriteAssetKey =
      memberId === 'ron' ? 'ron' : memberId === 'hermione' ? 'hermione' : 'harry';
    ctx.fillStyle = 'rgba(139, 94, 43, 0.16)';
    ctx.fillRect(122, 23, 28, 28);
    ctx.strokeStyle = '#8b5e2b';
    ctx.strokeRect(122.5, 23.5, 27, 27);
    drawSpriteAsset(ctx, heroSprite, 123, 24, 26, 26, false);

    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText(`< ${spec.name.toUpperCase()} LV.${member.level} >`, 8, 30);
    ctx.fillStyle = inkEmerald;
    setCrispPixelFont(ctx, 6.4, true);
    ctx.fillText(`${save.sickles} Sickles`, 8, 39);

    ctx.fillStyle = inkDark;
    setCrispPixelFont(ctx, 6.4, true);
    ctx.fillText(`HP: ${member.hp}/${stats.maxHp}  MP: ${member.mp}/${stats.maxMp}`, 8, 49);
    ctx.fillText(`ATK:${stats.atk} DEF:${stats.def} SPD:${stats.spd} XP:${member.xp}/${xpForNextLevel(member.level)}`, 8, 58);

    const wandName = member.equipment.wand ? cart.items[member.equipment.wand]?.name : 'Basic Wand';
    const robeName = member.equipment.robe ? cart.items[member.equipment.robe]?.name : 'Plain Robe';
    const accName = member.equipment.accessory ? cart.items[member.equipment.accessory]?.name : 'None';
    ctx.fillStyle = inkRoyal;
    setCrispPixelFont(ctx, 6.3, true);
    ctx.fillText(`WAND: ${wandName}`, 8, 69);
    ctx.fillText(`ROBE: ${robeName}`, 8, 78);
    ctx.fillText(`GEAR: ${accName}`, 8, 87);

    if (save.activeGuestId) {
      const gSpec = cart.partyMembers[save.activeGuestId];
      ctx.fillStyle = inkEmerald;
      ctx.fillText(`GUEST: ${gSpec?.name ?? save.activeGuestId}`, 8, 96);
    }

    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 6.4, true);
    ctx.fillText('SPELLS LEARNED:', 8, 106);
    const spellEntries = Object.entries(save.learnedSpells);
    const spellText = spellEntries
      .map(([sid, tier]) => {
        const nm = cart.spells[sid]?.name.split(' ')[0] ?? sid;
        const tLbl = tier === 3 ? 'III' : tier === 2 ? 'II' : 'I';
        return `${nm}:${tLbl}`;
      })
      .join(' ');
    ctx.fillStyle = inkDark;
    setCrispPixelFont(ctx, 6.2, false);
    drawWrappedPixelText(ctx, spellText, 8, 114, 144, 8);
  } else if (state.pauseTab === 'items') {
    const cat = ITEM_CATEGORIES_ORDER[state.pauseItemCatIdx % ITEM_CATEGORIES_ORDER.length];
    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText(`CATEGORY: < ${cat.toUpperCase()} >`, 8, 29);

    const ownedItems = Object.entries(save.inventory)
      .filter(([id, qty]) => qty > 0 && cart.items[id] && (cat === 'All' || cart.items[id].category === cat))
      .map(([id, qty]) => ({ item: cart.items[id], qty }));

    if (ownedItems.length === 0) {
      ctx.fillStyle = inkMuted;
      setCrispPixelFont(ctx, 6.5, false);
      ctx.fillText('No items in this category.', 10, 52);
    } else {
      const start = Math.max(0, Math.min(ownedItems.length - 5, state.pauseCursor - 2));
      ownedItems.slice(start, start + 5).forEach((entry, i) => {
        const idx = start + i;
        const sel = idx === state.pauseCursor;
        const rowY = 41 + i * 13;
        if (sel) {
          ctx.fillStyle = 'rgba(139, 30, 36, 0.14)';
          ctx.fillRect(7, rowY - 8, 146, 11);
        }
        ctx.fillStyle = sel ? inkCrimson : inkDark;
        setCrispPixelFont(ctx, 6.5, sel);
        ctx.fillText(`${sel ? '▸' : ' '} ${entry.item.name.slice(0, 19)} x${entry.qty}`, 9, rowY);
      });
      const current = ownedItems[state.pauseCursor];
      if (current) {
        ctx.fillStyle = 'rgba(139, 94, 43, 0.16)';
        ctx.fillRect(7, 103, 146, 21);
        ctx.fillStyle = inkRoyal;
        setCrispPixelFont(ctx, 6.2, true);
        drawWrappedPixelText(ctx, current.item.description, 10, 111, 140, 8);
      }
    }
  } else if (state.pauseTab === 'folios') {
    const folioModes = ['FOLIO MAGI (CARDS)', 'FOLIO TRIPLICUS', 'FOLIO BRUTI'];
    const modeIdx = state.pauseFolioSubIdx % 3;
    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 6.6, true);
    ctx.fillText(`< ${folioModes[modeIdx]} >`, 8, 29);

    if (modeIdx === 0) {
      const sortedCards = [...cart.wizardCards].sort((a, b) => {
        const aOwned = (save.folioMagiCounts[a.id] ?? 0) > 0 ? 1 : 0;
        const bOwned = (save.folioMagiCounts[b.id] ?? 0) > 0 ? 1 : 0;
        if (aOwned !== bOwned) return bOwned - aOwned;
        return a.number - b.number;
      });
      const start = Math.max(0, Math.min(sortedCards.length - 5, state.pauseCursor - 2));
      sortedCards.slice(start, start + 5).forEach((card, i) => {
        const idx = start + i;
        const sel = idx === state.pauseCursor;
        const count = save.folioMagiCounts[card.id] ?? 0;
        const rowY = 41 + i * 13;
        if (sel) {
          ctx.fillStyle = 'rgba(139, 30, 36, 0.14)';
          ctx.fillRect(7, rowY - 8, 146, 11);
        }
        ctx.fillStyle =
          count === 0
            ? '#8c7457'
            : card.rarity === 'rare'
              ? '#9a3412'
              : card.rarity === 'uncommon'
                ? inkRoyal
                : inkDark;
        setCrispPixelFont(ctx, 6.4, sel || count > 0);
        const tag = card.rarity === 'rare' ? '[GOLD]' : card.rarity === 'uncommon' ? '[SLV]' : '[BRZ]';
        ctx.fillText(
          `${sel ? '▸' : ' '}#${card.number} ${count > 0 ? card.name.slice(0, 13) : '???'} ${tag}x${count}`,
          8,
          rowY
        );
      });
      const selCard = sortedCards[state.pauseCursor];
      if (selCard && (save.folioMagiCounts[selCard.id] ?? 0) > 0) {
        ctx.fillStyle = inkMuted;
        setCrispPixelFont(ctx, 6.1, false);
        drawWrappedPixelText(
          ctx,
          `${selCard.passiveDesc} — ${selCard.lore}`,
          8,
          109,
          144,
          8
        );
      }
    } else if (modeIdx === 1) {
      const start = Math.max(0, Math.min(cart.cardCombos.length - 5, state.pauseCursor - 2));
      cart.cardCombos.slice(start, start + 5).forEach((cb, i) => {
        const idx = start + i;
        const sel = idx === state.pauseCursor;
        const ready = canCastCardCombo(cb, save.folioMagiCounts);
        const rowY = 41 + i * 13;
        if (sel) {
          ctx.fillStyle = 'rgba(139, 30, 36, 0.14)';
          ctx.fillRect(7, rowY - 8, 146, 11);
        }
        ctx.fillStyle = ready ? inkEmerald : inkMuted;
        setCrispPixelFont(ctx, 6.4, sel || ready);
        ctx.fillText(
          `${sel ? '▸' : ' '}${cb.name.slice(0, 18)} ${ready ? '[READY]' : ''}`,
          8,
          rowY
        );
      });
      const selCb = cart.cardCombos[state.pauseCursor];
      if (selCb) {
        const reqNames = selCb.cardIds
          .map((cid) => cart.wizardCards.find((c) => c.id === cid)?.name.split(' ').pop() ?? cid)
          .join('+');
        ctx.fillStyle = inkCrimson;
        setCrispPixelFont(ctx, 6.1, true);
        ctx.fillText(`Cards: ${reqNames.slice(0, 25)}`, 8, 108);
        ctx.fillStyle = inkDark;
        setCrispPixelFont(ctx, 6.1, false);
        drawWrappedPixelText(ctx, selCb.description, 8, 117, 144, 8);
      }
    } else {
      const enemies = Object.values(cart.enemies);
      const start = Math.max(0, Math.min(enemies.length - 5, state.pauseCursor - 2));
      enemies.slice(start, start + 5).forEach((en, i) => {
        const idx = start + i;
        const sel = idx === state.pauseCursor;
        const scanned = save.folioBrutiScanned.includes(en.id);
        const rowY = 41 + i * 13;
        if (sel) {
          ctx.fillStyle = 'rgba(139, 30, 36, 0.14)';
          ctx.fillRect(7, rowY - 8, 146, 11);
        }
        ctx.fillStyle = scanned ? (en.isBoss ? inkCrimson : inkDark) : '#8c7457';
        setCrispPixelFont(ctx, 6.4, sel || scanned);
        ctx.fillText(
          `${sel ? '▸' : ' '}${scanned ? `${en.name.slice(0, 17)} ${en.maxHp}HP` : '??? (Cast Informous)'}`,
          8,
          rowY
        );
      });
      const selEn = enemies[state.pauseCursor];
      if (selEn && save.folioBrutiScanned.includes(selEn.id)) {
        ctx.fillStyle = inkEmerald;
        setCrispPixelFont(ctx, 6.1, true);
        ctx.fillText(`Weak: ${selEn.weaknesses.join(', ')}`, 8, 109);
        ctx.fillStyle = inkDark;
        setCrispPixelFont(ctx, 6.1, false);
        drawWrappedPixelText(ctx, selEn.lore, 8, 118, 144, 8);
      }
    }
  } else if (state.pauseTab === 'save') {
    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText('SEAL PROGRESS TO SRAM:', 8, 30);

    for (let i = 0; i < 3; i++) {
      const sel = state.pauseCursor === i;
      const existing = state.sram.slots[i];
      const y = 38 + i * 22;
      ctx.fillStyle = sel ? '#e3c78f' : '#efe0bc';
      ctx.fillRect(8, y, 144, 19);
      ctx.strokeStyle = sel ? inkCrimson : '#9a7b4f';
      ctx.strokeRect(8.5, y + 0.5, 143, 18);
      ctx.fillStyle = sel ? inkCrimson : inkDark;
      setCrispPixelFont(ctx, 6.5, sel);
      ctx.fillText(
        existing
          ? `${sel ? '▸' : ' '} SLOT ${i + 1}: ${existing.playerName} Ch.${existing.chapterNumber}`
          : `${sel ? '▸' : ' '} SLOT ${i + 1}: EMPTY`,
        12,
        y + 12
      );
    }
  } else {
    ctx.fillStyle = inkCrimson;
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText('RETURN TO CARTRIDGE TITLE?', 14, 52);
    ctx.fillStyle = inkDark;
    setCrispPixelFont(ctx, 6.5, false);
    ctx.fillText('Press A to return to Title Menu', 14, 68);
    ctx.fillStyle = inkMuted;
    ctx.fillText('(Remember to SAVE first!)', 14, 80);
  }

  if (state.pauseStatusMsg) {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(7, 126, 146, 11);
    ctx.fillStyle = '#fef3c7';
    setCrispPixelFont(ctx, 6.2, true);
    ctx.fillText(state.pauseStatusMsg.slice(0, 26), 10, 134);
  } else {
    ctx.fillStyle = inkMuted;
    setCrispPixelFont(ctx, 6, true);
    ctx.fillText('SEL:NEXT TAB   B/START:RESUME', 16, 136);
  }
}

function renderCombatScreen(ctx: CanvasRenderingContext2D, state: EngineViewState): void {
  const { cart, save, combat } = state;
  if (!save || !combat) return;

  // Custom GBC/16-bit Pixel-Art Battle Arena Backdrop (0..74)
  const arenaKey = combat.isBossBattle ? 'battle_bg_boss' : 'battle_bg_normal';
  const drewArena = drawSceneImageCover(ctx, arenaKey, 0, 0, 160, 74);
  if (!drewArena) {
    ctx.fillStyle = combat.isBossBattle ? '#1e1028' : '#111c30';
    ctx.fillRect(0, 0, 160, 74);
    ctx.fillStyle = combat.isBossBattle ? '#311940' : '#1e293b';
    ctx.fillRect(0, 52, 160, 22);
  }
  // Subtle dark scrim so party & enemy sprites + HP labels pop with high contrast
  const scrim = ctx.createLinearGradient(0, 0, 0, 74);
  scrim.addColorStop(0, 'rgba(6, 9, 18, 0.42)');
  scrim.addColorStop(0.55, 'rgba(6, 9, 18, 0.18)');
  scrim.addColorStop(1, 'rgba(6, 9, 18, 0.55)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 160, 74);

  // Party Sprites on the left stone floor (prominent foreground placement!)
  const partyCount = save.activePartyIds.length;
  save.activePartyIds.forEach((pid, idx) => {
    const spec = cart.partyMembers[pid];
    const mem = save.partyState[pid];
    const activeTurn = combat.phase === 'command' && combat.activeActorIdx === idx;
    const bob = Math.floor(state.tick * 3 + idx) % 2;
    const size = partyCount === 1 ? 34 : partyCount === 2 ? 28 : 24;
    const baseBx = partyCount === 1 ? 14 : 8 + idx * 14;
    const baseBy = partyCount === 1 ? 34 : partyCount === 2 ? 32 + idx * 12 : 28 + idx * 11;
    const bx = baseBx + (activeTurn ? 4 : 0);
    const by = baseBy + (activeTurn ? -bob : 0);

    // Ground shadow + active turn golden highlight under feet
    ctx.fillStyle = activeTurn ? 'rgba(253, 224, 71, 0.35)' : 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(bx + size * 0.5, by + size - 2, size * 0.38, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mem.hp > 0) {
      const heroKey: SpriteAssetKey =
        pid === 'ron' ? 'ron' : pid === 'hermione' ? 'hermione' : 'harry';
      const drewHero = drawSpriteAsset(ctx, heroKey, bx, by, size, size, false);
      if (!drewHero) {
        drawCharacterSprite(ctx, bx + 4, by + 6, spec.robeColor, spec.hairColor, pid === 'harry');
      }
      if (activeTurn) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(bx + size * 0.5 - 2, by - 4, 4, 2);
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + 4, by + size - 8, size - 8, 5);
    }
  });

  if (save.activeGuestId) {
    const gSpec = cart.partyMembers[save.activeGuestId];
    if (gSpec) {
      const gKey: SpriteAssetKey =
        save.activeGuestId === 'fawkes'
          ? 'fawkes'
          : save.activeGuestId === 'lockhart'
            ? 'lockhart'
            : 'hagrid';
      const drewGuest = drawSpriteAsset(ctx, gKey, 36, 12, 24, 24, false);
      if (!drewGuest) {
        drawCharacterSprite(ctx, 36, 14, gSpec.robeColor, gSpec.hairColor, false);
      }
    }
  }

  // Enemy Sprites & HP Bars on the right stone floor
  const enemyCount = combat.enemies.length;
  combat.enemies.forEach((en, idx) => {
    if (en.hp <= 0) return;
    const isBoss = Boolean(en.spec.isBoss);
    const sz = isBoss ? 42 : enemyCount === 1 ? 36 : 30;
    const ex = enemyCount === 1 ? (isBoss ? 104 : 108) : 82 + idx * 40;
    const ey = enemyCount === 1 ? (isBoss ? 22 : 28) : 28 + (idx % 2) * 8;
    const bob = Math.floor(state.tick * 3 + idx) % 2;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(ex + sz * 0.5, ey + sz - 2, sz * 0.42, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteKey = en.spec.spriteType as SpriteAssetKey;
    const drewEnemy = drawSpriteAsset(ctx, spriteKey, ex, ey - bob, sz, sz, false);
    if (!drewEnemy) {
      drawEnemyPixelSprite(ctx, ex + 2, ey + 2, en.spec, state.tick);
    }

    // Target cursor arrow above selected enemy
    if (idx === combat.targetCursor && (combat.phase === 'command' || combat.phase === 'submenu')) {
      setCrispPixelFont(ctx, 7, true);
      ctx.fillStyle = '#fde047';
      ctx.fillText('▼', ex + sz * 0.5 - 3, ey - 10);
    }

    // HP bar cleanly below enemy feet
    const barW = Math.min(34, sz);
    const barX = Math.round(ex + (sz - barW) / 2);
    const barY = Math.min(66, ey + sz - 1);
    const pct = Math.max(0, en.hp / en.maxHp);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(barX - 1, barY, barW + 2, 5);
    ctx.fillStyle = pct > 0.45 ? '#4ade80' : pct > 0.2 ? '#facc15' : '#ef4444';
    ctx.fillRect(barX, barY + 1, Math.round(barW * pct), 3);

    // High-contrast full-word nameplate pill (auto-sized to text, never clips!)
    const displayName =
      en.spec.name.length > 14 && enemyCount > 1
        ? en.spec.name.split(' ').slice(-2).join(' ')
        : en.spec.name;
    setCrispPixelFont(ctx, 5.8, true);
    const tw = Math.ceil(ctx.measureText(displayName).width) + 6;
    const pillX = Math.max(50, Math.min(158 - tw, Math.round(ex + sz * 0.5 - tw / 2)));
    const pillY = Math.max(2, ey - 10);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.fillRect(pillX, pillY, tw, 9);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(displayName, pillX + 3, pillY + 7);

    if (save.folioBrutiScanned.includes(en.spec.id)) {
      ctx.fillStyle = '#93c5fd';
      setCrispPixelFont(ctx, 5.8, true);
      ctx.fillText(`${en.hp}/${en.maxHp}`, barX, barY - 2);
    }
  });

  // Party HP / MP Mini Strip & Lower Combat Backdrop (y: 73..144)
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 73, 160, 71);
  save.activePartyIds.forEach((pid, idx) => {
    const mem = save.partyState[pid];
    const stats = computeMemberStats(cart, mem, save.folioMagiCounts);
    const sx = 4 + idx * 52;
    const isTurn = combat.activeActorIdx === idx && combat.phase !== 'log';
    ctx.fillStyle = isTurn ? '#fde047' : mem.hp > 0 ? '#f8fafc' : '#ef4444';
    setCrispPixelFont(ctx, 6, true);
    ctx.fillText(`${pid[0].toUpperCase()} ${mem.hp}/${stats.maxHp} ${mem.mp}M`, sx, 83);
  });

  // Effect Flash / Floating Damage
  if (combat.effectFlash && combat.effectFlash.timer > 0) {
    ctx.fillStyle = combat.effectFlash.color;
    ctx.fillRect(combat.effectFlash.x - 10, combat.effectFlash.y - 8, 22, 16);
    ctx.fillStyle = '#ffffff';
    setCrispPixelFont(ctx, 8, true);
    ctx.fillText(combat.effectFlash.label, Math.max(50, combat.effectFlash.x - 16), combat.effectFlash.y - 10);
  }

  // Bottom Command / Submenu / Log Box (y: 88..144)
  drawGbcBox(ctx, 2, 89, 156, 53, cart.labelAccent);

  if (combat.phase === 'log' || combat.phase === 'victory' || combat.phase === 'defeat') {
    const msg = combat.logQueue[0] ?? '';
    ctx.fillStyle =
      combat.phase === 'victory' ? '#4ade80' : combat.phase === 'defeat' ? '#fca5a5' : '#f8fafc';
    setCrispPixelFont(ctx, 6.6, false);
    drawWrappedPixelText(ctx, msg, 8, 102, 144, 9);
    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 6.4, true);
    ctx.fillText('A: CONTINUE', 96, 137);
    return;
  }

  const actorId = save.activePartyIds[combat.activeActorIdx] ?? 'harry';
  const actorName = cart.partyMembers[actorId]?.name ?? 'Harry';
  const basiliskRule = combat.enemies.some((e) => e.hp > 0 && e.spec.specialRule === 'basilisk_no_spells');

  if (combat.phase === 'command') {
    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 6.6, true);
    ctx.fillText(`${actorName.toUpperCase()}'S TURN:`, 8, 99);

    const specialLabel =
      actorId === 'harry'
        ? 'Card Combos'
        : actorId === 'ron'
          ? 'Scabbers'
          : 'Lectures';
    const firstLabel = actorId === 'harry' && basiliskRule ? 'Sword Strike' : 'Spells';
    const cmds = [firstLabel, specialLabel, 'Items', 'Flee'];

    cmds.forEach((lbl, idx) => {
      const cx = idx % 2 === 0 ? 10 : 88;
      const cy = idx < 2 ? 114 : 129;
      const sel = combat.cmdCursor === idx;
      ctx.fillStyle = sel ? '#4ade80' : '#f8fafc';
      setCrispPixelFont(ctx, 7, true);
      ctx.fillText(`${sel ? '>' : ' '}${lbl}`, cx, cy);
    });
  } else if (combat.phase === 'submenu') {
    if (combat.subMode === 'spells') {
      const spellIds = Object.keys(save.learnedSpells);
      const start = Math.max(0, Math.min(spellIds.length - 3, combat.subCursor - 1));
      ctx.fillStyle = '#93c5fd';
      setCrispPixelFont(ctx, 6, true);
      ctx.fillText('L/R: UNO/DUO/TRIA   B: BACK', 8, 98);

      spellIds.slice(start, start + 3).forEach((sid, i) => {
        const idx = start + i;
        const sel = idx === combat.subCursor;
        const maxTier = save.learnedSpells[sid] ?? 1;
        const tier = sel ? Math.min(maxTier, combat.selectedSpellTier) : maxTier;
        const sp = cart.spells[sid];
        const mp = sp?.mpCosts[(tier as 1 | 2 | 3) - 1] ?? 0;
        const tierTag = tier === 3 ? 'Tria' : tier === 2 ? 'Duo' : 'Uno';
        ctx.fillStyle = sel ? '#fde047' : '#f8fafc';
        setCrispPixelFont(ctx, 6.5, true);
        ctx.fillText(
          `${sel ? '>' : ' '}${sp?.name.slice(0, 14)} ${tierTag} (${mp}M)`,
          8,
          110 + i * 11
        );
      });
    } else if (combat.subMode === 'special') {
      if (actorId === 'harry') {
        const start = Math.max(0, Math.min(cart.cardCombos.length - 3, combat.subCursor - 1));
        ctx.fillStyle = '#fde047';
        setCrispPixelFont(ctx, 6, true);
        ctx.fillText('FOLIO TRIPLICUS (GOLD KEPT!)', 8, 98);
        cart.cardCombos.slice(start, start + 3).forEach((cb, i) => {
          const idx = start + i;
          const sel = idx === combat.subCursor;
          const ready = canCastCardCombo(cb, save.folioMagiCounts);
          ctx.fillStyle = !ready ? '#64748b' : sel ? '#4ade80' : '#f8fafc';
          setCrispPixelFont(ctx, 6.5, true);
          ctx.fillText(
            `${sel ? '>' : ' '}${cb.name.slice(0, 17)} ${ready ? 'OK' : '--'}`,
            8,
            110 + i * 11
          );
        });
      } else {
        const list = actorId === 'ron' ? cart.ronAbilities : cart.hermioneAbilities;
        const start = Math.max(0, Math.min(list.length - 3, combat.subCursor - 1));
        ctx.fillStyle = '#fde047';
        setCrispPixelFont(ctx, 6, true);
        ctx.fillText(actorId === 'ron' ? 'SCABBERS ATTACKS:' : 'LECTURE SKILLS:', 8, 98);
        list.slice(start, start + 3).forEach((ab, i) => {
          const idx = start + i;
          const sel = idx === combat.subCursor;
          ctx.fillStyle = sel ? '#4ade80' : '#f8fafc';
          setCrispPixelFont(ctx, 6.5, true);
          ctx.fillText(`${sel ? '>' : ' '}${ab.name.slice(0, 18)} (${ab.mpCost}M)`, 8, 110 + i * 11);
        });
      }
    } else if (combat.subMode === 'items') {
      const battleItems = Object.entries(save.inventory)
        .filter(([id, q]) => q > 0 && cart.items[id] && (cart.items[id].healHp || cart.items[id].healMp))
        .map(([id, qty]) => ({ item: cart.items[id], qty }));
      ctx.fillStyle = '#93c5fd';
      setCrispPixelFont(ctx, 6, true);
      ctx.fillText('USE BATTLE ITEM (B: BACK)', 8, 98);
      if (battleItems.length === 0) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('No healing items left!', 10, 114);
      } else {
        const start = Math.max(0, Math.min(battleItems.length - 3, combat.subCursor - 1));
        battleItems.slice(start, start + 3).forEach((entry, i) => {
          const idx = start + i;
          const sel = idx === combat.subCursor;
          ctx.fillStyle = sel ? '#fde047' : '#f8fafc';
          setCrispPixelFont(ctx, 6.5, true);
          ctx.fillText(`${sel ? '>' : ' '}${entry.item.name.slice(0, 18)} x${entry.qty}`, 8, 110 + i * 11);
        });
      }
    }
  }
}

function drawEnemyPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spec: EnemySpec,
  tick: number
): void {
  const bob = Math.floor(tick * 3) % 2;
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x + 2, y + 24, 24, 3);

  const outline = '#090d16';

  if (spec.spriteType === 'basilisk') {
    // Coiled giant serpent with dark outline, scales, yellow eye, and fangs
    ctx.fillStyle = outline;
    ctx.fillRect(x + 1, y + 13, 28, 12);
    ctx.fillRect(x + 7, y + 3 + bob, 16, 16);
    ctx.fillRect(x + 3, y - 1 + bob, 18, 10);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + 2, y + 14, 26, 10);
    ctx.fillRect(x + 8, y + 4 + bob, 14, 14);
    ctx.fillRect(x + 4, y + bob, 16, 8);
    // Belly scale highlights
    ctx.fillStyle = '#86efac';
    ctx.fillRect(x + 5, y + 17, 20, 4);
    ctx.fillRect(x + 11, y + 9 + bob, 8, 5);
    // Fierce yellow eyes + white fangs
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + 6, y + 2 + bob, 4, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 7, y + 3 + bob, 1, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y + 8 + bob, 2, 4);
    ctx.fillRect(x + 11, y + 8 + bob, 2, 4);
  } else if (spec.spriteType === 'troll') {
    ctx.fillStyle = outline;
    ctx.fillRect(x + 3, y + 3 + bob, 22, 23);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + 4, y + 4 + bob, 20, 21);
    // Loincloth & shoulders
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 5, y + 18 + bob, 18, 5);
    // Heavy wooden club
    ctx.fillStyle = outline;
    ctx.fillRect(x + 21, y + 1 + bob, 8, 19);
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + 22, y + 2 + bob, 6, 17);
    // Glowing eyes & tusks
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 8, y + 8 + bob, 3, 2);
    ctx.fillRect(x + 15, y + 8 + bob, 3, 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 9, y + 13 + bob, 2, 3);
    ctx.fillRect(x + 15, y + 13 + bob, 2, 3);
  } else if (spec.spriteType === 'aragog' || spec.spriteType === 'spider') {
    // 8-legged Acromantula / spider
    ctx.fillStyle = outline;
    ctx.fillRect(x + 5, y + 7 + bob, 18, 14);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + 6, y + 8 + bob, 16, 12);
    // Animated legs on both sides
    for (let l = 0; l < 3; l++) {
      const lift = (l + bob) % 2;
      ctx.fillStyle = outline;
      ctx.fillRect(x + 1, y + 9 + l * 4 - lift, 5, 3);
      ctx.fillRect(x + 22, y + 9 + l * 4 + lift, 5, 3);
      ctx.fillStyle = spec.primaryColor;
      ctx.fillRect(x + 2, y + 10 + l * 4 - lift, 4, 2);
      ctx.fillRect(x + 22, y + 10 + l * 4 + lift, 4, 2);
    }
    // Glowing eyes & pincers
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + 8, y + 11 + bob, 3, 3);
    ctx.fillRect(x + 17, y + 11 + bob, 3, 3);
    ctx.fillRect(x + 12, y + 10 + bob, 2, 2);
    ctx.fillRect(x + 14, y + 10 + bob, 2, 2);
  } else if (spec.spriteType === 'quirrell' || spec.spriteType === 'wizard_duelist' || spec.spriteType === 'lockhart') {
    // Dark-outlined robed wizard boss/duelist with wand
    ctx.fillStyle = outline;
    ctx.fillRect(x + 7, y + 2 + bob, 14, 23);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + 8, y + 10 + bob, 12, 14);
    // Head & turban/hair
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x + 9, y + 5 + bob, 10, 5);
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + 8, y + 2 + bob, 12, 4);
    // Eyes & raised wand
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 10, y + 7 + bob, 2, 2);
    ctx.fillRect(x + 15, y + 7 + bob, 2, 2);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 2, y + 12 + bob, 6, 2);
  } else if (spec.spriteType === 'pixie' || spec.spriteType === 'wraith') {
    // Winged / floating magical creature
    ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.fillRect(x + 2, y + 6 - bob, 7, 6);
    ctx.fillRect(x + 19, y + 6 - bob, 7, 6);
    ctx.fillStyle = outline;
    ctx.fillRect(x + 8, y + 5 + bob, 12, 16);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + 9, y + 6 + bob, 10, 14);
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + 11, y + 9 + bob, 2, 2);
    ctx.fillRect(x + 15, y + 9 + bob, 2, 2);
  } else {
    // Detailed creature/boss sprite with dark outline, shading, horns/ears, and glowing eyes
    const sz = spec.isBoss ? 22 : 16;
    const ox = spec.isBoss ? 3 : 6;
    ctx.fillStyle = outline;
    ctx.fillRect(x + ox - 1, y + 3 + bob, sz + 2, sz + 2);
    ctx.fillStyle = spec.primaryColor;
    ctx.fillRect(x + ox, y + 4 + bob, sz, sz);
    // Top highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + ox + 1, y + 5 + bob, sz - 2, 3);
    // Ears / horns
    ctx.fillStyle = spec.secondaryColor;
    ctx.fillRect(x + ox, y + 1 + bob, 4, 3);
    ctx.fillRect(x + ox + sz - 4, y + 1 + bob, 4, 3);
    // Eyes & maw
    ctx.fillRect(x + ox + 3, y + 9 + bob, 4, 3);
    ctx.fillRect(x + ox + sz - 7, y + 9 + bob, 4, 3);
    ctx.fillStyle = outline;
    ctx.fillRect(x + ox + 4, y + 15 + bob, sz - 8, 3);
  }
}

function drawGbcBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor: string
): void {
  ctx.fillStyle = 'rgba(11, 16, 30, 0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borderColor;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}
