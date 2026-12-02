# Book 2: Harry Potter and the Chamber of Secrets — GBC RPG Specification

## 1. Cartridge Metadata & Engine Config
- **Book ID:** `book_02`
- **Title:** Harry Potter and the Chamber of Secrets
- **Synopsis:** Dobby the house-elf warns Harry Potter not to return to Hogwarts, where the Chamber of Secrets has been opened and students are being Petrified. Armed with Gryffindor's Sword and Fawkes the Phoenix, face the Basilisk beneath the castle.
- **Starting Map:** `privet_drive_bedroom`
- **Enable Folio Carryover:** `true` (imports Wizard Cards from Book 1 SRAM)
- **GBC Hardware Profile:** `160x144` resolution, 8 BG + 8 OBJ color palettes, 4-channel APU chiptune mix, 3-slot virtual SRAM (`hp_gbc_sram_v1.book_02`).

---

## 2. Storyline & Chapter Progression Gates

### Chapter 1: Dobby's Warning & The Burrow
- **Exploration Hubs:** Privet Drive, The Burrow (Kitchen, Garden, Fred & George's Room)
- **Party Roster:** Harry *(solo)* -> Harry, Ron
- **Main Progression:**
  1. Confront **Dobby** in Harry's bedroom; escape Privet Drive in Arthur Weasley's enchanted **Flying Ford Anglia** with Ron, Fred, and George.
  2. Help Mrs. Weasley de-gnome The Burrow's garden and gather Floo Powder for Diagon Alley.
- **Side Quests:**
  - *Ghoul in the Attic:* Clear pests in The Burrow attic for bonus Bertie Bott's Every Flavour Beans.
- **Minigames:** *De-gnome the Garden*, *Throw the Gnomes*

### Chapter 2: Knockturn Alley & The Whomping Willow
- **Exploration Hubs:** Diagon Alley, Borgin and Burkes (Knockturn Alley), Hogwarts Grounds
- **Party Roster:** Harry, Ron, Hermione
- **Main Progression:**
  1. Mispronounce "Diagonally" in the Floo network, landing in **Borgin and Burkes**; reunite with Hagrid and Hermione at Flourish and Blotts (meeting Gilderoy Lockhart).
  2. When Dobby seals the Platform 9¾ barrier, fly the Ford Anglia to Hogwarts and survive the crash into the **Whomping Willow**.
- **Minigame:** *The Flying Anglia*
- **Boss:** *Whomping Willow* (100 HP)

### Chapter 3: The Writing on the Wall & Dueling Club
- **Exploration Hubs:** Hogwarts Floors 1–7, Greenhouses, Great Hall, Lockhart's Office
- **Party Roster:** Harry, Ron, Hermione
- **Main Progression:**
  1. Attend Herbology (Mandrakes) and Lockhart's Cornish Pixie disaster in DADA.
  2. Attend Sir Nearly-Headless Nick's Deathday Party and discover Mrs. Norris Petrified beneath *"THE CHAMBER OF SECRETS HAS BEEN OPENED"*.
  3. Join Lockhart and Snape's **Dueling Club**, learning `Expelliarmus` and exposing Harry's Parseltongue ability.
- **Side Quests:**
  - *Katie Bell's Lost Book:* Return Katie Bell's spellbook to unlock `Petrificus Totalus`.
  - *Filch's Desk:* Acquire `Skurge` to clear ectoplasm barriers.
- **Minigames:** *Grab the Pixies*, *Headless Bowling*, *Quidditch*
- **Bosses:** *Draco Malfoy (Duel)* (300 HP), *7-Year Dueling Ladder* (40–750 HP)

### Chapter 4: Polyjuice Potion & Tom Riddle's Diary
- **Exploration Hubs:** Moaning Myrtle's Bathroom, Slytherin Common Room, Library
- **Party Roster:** Harry, Ron, Hermione *(Harry & Ron disguised as Crabbe & Goyle)*
- **Main Progression:**
  1. Brew **Polyjuice Potion** in Moaning Myrtle's bathroom; infiltrate the Slytherin Common Room to question Draco Malfoy about the Heir of Slytherin.
  2. Discover **Tom Riddle's Diary** in the flooded bathroom and witness Hagrid's 50-year-old memory.
- **Minigames:** *Transfiguration Challenge*, *Flitwick Boogaloo*

### Chapter 5: Follow the Spiders
- **Exploration Hubs:** Hagrid's Hut, Forbidden Forest, Aragog's Hollow
- **Party Roster:** Harry, Ron
- **Main Progression:**
  1. After Hermione is Petrified and Hagrid is sent to Azkaban, follow the trail of spiders into the Forbidden Forest under the Invisibility Cloak.
  2. Confront **Aragog** and escape the Acromantula colony in the feral Ford Anglia.
- **Boss:** *Aragog* (390 HP)

### Chapter 6: The Chamber of Secrets
- **Exploration Hubs:** Moaning Myrtle's Sink Entrance, Underground Tunnels, Chamber of Secrets
- **Party Roster:** Harry, Ron *(Guest: Gilderoy Lockhart)* -> Harry *(Guest: Fawkes)*
- **Main Progression:**
  1. Open the sink entrance with Parseltongue; survive Lockhart's backfired Memory Charm cave-in (separating Ron and Lockhart).
  2. Enter the **Chamber of Secrets**, confront **Tom Riddle**, and battle the **Basilisk** using the **Sword of Gryffindor**, *Folio Triplicus* Card Combos, and **Fawkes**.
  3. Stab Tom Riddle's Diary with a Basilisk fang to save Ginny Weasley and free Dobby with a sock.
- **Bosses:** *Gilderoy Lockhart* (500 HP), *The Basilisk* (720 HP)

---

## 3. Party Abilities & Spellbook (Canonical CoS GBC)
- **Harry Potter:** *Card Attack Combos* (*Folio Triplicus* — 40 combos; spells disabled vs. Basilisk in favor of Sword of Gryffindor + Fawkes).
- **Ron Weasley:** *Scabbers Attacks* (`Packrat`, `Ratnip`, `Cut the Cheese`, `Black Death`, `Gnaw`).
- **Hermione Granger:** *Lecture Attacks* (`Be Careful!`, `Be Even More Careful!`, `Proper Wand Techniques`, `You Should Know Better!`).
- **Spells:** `Informous` (0 MP), `Flipendo` (0/5/10 MP), `Vermillious` (3/8/16 MP), `Verdimillious` (6/10/18 MP), `Incendio` (10/20/40 MP), `Mucus Adnauseam` (10/20/30 MP), `Petrificus Totalus` (20/30/40 MP), `Skurge` (6 MP), `Expelliarmus` (8 MP), `Fumos` (4/20 MP).

## 4. Minigames (Canonical 8 Modes — Easy / Medium / Hard)
1. **De-gnome the Garden**
2. **Throw the Gnomes**
3. **The Flying Anglia**
4. **Quidditch**
5. **Grab the Pixies**
6. **Headless Bowling**
7. **Transfiguration Challenge** *(Charms/Transfiguration CCC Chest)*
8. **Flitwick Boogaloo** *(CCC Chest)*

## 5. Folio Bruti Bestiary Highlights
- **Rat / EggBeater / Troll / Armored Suit / Venomous Tentacular:** 15–180 HP.
- **Whomping Willow *(Boss)*:** 100 HP.
- **Crabbe / Goyle / Malfoy *(Bosses)*:** 250 / 275 / 300 HP.
- **Aragog *(Boss)*:** 390 HP (80 fixed damage strikes).
- **Gilderoy Lockhart *(Boss)*:** 500 HP.
- **The Basilisk *(Final Boss)*:** 720 HP.
