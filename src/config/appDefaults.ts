export const APP_VERSION = '1.0.0';
export const GAME_NAME = 'Hogwarts Pocket Chronicles';
export const GAME_SLUG = 'harry-potter-gbc';

export type ShellThemeId =
  | 'atomic-purple'
  | 'gryffindor'
  | 'slytherin'
  | 'ravenclaw'
  | 'hufflepuff'
  | 'teal'
  | 'berry';

export type LcdMode = 'sharp' | 'lcd';

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  lcdMode: LcdMode;
  turboEnabled: boolean;
  shellTheme: ShellThemeId;
  unlockAllMinigames: boolean;
  parentWebhookUrl: string;
  parentEmail: string;
  parentPin: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const APP_DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: env.VITE_SOUND_ENABLED !== 'false',
  hapticsEnabled: env.VITE_HAPTICS_ENABLED !== 'false',
  lcdMode: 'sharp',
  turboEnabled: false,
  shellTheme: 'atomic-purple',
  unlockAllMinigames: env.VITE_UNLOCK_ALL_MINIGAMES === 'true',
  parentWebhookUrl: env.VITE_PARENT_WEBHOOK_URL?.trim() || '',
  parentEmail: env.VITE_PARENT_EMAIL?.trim() || '',
  parentPin: env.VITE_PARENT_PIN?.trim() || '1234',
};

export interface ShellThemeSpec {
  id: ShellThemeId;
  label: string;
  shortLabel: string;
  shellBg: string;
  shellBorder: string;
  shellShadow: string;
  translucent: boolean;
  buttonAccentA: string;
  buttonAccentB: string;
}

export const SHELL_THEMES: ShellThemeSpec[] = [
  {
    id: 'atomic-purple',
    label: 'Atomic Purple (1998 GBC)',
    shortLabel: 'Atomic',
    shellBg: 'linear-gradient(155deg, hsla(268, 28%, 46%, 0.92), hsla(268, 32%, 30%, 0.96))',
    shellBorder: 'hsl(268, 26%, 58%)',
    shellShadow: 'hsl(268, 35%, 18%)',
    translucent: true,
    buttonAccentA: 'hsl(350, 62%, 44%)',
    buttonAccentB: 'hsl(240, 14%, 24%)',
  },
  {
    id: 'gryffindor',
    label: 'Gryffindor Scarlet & Gold',
    shortLabel: 'Gryffindor',
    shellBg: 'linear-gradient(155deg, hsl(355, 68%, 38%), hsl(355, 72%, 25%))',
    shellBorder: 'hsl(43, 84%, 58%)',
    shellShadow: 'hsl(355, 75%, 15%)',
    translucent: false,
    buttonAccentA: 'hsl(43, 88%, 54%)',
    buttonAccentB: 'hsl(38, 76%, 44%)',
  },
  {
    id: 'slytherin',
    label: 'Slytherin Dungeon Emerald',
    shortLabel: 'Slytherin',
    shellBg: 'linear-gradient(155deg, hsl(154, 58%, 28%), hsl(158, 64%, 17%))',
    shellBorder: 'hsl(150, 24%, 66%)',
    shellShadow: 'hsl(158, 70%, 10%)',
    translucent: false,
    buttonAccentA: 'hsl(148, 32%, 68%)',
    buttonAccentB: 'hsl(210, 14%, 44%)',
  },
  {
    id: 'ravenclaw',
    label: 'Ravenclaw Astral Bronze',
    shortLabel: 'Ravenclaw',
    shellBg: 'linear-gradient(155deg, hsl(220, 60%, 34%), hsl(224, 66%, 21%))',
    shellBorder: 'hsl(30, 64%, 56%)',
    shellShadow: 'hsl(224, 72%, 12%)',
    translucent: false,
    buttonAccentA: 'hsl(30, 68%, 54%)',
    buttonAccentB: 'hsl(215, 28%, 40%)',
  },
  {
    id: 'hufflepuff',
    label: 'Hufflepuff Dandelion Yellow',
    shortLabel: 'Hufflepuff',
    shellBg: 'linear-gradient(155deg, hsl(45, 88%, 52%), hsl(41, 86%, 39%))',
    shellBorder: 'hsl(28, 28%, 22%)',
    shellShadow: 'hsl(38, 82%, 22%)',
    translucent: false,
    buttonAccentA: 'hsl(26, 24%, 20%)',
    buttonAccentB: 'hsl(26, 18%, 28%)',
  },
  {
    id: 'teal',
    label: 'Classic GBC Teal',
    shortLabel: 'Teal',
    shellBg: 'linear-gradient(155deg, hsl(186, 72%, 37%), hsl(190, 78%, 25%))',
    shellBorder: 'hsl(186, 56%, 54%)',
    shellShadow: 'hsl(190, 82%, 14%)',
    translucent: false,
    buttonAccentA: 'hsl(348, 60%, 44%)',
    buttonAccentB: 'hsl(230, 16%, 24%)',
  },
  {
    id: 'berry',
    label: 'Classic GBC Berry',
    shortLabel: 'Berry',
    shellBg: 'linear-gradient(155deg, hsl(336, 74%, 44%), hsl(338, 78%, 30%))',
    shellBorder: 'hsl(336, 66%, 62%)',
    shellShadow: 'hsl(338, 82%, 17%)',
    translucent: false,
    buttonAccentA: 'hsl(44, 82%, 54%)',
    buttonAccentB: 'hsl(230, 16%, 24%)',
  },
];
