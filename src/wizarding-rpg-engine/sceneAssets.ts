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

const ASSET_URLS: Record<SceneAssetKey, string> = {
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
};

const imageCache: Partial<Record<SceneAssetKey, HTMLImageElement>> = {};

function ensurePreloaded(key: SceneAssetKey): HTMLImageElement | null {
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

// Kick off background preloading of all pixel-art scene assets immediately
if (typeof Image !== 'undefined') {
  (Object.keys(ASSET_URLS) as SceneAssetKey[]).forEach((key) => {
    ensurePreloaded(key);
  });
}

export function getLoadedSceneImage(key: SceneAssetKey): HTMLImageElement | null {
  const img = ensurePreloaded(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

/**
 * Draws a scene image with "cover" aspect-ratio cropping into the target logical rectangle.
 * Uses smooth high-resolution sampling on the 4x backing canvas so custom pixel art renders crisply.
 */
export function drawSceneImageCover(
  ctx: CanvasRenderingContext2D,
  key: SceneAssetKey,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): boolean {
  const img = getLoadedSceneImage(key);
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
