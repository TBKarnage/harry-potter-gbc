# Book 1: Harry Potter and the Sorcerer's Stone — GBC RPG Specification

## 1. Cartridge Metadata & Engine Config
- **Book ID:** `book_01`
- **Title:** Harry Potter and the Sorcerer's Stone
- **Synopsis:** Rescued from the Dursleys on his eleventh birthday, Harry Potter enters Hogwarts School of Witchcraft and Wizardry—mastering charms, flying on a broomstick, and braving subterranean challenges to protect the Sorcerer's Stone from Lord Voldemort.
- **Starting Map:** `privet_drive_cupboard`
- **Enable Folio Carryover:** `false` (Series Entry Point)
- **GBC Hardware Profile:** `160x144` resolution, 8 BG + 8 OBJ color palettes, 4-channel APU chiptune mix, 3-slot virtual SRAM (`hp_gbc_sram_v1.book_01`).

---

## 2. Storyline & Chapter Progression Gates

### Chapter 1: The Boy Who Lived & Diagon Alley
- **Exploration Hubs:** Privet Drive, Hut-on-the-Rock, Diagon Alley, Gringotts Vaults
- **Party Roster:** Harry *(solo)* -> Harry *(Guest: Rubeus Hagrid)*
- **Main Progression:**
  1. Evade Uncle Vernon's letter confiscations at Privet Drive until Hagrid arrives at the Hut-on-the-Rock on Harry's 11th birthday.
  2. Enter Diagon Alley via The Leaky Cauldron, ride the Gringotts minecart to Vault 687 and Vault 713, purchase school robes and textbooks, and select the 11-inch Holly & Phoenix Feather wand at Ollivanders.
- **Side Quests:**
  - *Hedwig's Owl Post:* Deliver Hagrid's supply note to Eeylops Owl Emporium to unlock Hedwig.
- **Minigames:** *Gringotts Vault Cart*, *Ollivanders Wand Spark*

### Chapter 2: The Sorting & First Lessons
- **Exploration Hubs:** Hogwarts Express, Entrance Hall, Gryffindor Tower, Hogwarts Floors 1–5
- **Party Roster:** Harry, Ron, Hermione
- **Main Progression:**
  1. Befriend Ron Weasley and Hermione Granger on the Hogwarts Express; get Sorted into Gryffindor by the Sorting Hat.
  2. Attend Charms (`Flipendo`, `Wingardium Leviosa`), Defence Against the Dark Arts (`Verdimillious`), and Madam Hooch's Flying Lesson.
  3. Recover Neville Longbottom's Remembrall from Draco Malfoy in mid-air to earn the Gryffindor Seeker spot.
- **Side Quests:**
  - *Peeves's Prank Trove:* Recover stolen Cauldron Cakes from Peeves across the 2nd-floor corridor.
- **Minigames:** *Remembrall Broom Dive*, *Broomstick Obstacle Course*

### Chapter 3: The Midnight Duel & Halloween Troll
- **Exploration Hubs:** Trophy Room, 3rd-Floor Corridor, Dungeons, Girls' Lavatory
- **Party Roster:** Harry, Ron -> Harry, Ron, Hermione
- **Main Progression:**
  1. Sneak out at night for Draco Malfoy's Midnight Duel; evade Argus Filch and Mrs. Norris, stumbling upon **Fluffy** guarding the 3rd-floor trapdoor.
  2. On Halloween night, race to the Girls' Lavatory with Ron to rescue Hermione from a full-grown **Mountain Troll** using `Wingardium Leviosa`.
- **Minigame:** *Filch Night Stealth*
- **Boss:** *Mountain Troll* (160 HP)

### Chapter 4: Quidditch & The Mirror of Erised
- **Exploration Hubs:** Quidditch Pitch, Hogwarts Library (Restricted Section), Mirror Chamber
- **Party Roster:** Harry, Ron, Hermione
- **Main Progression:**
  1. Win Harry's first Quidditch match against Slytherin despite Quirrell's broomstick jinx.
  2. Receive James Potter's **Invisibility Cloak** at Christmas; infiltrate the Restricted Section at night and discover the **Mirror of Erised**.
- **Side Quests:**
  - *Nicolas Flamel Research:* Track down Chocolate Frog cards and library tomes identifying Nicolas Flamel.
- **Minigames:** *Quidditch Slytherin Match*, *Invisibility Cloak Library Sneak*

### Chapter 5: Norbert & The Forbidden Forest
- **Exploration Hubs:** Hagrid's Hut, Astronomy Tower, Forbidden Forest
- **Party Roster:** Harry, Hermione *(Detention)* -> Harry, Ron, Hermione
- **Main Progression:**
  1. Help Hagrid hatch **Norbert** the Norwegian Ridgeback and smuggle him up to Charlie Weasley's friends at the Astronomy Tower.
  2. Serve nighttime detention in the Forbidden Forest with Hagrid and Firenze, surviving a hooded figure drinking unicorn blood.
- **Minigames:** *Norbert Crate Escort*, *Forbidden Forest Unicorn Patrol*
- **Boss:** *Cloaked Shadow Wraith* (240 HP)

### Chapter 6: Through the Trapdoor
- **Exploration Hubs:** 3rd-Floor Trapdoor Chambers (Devil's Snare, Winged Keys, Wizard's Chess, Potion Logic Room, Final Chamber)
- **Party Roster:** Harry, Ron, Hermione -> Harry *(solo in Final Chamber)*
- **Main Progression:**
  1. Play the Flute to lull **Fluffy** to sleep and drop through the trapdoor.
  2. Escape **Devil's Snare** with `Incendio`/`Lumos`, catch the winged key on a broomstick, win McGonagall's life-sized **Wizard's Chess** match, and solve Snape's potion logic riddle.
  3. Confront **Professor Quirrell** and **Lord Voldemort** in front of the Mirror of Erised to secure the Sorcerer's Stone.
- **Minigames:** *Fluffy's Flute Lullaby*, *Winged Key Chase*, *Wizard's Chess Endgame*
- **Bosses:** *Devil's Snare* (280 HP), *Black Chess Queen* (340 HP), *Quirrell & Voldemort* (520 HP)

---

## 3. Party Abilities & Spellbook (Calibrated 0–40 MP Scale)
- **Harry Potter:** *Card Attack Combos* (*Folio Triplicus*).
- **Ron Weasley:** *Scabbers Attacks* (`Packrat`, `Ratnip`, `Cut the Cheese`, `Black Death`, `Gnaw`).
- **Hermione Granger:** *Lecture Attacks* (`Be Careful!`, `Be Even More Careful!`, `Proper Wand Techniques`, `You Should Know Better!`).
- **Spells:** `Informous` (0 MP), `Flipendo` (0 / 5 / 10 MP), `Wingardium Leviosa` (4 / 10 / 18 MP), `Lumos` (4 / 10 / 20 MP), `Vermillious` (3 / 8 / 16 MP), `Verdimillious` (6 / 10 / 18 MP), `Incendio` (10 / 20 / 40 MP), `Petrificus Totalus` (20 / 30 / 40 MP).

## 4. Minigames (Story & Arcade Easy/Medium/Hard)
1. **Gringotts Vault Cart** *(Ch. 1)*: Rail-switching minecart run collecting Sickles.
2. **Remembrall Broom Dive** *(Ch. 2)*: Dive-and-catch broomstick sprint before the Remembrall hits the grass.
3. **Filch Night Stealth** *(Ch. 3)*: Corridor stealth avoiding Filch and Mrs. Norris's lantern cones.
4. **Quidditch Slytherin Match** *(Ch. 4)*: Seeker chase dodging Bludgers and broom jinxes to catch the Snitch.
5. **Invisibility Cloak Library Sneak** *(Ch. 4)*: Restricted Section stealth puzzle.
6. **Fluffy's Flute Lullaby** *(Ch. 6)*: Rhythm note-matching keeping the three-headed dog asleep.
7. **Winged Key Chase** *(Ch. 6)*: Aerial broomstick target capture.
8. **Wizard's Chess Endgame** *(Ch. 6)*: Tactical turn-based checkmate puzzle.

## 5. Folio Bruti Bestiary Highlights
- **Giant Rat / Gnome / Fire Crab:** 15–65 HP (weak to `Flipendo` / `Verdimillious`).
- **Mountain Troll *(Boss)*:** 160 HP (weak to `Wingardium Leviosa` club drop).
- **Devil's Snare *(Boss)*:** 280 HP (weak to `Incendio` and `Lumos`).
- **Quirrell & Voldemort *(Final Boss)*:** 520 HP (weak to `Flipendo Tria` and Mirror reflection counter).
