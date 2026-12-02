import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const versionTag = process.argv[2] || 'v1';
const artifactDir =
  process.env.ARTIFACT_DIR ||
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/ccb112eb-7b60-4a27-bbaa-4949debd8cf9';
const scratchDir = path.join(artifactDir, 'scratch');
fs.mkdirSync(scratchDir, { recursive: true });

const htmlPath = path.join(artifactDir, `harry-potter-gbc_${versionTag}.html`);
if (!fs.existsSync(htmlPath)) {
  throw new Error(`Missing preview file: ${htmlPath}`);
}

const chromeCandidates = [
  '/opt/ms-playwright/chromium-1255/chrome-linux64/chrome',
  '/usr/bin/google-chrome',
];
const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
if (!executablePath) {
  throw new Error('No headless Chromium binary found');
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

const errors = [];

try {
  // 1. Desktop / iPad Landscape Verification (1180x740)
  const page = await browser.newPage({ viewport: { width: 1180, height: 740 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  await page.goto(`file://${htmlPath}`, { waitUntil: 'load' });
  await page.waitForSelector('#hub-back-button');
  await page.waitForSelector('#cartridge-card-book_01');
  await page.waitForSelector('#cartridge-card-book_02');

  await page.screenshot({ path: path.join(scratchDir, '01_desktop_shelf.png') });

  // Open Book 1 Cartridge Modal
  await page.click('#cartridge-card-book_01');
  await page.waitForSelector('#load-cartridge-play-btn');
  await page.screenshot({ path: path.join(scratchDir, '02_book1_modal.png') });

  // Load Cartridge & Play -> Slide-in + Camera Zoom + GBC Boot -> Intro -> Title -> Overworld
  await page.click('#load-cartridge-play-btn');
  await page.waitForTimeout(800);
  await page.waitForSelector('#gbc-pixel-canvas');
  await page.waitForSelector('#eject-cartridge-btn');

  // Skip Boot -> Intro -> Title -> Start Slot 1 New Game!
  await page.click('#gbc-btn-A');
  await page.waitForTimeout(150);
  await page.click('#gbc-btn-START'); // Skip intro scenes to Title
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(scratchDir, '03_book1_title_sram.png') });

  await page.click('#gbc-btn-A'); // Start New Game in Slot 1
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(scratchDir, '04_book1_overworld.png') });

  // Open START Pause Menu & test tabs
  await page.click('#gbc-btn-START');
  await page.waitForTimeout(180);
  await page.click('#gbc-btn-SELECT'); // -> ITEMS
  await page.waitForTimeout(120);
  await page.click('#gbc-btn-SELECT'); // -> FOLIOS
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(scratchDir, '05_book1_pause_folios.png') });
  await page.click('#gbc-btn-B'); // Resume overworld

  // Test Customize Controls Drawer
  await page.click('#customize-controls-btn');
  await page.waitForSelector('#widget-scale-slider');
  await page.waitForSelector('#reset-controls-btn');
  await page.click('#customize-controls-btn'); // Close drawer

  // Eject Cartridge -> Back to Shelf -> Inspect Book 2 Carryover Badge
  await page.click('#eject-cartridge-btn');
  await page.waitForTimeout(350);
  const b2Text = await page.textContent('#cartridge-card-book_02');
  if (!b2Text?.includes('Bk.1 Cards')) {
    throw new Error(`Expected Book 2 carryover badge on shelf, got: ${b2Text}`);
  }

  // Verify Settings Modal + Haptics + Unlock All + How to Play + Bugs & Ideas + Parent PIN 1234
  await page.click('#settings-open-btn');
  await page.waitForSelector('#toggle-haptics-btn');
  await page.waitForSelector('#toggle-unlock-minigames-btn');
  const footerText = await page.textContent('.settings-version-footer');
  if (!footerText?.includes('v1.0.0')) {
    throw new Error(`Expected version footer v1.0.0, got: ${footerText}`);
  }

  await page.click('#settings-tab-howto');
  await page.waitForSelector('.howto-guide');

  await page.click('#settings-tab-feedback');
  await page.fill('#fb-note-input', 'Automated Playwright test idea');
  await page.click('#submit-feedback-btn');

  await page.click('#settings-tab-parent');
  // Ensure 1234 is NOT hinted anywhere before unlocking
  const parentGateHtml = await page.innerHTML('.parent-zone');
  if (parentGateHtml.includes('1234')) {
    throw new Error('Default Parent PIN 1234 must never be displayed or hinted in UI!');
  }
  await page.fill('#parent-pin-input', '1234');
  await page.click('#parent-pin-unlock-btn');
  await page.waitForSelector('#parent-webhook-input');
  await page.click('#settings-close-btn');

  // 2. Mobile Phone Portrait Verification (430x900)
  const mobilePage = await browser.newPage({ viewport: { width: 430, height: 900 } });
  mobilePage.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`mobile console.error: ${msg.text()}`);
  });
  mobilePage.on('pageerror', (err) => {
    errors.push(`mobile pageerror: ${err.message}`);
  });

  await mobilePage.goto(`file://${htmlPath}`, { waitUntil: 'load' });
  await mobilePage.waitForSelector('#cartridge-card-book_02');
  const hasHorizontalOverflow = await mobilePage.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  if (hasHorizontalOverflow) {
    throw new Error('Detected horizontal overflow on 430x900 mobile viewport!');
  }
  await mobilePage.screenshot({ path: path.join(scratchDir, '06_mobile_430x900.png') });

  if (errors.length > 0) {
    throw new Error(`Playwright detected runtime errors:\n${errors.join('\n')}`);
  }

  console.log('Playwright smoke test PASSED with 0 console/page errors across Desktop & Mobile!');
} finally {
  await browser.close();
}
