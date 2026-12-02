export type BookId = 'book_01' | 'book_02';

export type GbcButton = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'A' | 'B' | 'START' | 'SELECT';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ItemCategory = 'Potions' | 'Books' | 'Candies' | 'Misc';

export type EquipSlot = 'wand' | 'robe' | 'boots' | 'accessory';

export type CardRarity = 'common' | 'uncommon' | 'rare';

export type MinigameDifficulty = 'easy' | 'medium' | 'hard';

export type MinigameMechanic =
  | 'rail_switch'
  | 'aerial_catch'
  | 'stealth_maze'
  | 'rhythm_spell'
  | 'whack_lasso'
  | 'tactical_aim';

export type MapTheme =
  | 'cupboard'
  | 'hut'
  | 'alley'
  | 'vault'
  | 'castle'
  | 'lavatory'
  | 'pitch'
  | 'library'
  | 'forest'
  | 'chamber'
  | 'burrow'
  | 'slytherin';

export interface IntroSceneSpec {
  id: string;
  sceneArt:
    | 'privet_owls'
    | 'hogwarts_express'
    | 'hogwarts_night'
    | 'dobby_bedroom'
    | 'flying_car'
    | 'chamber_serpent';
  headline: string;
  caption: string;
}

export interface ChapterSpec {
  number: number;
  id: string;
  title: string;
  objectiveSummary: string;
  safeHubMapId: string;
  safeHubX: number;
  safeHubY: number;
  defaultPartyIds: string[];
  defaultGuestId?: string | null;
}

export interface MapPortalSpec {
  x: number;
  y: number;
  targetMap: string;
  targetX: number;
  targetY: number;
  label: string;
  showQuestionMark?: boolean;
  requiredFlag?: string;
  lockedMessage?: string;
  requiredSpellId?: string;
}

export interface MapNpcSpec {
  id: string;
  name: string;
  x: number;
  y: number;
  robeColor: string;
  hairColor: string;
  dialogue: string[];
  afterFlagDialogue?: string[];
  requiredFlag?: string;
  hideIfFlag?: string;
  setsFlag?: string;
  healsParty?: boolean;
  grantsSpellId?: string;
  grantsSpellTier?: 1 | 2 | 3;
  grantsItemId?: string;
  grantsItemQty?: number;
  grantsCardId?: string;
  startsMinigameId?: string;
  minigameWinFlag?: string;
  startsBossEnemyIds?: string[];
  bossDefeatFlag?: string;
  advancesToChapter?: number;
  teleportToMap?: string;
  teleportX?: number;
  teleportY?: number;
  partyOverride?: string[];
  guestOverride?: string | null;
  sideQuestTitle?: string;
}

export interface MapContainerSpec {
  id: string;
  x: number;
  y: number;
  kind: 'chest' | 'dueling_chest' | 'dresser' | 'wall_hole' | 'bookshelf';
  label: string;
  rewardType: 'item' | 'card' | 'sickles' | 'spell';
  rewardId?: string;
  rewardAmount?: number;
  spellTier?: 1 | 2 | 3;
}

export interface TileMapSpec {
  id: string;
  name: string;
  chapterNumber: number;
  theme: MapTheme;
  width: number;
  height: number;
  grid: string[];
  portals: MapPortalSpec[];
  npcs: MapNpcSpec[];
  containers: MapContainerSpec[];
  encounterPool: string[];
  cloudCount: number;
}

export interface PartyMemberSpec {
  id: string;
  name: string;
  role: 'hero' | 'companion' | 'guest';
  robeColor: string;
  hairColor: string;
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  hpPerLevel: number;
  mpPerLevel: number;
  atkPerLevel: number;
  defPerLevel: number;
  guestAssistName?: string;
  guestAssistDesc?: string;
  guestAssistPower?: number;
  guestAssistHeal?: number;
}

export interface SpellSpec {
  id: string;
  name: string;
  element:
    | 'scan'
    | 'force'
    | 'levitate'
    | 'light'
    | 'fire'
    | 'nature'
    | 'ice_bind'
    | 'jinx'
    | 'cleanse'
    | 'disarm'
    | 'smoke';
  mpCosts: [number, number, number];
  powers: [number, number, number];
  description: string;
  effect?: 'scan' | 'stun' | 'blind' | 'weaken' | 'shield';
}

export interface SpecialAbilitySpec {
  id: string;
  name: string;
  mpCost: number;
  power: number;
  effect: 'damage' | 'steal_damage' | 'multi_bite' | 'debuff_def' | 'poison' | 'party_heal_def' | 'party_mp_shield' | 'boost_magic' | 'stun_scold';
  description: string;
}

export interface ItemSpec {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  healHp?: number;
  healMp?: number;
  revive?: boolean;
  teachesSpellId?: string;
  teachesSpellTier?: 1 | 2 | 3;
  equipSlot?: EquipSlot;
  atkBonus?: number;
  defBonus?: number;
  spdBonus?: number;
  price?: number;
}

export interface WizardCardSpec {
  id: string;
  number: number;
  name: string;
  title: string;
  rarity: CardRarity;
  setGroup: 'Founders' | 'Alchemists' | 'Quidditch' | 'Beasts' | 'Headmasters' | 'Duelists';
  passiveDesc: string;
  lore: string;
}

export interface CardComboSpec {
  id: string;
  name: string;
  cardIds: [string, string, string];
  power: number;
  healAllHp?: number;
  restoreAllMp?: number;
  stunEnemy?: boolean;
  description: string;
}

export interface EnemySpec {
  id: string;
  name: string;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  xpReward: number;
  sicklesReward: number;
  weaknesses: string[];
  resistances?: string[];
  spriteType:
    | 'rat'
    | 'gnome'
    | 'crab'
    | 'pixie'
    | 'spider'
    | 'armor'
    | 'plant'
    | 'troll'
    | 'wraith'
    | 'snare'
    | 'queen'
    | 'quirrell'
    | 'willow'
    | 'wizard_duelist'
    | 'aragog'
    | 'lockhart'
    | 'basilisk';
  primaryColor: string;
  secondaryColor: string;
  isBoss?: boolean;
  specialRule?: 'basilisk_no_spells' | 'mirror_counter' | 'fixed_80_strike';
  dropCardIds?: string[];
  dropItemId?: string;
  lore: string;
}

export interface MinigameSpec {
  id: string;
  name: string;
  chapterNumber: number;
  mechanic: MinigameMechanic;
  themeColor: string;
  accentColor: string;
  instructions: string;
  controlsHint: string;
  durationSec: number;
  targets: Record<MinigameDifficulty, number>;
  speedMultiplier: Record<MinigameDifficulty, number>;
  rewardSickles: number;
  rewardCardId?: string;
}

export interface CartridgeData {
  bookId: BookId;
  yearNumber: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  synopsis: string;
  cartridgeColor: string;
  labelAccent: string;
  startingMap: string;
  startingX: number;
  startingY: number;
  enableFolioCarryover: boolean;
  sramKey: string;
  startingInventory: Record<string, number>;
  startingSpells: Record<string, 1 | 2 | 3>;
  startingCards: string[];
  startingEquipment: Partial<Record<EquipSlot, string>>;
  introScenes: IntroSceneSpec[];
  chapters: ChapterSpec[];
  maps: Record<string, TileMapSpec>;
  partyMembers: Record<string, PartyMemberSpec>;
  spells: Record<string, SpellSpec>;
  ronAbilities: SpecialAbilitySpec[];
  hermioneAbilities: SpecialAbilitySpec[];
  items: Record<string, ItemSpec>;
  wizardCards: WizardCardSpec[];
  cardCombos: CardComboSpec[];
  enemies: Record<string, EnemySpec>;
  minigames: MinigameSpec[];
}

export interface PartyMemberState {
  id: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  equipment: Partial<Record<EquipSlot, string>>;
}

export interface SaveSlotData {
  slotIndex: number;
  playerName: string;
  bookId: BookId;
  chapterNumber: number;
  mapId: string;
  mapName: string;
  x: number;
  y: number;
  facing: Direction;
  playtimeSeconds: number;
  sickles: number;
  activePartyIds: string[];
  activeGuestId: string | null;
  partyState: Record<string, PartyMemberState>;
  inventory: Record<string, number>;
  learnedSpells: Record<string, 1 | 2 | 3>;
  folioMagiCounts: Record<string, number>;
  folioBrutiScanned: string[];
  discoveredCombos: string[];
  openedContainers: string[];
  flags: Record<string, boolean>;
  unlockedMinigames: string[];
  carriedOverFromBook1?: boolean;
  savedAtIso: string;
}

export interface BookSramData {
  bookId: BookId;
  slots: [SaveSlotData | null, SaveSlotData | null, SaveSlotData | null];
  unlockedMinigames: string[];
  highScores: Record<string, Partial<Record<MinigameDifficulty, number>>>;
}
