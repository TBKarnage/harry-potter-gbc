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

// Custom 16-bit/GBC pixel-art character, hero, guest, NPC, mob, boss, and prop sprites (40 total!)
import harrySpriteUrl from '../assets/sprites/harry.webp';
import ronSpriteUrl from '../assets/sprites/ron.webp';
import hermioneSpriteUrl from '../assets/sprites/hermione.webp';
import hagridSpriteUrl from '../assets/sprites/hagrid.webp';
import fawkesSpriteUrl from '../assets/sprites/fawkes.webp';
import npcWizardSpriteUrl from '../assets/sprites/npc_wizard.webp';
import npcWitchSpriteUrl from '../assets/sprites/npc_witch.webp';
import vernonSpriteUrl from '../assets/sprites/vernon.webp';
import ollivanderSpriteUrl from '../assets/sprites/ollivander.webp';
import eeylopsSpriteUrl from '../assets/sprites/eeylops.webp';
import tomInnkeeperSpriteUrl from '../assets/sprites/tom_innkeeper.webp';
import griphookSpriteUrl from '../assets/sprites/griphook.webp';
import flitwickSpriteUrl from '../assets/sprites/flitwick.webp';
import peevesSpriteUrl from '../assets/sprites/peeves.webp';
import filchSpriteUrl from '../assets/sprites/filch.webp';
import quidditchPlayerSpriteUrl from '../assets/sprites/quidditch_player.webp';
import firenzeSpriteUrl from '../assets/sprites/firenze.webp';
import dobbySpriteUrl from '../assets/sprites/dobby.webp';
import ghoulSpriteUrl from '../assets/sprites/ghoul.webp';
import fluffySpriteUrl from '../assets/sprites/fluffy.webp';
import flamelTomeSpriteUrl from '../assets/sprites/flamel_tome.webp';
import wingedKeysSpriteUrl from '../assets/sprites/winged_keys.webp';
import fordAngliaSpriteUrl from '../assets/sprites/ford_anglia.webp';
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
  | 'vernon'
  | 'ollivander'
  | 'eeylops'
  | 'tom_innkeeper'
  | 'griphook'
  | 'flitwick'
  | 'peeves'
  | 'filch'
  | 'quidditch_player'
  | 'firenze'
  | 'dobby'
  | 'ghoul'
  | 'fluffy'
  | 'flamel_tome'
  | 'winged_keys'
  | 'ford_anglia'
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
  vernon: vernonSpriteUrl,
  ollivander: ollivanderSpriteUrl,
  eeylops: eeylopsSpriteUrl,
  tom_innkeeper: tomInnkeeperSpriteUrl,
  griphook: griphookSpriteUrl,
  flitwick: flitwickSpriteUrl,
  peeves: peevesSpriteUrl,
  filch: filchSpriteUrl,
  quidditch_player: quidditchPlayerSpriteUrl,
  firenze: firenzeSpriteUrl,
  dobby: dobbySpriteUrl,
  ghoul: ghoulSpriteUrl,
  fluffy: fluffySpriteUrl,
  flamel_tome: flamelTomeSpriteUrl,
  winged_keys: wingedKeysSpriteUrl,
  ford_anglia: fordAngliaSpriteUrl,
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
 * Maps every single Book 1 & Book 2 NPC directly to its dedicated custom pixel-art sprite.
 */
export function resolveNpcSpriteKey(id: string, name: string): SpriteAssetKey {
  const s = `${id} ${name}`.toLowerCase();
  if (s.includes('vernon')) return 'vernon';
  if (s.includes('ollivander')) return 'ollivander';
  if (s.includes('eeylops')) return 'eeylops';
  if (s.includes('tom_innkeeper') || s.includes('leaky cauldron')) return 'tom_innkeeper';
  if (s.includes('griphook')) return 'griphook';
  if (s.includes('flitwick')) return 'flitwick';
  if (s.includes('peeves')) return 'peeves';
  if (s.includes('filch')) return 'filch';
  if (s.includes('oliver') || s.includes('wood') || s.includes('katie') || s.includes('bell'))
    return 'quidditch_player';
  if (s.includes('firenze') || s.includes('centaur')) return 'firenze';
  if (s.includes('dobby')) return 'dobby';
  if (s.includes('ghoul')) return 'ghoul';
  if (s.includes('fluffy')) return 'fluffy';
  if (s.includes('flamel') || s.includes('restricted') || s.includes('ccc_chest') || s.includes('challenge chest'))
    return 'flamel_tome';
  if (s.includes('winged_keys') || s.includes('broom & keys')) return 'winged_keys';
  if (s.includes('anglia')) return 'ford_anglia';
  if (s.includes('garden_patch') || s.includes('gnome')) return 'gnome';
  if (s.includes('pixie')) return 'pixie';
  if (s.includes('hagrid')) return 'hagrid';
  if (s.includes('hermione')) return 'hermione';
  if (s.includes('lockhart')) return 'lockhart';
  if (s.includes('ron') || s.includes('fred') || s.includes('george') || s.includes('percy'))
    return 'ron';
  if (s.includes('draco') || s.includes('malfoy') || s.includes('crabbe') || s.includes('goyle') || s.includes('slytherin guard'))
    return 'wizard_duelist';
  if (s.includes('quirrell')) return 'quirrell';
  if (s.includes('troll')) return 'troll';
  if (s.includes('basilisk')) return 'basilisk';
  if (s.includes('aragog')) return 'aragog';
  if (s.includes('willow')) return 'willow';
  if (s.includes('fawkes') || s.includes('sorting_hat')) return 'fawkes';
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
