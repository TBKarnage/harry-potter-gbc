import privetOwlsUrl from '../assets/scenes/privet_owls.webp';
import hogwartsExpressUrl from '../assets/scenes/hogwarts_express.webp';
import hogwartsNightUrl from '../assets/scenes/hogwarts_night.webp';
import dobbyBedroomUrl from '../assets/scenes/dobby_bedroom.webp';
import flyingCarUrl from '../assets/scenes/flying_car.webp';
import chamberSerpentUrl from '../assets/scenes/chamber_serpent.webp';
import battleBgNormalUrl from '../assets/scenes/battle_bg_normal.webp';
import battleBgBossUrl from '../assets/scenes/battle_bg_boss.webp';
import book01LabelUrl from '../assets/book_01_label.webp';
import book02LabelUrl from '../assets/book_02_label.webp';

// Custom 16-bit/GBC pixel-art character, hero, guest, NPC, mob, and boss sprites
import harrySpriteUrl from '../assets/sprites/harry.webp';
import ronSpriteUrl from '../assets/sprites/ron.webp';
import hermioneSpriteUrl from '../assets/sprites/hermione.webp';
import hagridSpriteUrl from '../assets/sprites/hagrid.webp';
import fawkesSpriteUrl from '../assets/sprites/fawkes.webp';
import npcWizardSpriteUrl from '../assets/sprites/npc_wizard.webp';
import npcWitchSpriteUrl from '../assets/sprites/npc_witch.webp';
import ratSpriteUrl from '../assets/sprites/rat.webp';
import gnomeSpriteUrl from '../assets/sprites/gnome.webp';
import crabSpriteUrl from '../assets/sprites/crab.webp';
import pixieSpriteUrl from '../assets/sprites/pixie.webp';
import spiderSpriteUrl from '../assets/sprites/spider.webp';
import armorSpriteUrl from '../assets/sprites/armor.webp';
import plantSpriteUrl from '../assets/sprites/plant.webp';
import wraithSpriteUrl from '../assets/sprites/wraith.webp';
import trollSpriteUrl from '../assets/sprites/troll.webp';
import snareSpriteUrl from '../assets/sprites/snare.webp';
import queenSpriteUrl from '../assets/sprites/queen.webp';
import quirrellSpriteUrl from '../assets/sprites/quirrell.webp';
import basiliskSpriteUrl from '../assets/sprites/basilisk.webp';
import aragogSpriteUrl from '../assets/sprites/aragog.webp';
import willowSpriteUrl from '../assets/sprites/willow.webp';
import wizardDuelistSpriteUrl from '../assets/sprites/wizard_duelist.webp';
import lockhartSpriteUrl from '../assets/sprites/lockhart.webp';

export type SceneAssetKey =
  | 'privet_owls'
  | 'hogwarts_express'
  | 'hogwarts_night'
  | 'dobby_bedroom'
  | 'flying_car'
  | 'chamber_serpent'
  | 'battle_bg_normal'
  | 'battle_bg_boss'
  | 'book_01_label'
  | 'book_02_label';

export type SpriteAssetKey =
  | 'harry'
  | 'ron'
  | 'hermione'
  | 'hagrid'
  | 'fawkes'
  | 'npc_wizard'
  | 'npc_witch'
  | 'rat'
  | 'gnome'
  | 'crab'
  | 'pixie'
  | 'spider'
  | 'armor'
  | 'plant'
  | 'wraith'
  | 'troll'
  | 'snare'
  | 'queen'
  | 'quirrell'
  | 'basilisk'
  | 'aragog'
  | 'willow'
  | 'wizard_duelist'
  | 'lockhart';

type AnyAssetKey = SceneAssetKey | SpriteAssetKey;

const ASSET_URLS: Record<AnyAssetKey, string> = {
  privet_owls: privetOwlsUrl,
  hogwarts_express: hogwartsExpressUrl,
  hogwarts_night: hogwartsNightUrl,
  dobby_bedroom: dobbyBedroomUrl,
  flying_car: flyingCarUrl,
  chamber_serpent: chamberSerpentUrl,
  battle_bg_normal: battleBgNormalUrl,
  battle_bg_boss: battleBgBossUrl,
  book_01_label: book01LabelUrl,
  book_02_label: book02LabelUrl,
  harry: harrySpriteUrl,
  ron: ronSpriteUrl,
  hermione: hermioneSpriteUrl,
  hagrid: hagridSpriteUrl,
  fawkes: fawkesSpriteUrl,
  npc_wizard: npcWizardSpriteUrl,
  npc_witch: npcWitchSpriteUrl,
  rat: ratSpriteUrl,
  gnome: gnomeSpriteUrl,
  crab: crabSpriteUrl,
  pixie: pixieSpriteUrl,
  spider: spiderSpriteUrl,
  armor: armorSpriteUrl,
  plant: plantSpriteUrl,
  wraith: wraithSpriteUrl,
  troll: trollSpriteUrl,
  snare: snareSpriteUrl,
  queen: queenSpriteUrl,
  quirrell: quirrellSpriteUrl,
  basilisk: basiliskSpriteUrl,
  aragog: aragogSpriteUrl,
  willow: willowSpriteUrl,
  wizard_duelist: wizardDuelistSpriteUrl,
  lockhart: lockhartSpriteUrl,
};

const imageCache: Partial<Record<AnyAssetKey, HTMLImageElement>> = {};

function ensurePreloaded(key: AnyAssetKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = imageCache[key];
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = ASSET_URLS[key];
    imageCache[key] = img;
  }
  return img;
}

// Preload all scene and character/enemy sprite assets immediately
if (typeof Image !== 'undefined') {
  (Object.keys(ASSET_URLS) as AnyAssetKey[]).forEach((key) => {
    ensurePreloaded(key);
  });
}

export function getLoadedAssetImage(key: AnyAssetKey): HTMLImageElement | null {
  const img = ensurePreloaded(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

/**
 * Draws a scene image with "cover" aspect-ratio cropping into the target logical rectangle.
 */
export function drawSceneImageCover(
  ctx: CanvasRenderingContext2D,
  key: SceneAssetKey,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): boolean {
  const img = getLoadedAssetImage(key);
  if (!img) return false;

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const targetRatio = dw / dh;
  const imgRatio = iw / ih;

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.imageSmoothingEnabled = prevSmooth;
  return true;
}

/**
 * Draws a transparent custom pixel-art character or enemy sprite cleanly into the target rectangle.
 */
export function drawSpriteAsset(
  ctx: CanvasRenderingContext2D,
  key: SpriteAssetKey,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  flipX = false
): boolean {
  const img = getLoadedAssetImage(key);
  if (!img) return false;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (flipX) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, dw, dh);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();
  return true;
}

/**
 * Resolves the best custom pixel-art sprite for an overworld NPC by ID or name.
 */
export function resolveNpcSpriteKey(id: string, name: string): SpriteAssetKey {
  const s = `${id} ${name}`.toLowerCase();
  if (s.includes('hagrid')) return 'hagrid';
  if (s.includes('ron') || s.includes('fred') || s.includes('george') || s.includes('percy') || s.includes('arthur'))
    return 'ron';
  if (s.includes('hermione')) return 'hermione';
  if (s.includes('lockhart')) return 'lockhart';
  if (s.includes('draco') || s.includes('malfoy') || s.includes('crabbe') || s.includes('goyle'))
    return 'wizard_duelist';
  if (s.includes('quirrell')) return 'quirrell';
  if (s.includes('troll')) return 'troll';
  if (s.includes('basilisk')) return 'basilisk';
  if (s.includes('aragog')) return 'aragog';
  if (s.includes('willow')) return 'willow';
  if (s.includes('fawkes')) return 'fawkes';
  if (s.includes('snare')) return 'snare';
  if (s.includes('queen')) return 'queen';
  if (s.includes('wraith')) return 'wraith';
  if (
    s.includes('mcgonagall') ||
    s.includes('pomfrey') ||
    s.includes('sprout') ||
    s.includes('hooch') ||
    s.includes('molly') ||
    s.includes('ginny') ||
    s.includes('myrtle') ||
    s.includes('witch') ||
    s.includes('madam') ||
    s.includes('mrs')
  ) {
    return 'npc_witch';
  }
  return 'npc_wizard';
}
