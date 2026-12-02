# Hogwarts Pocket Chronicles (`harry-potter-gbc`)

Dedicated Game Boy Color-style RPG sub-hub for `games.burks.pro/harry-potter-gbc/`, powered by the modular **`wizarding-rpg-engine`**.

## Included Features

1. **Interactive Game Boy Color Handheld & Cartridge Shelf**
   - Persistent **Back to Main Games Hub** (`games.burks.pro`) button with BFCache & ViewTransition support.
   - 7 selectable GBC shell colorways (*Atomic Purple*, *Gryffindor*, *Slytherin*, *Ravenclaw*, *Hufflepuff*, *Teal*, *Berry*), *Authentic GBC LCD Grid* vs. *Sharp Pixel* toggle, *2x Turbo* toggle, and toggleable *Haptic Vibration*.
   - Mahogany & brass Hogwarts Cartridge Rack with custom pixel-art cartridges for **Book 1: The Sorcerer's Stone** and **Book 2: The Chamber of Secrets**, plus 5 reserved collector slots for **Books 3–7**.
   - Cartridge inspection modal, animated top-slot insertion, smooth camera zoom, outer-bezel **Eject / Change Game**, and **Customize Layout** drag/resize/keybind editor persisted in `localStorage`.

2. **Shared Data-Driven RPG Engine (`src/wizarding-rpg-engine/`)**
   - Reads complete campaign, map, NPC, container, enemy, spell, Folio, and minigame definitions from `src/cartridges/book_01.json` and `src/cartridges/book_02.json` (generated & validated via `scripts/generate-cartridges.mjs`).
   - **3-Slot Virtual SRAM** per book (`hp_gbc_sram_v1.book_01`, `hp_gbc_sram_v1.book_02`) with cross-book **Folio Magi** Wizard Card carryover into Book 2.
   - **Overworld Exploration:** `160x144` pixel canvas, 12 tileset palettes, `?` area transitions, searchable dressers/chests/gold Dueling Chests/wall holes, roaming blue encounter clouds, `SELECT` objective banner, and `START` pause menu (*Status/Equip*, *Items* categorized by *Potions / Books / Candies / Misc / All*, *Three Folios*, and *Save Game*).
   - **Turn-Based Party Combat:** Solo & multi-character party rosters (*Harry*, *Ron*, *Hermione* + guests *Hagrid*, *Lockhart*, *Fawkes*), calibrated `0–40 MP` *Uno / Duo / Tria* spells, *Folio Triplicus* 3-card combos (consuming Common/Uncommon while preserving Gold-Border Rare cards), Ron's *Scabbers Attacks*, Hermione's *Lecture Attacks*, canonical Basilisk *Sword of Gryffindor* rules, and safe-hub defeat respawn.
   - **16 Story & Arcade Minigames:** 8 canonical modes in Book 1 and 8 canonical modes in Book 2 across *Easy*, *Medium*, and *Hard* with saved High Scores.

## Development & Verification

```bash
npm install
node scripts/generate-cartridges.mjs
npm test
npm run lint
npm run build
```
