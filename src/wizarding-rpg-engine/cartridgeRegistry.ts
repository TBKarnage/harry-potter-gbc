import book01Raw from '../cartridges/book_01.json';
import book02Raw from '../cartridges/book_02.json';
import book01ArtUrl from '../assets/book_01_label.webp';
import book02ArtUrl from '../assets/book_02_label.webp';
import type { BookId, CartridgeData } from './types';

export const CARTRIDGES: Record<BookId, CartridgeData> = {
  book_01: book01Raw as unknown as CartridgeData,
  book_02: book02Raw as unknown as CartridgeData,
};

export interface ShelfCartridgeEntry {
  slotNumber: number;
  bookId: BookId | null;
  yearLabel: string;
  title: string;
  shortTitle: string;
  synopsis: string;
  shellColor: string;
  shellHighlight: string;
  accentColor: string;
  labelArtUrl?: string;
  playable: boolean;
  featureHighlights: string[];
}

export const SHELF_CARTRIDGES: ShelfCartridgeEntry[] = [
  {
    slotNumber: 1,
    bookId: 'book_01',
    yearLabel: 'YEAR 1',
    title: CARTRIDGES.book_01.title,
    shortTitle: "Sorcerer's Stone",
    synopsis: CARTRIDGES.book_01.synopsis,
    shellColor: '#8f1d2c',
    shellHighlight: '#be2e40',
    accentColor: '#eab308',
    labelArtUrl: book01ArtUrl,
    playable: true,
    featureHighlights: [
      '6 Chapters: Privet Drive to the Mirror of Erised',
      'Trio Party + Hagrid Guest, Scabbers & Lecture Skills',
      '8 Story & Arcade Minigames + 24 Wizard Cards',
    ],
  },
  {
    slotNumber: 2,
    bookId: 'book_02',
    yearLabel: 'YEAR 2',
    title: CARTRIDGES.book_02.title,
    shortTitle: 'Chamber of Secrets',
    synopsis: CARTRIDGES.book_02.synopsis,
    shellColor: '#115e42',
    shellHighlight: '#1b855e',
    accentColor: '#34d399',
    labelArtUrl: book02ArtUrl,
    playable: true,
    featureHighlights: [
      '6 Chapters: The Burrow, Polyjuice & The Basilisk',
      'Imports Wizard Cards from Book 1 Virtual SRAM',
      'Sword of Gryffindor + Fawkes + 8 Canonical Minigames',
    ],
  },
  {
    slotNumber: 3,
    bookId: null,
    yearLabel: 'YEAR 3',
    title: 'Harry Potter and the Prisoner of Azkaban',
    shortTitle: 'Prisoner of Azkaban',
    synopsis: 'Future GBC Cartridge Slot — Expecto Patronum, Buckbeak flight, and the Marauder\'s Map.',
    shellColor: '#28354a',
    shellHighlight: '#384b68',
    accentColor: '#93c5fd',
    playable: false,
    featureHighlights: ['Coming Soon Cartridge Slot'],
  },
  {
    slotNumber: 4,
    bookId: null,
    yearLabel: 'YEAR 4',
    title: 'Harry Potter and the Goblet of Fire',
    shortTitle: 'Goblet of Fire',
    synopsis: 'Future GBC Cartridge Slot — The Triwizard Tournament, Dragons, and the Black Lake.',
    shellColor: '#4c2c18',
    shellHighlight: '#6b3e22',
    accentColor: '#fb923c',
    playable: false,
    featureHighlights: ['Coming Soon Cartridge Slot'],
  },
  {
    slotNumber: 5,
    bookId: null,
    yearLabel: 'YEAR 5',
    title: 'Harry Potter and the Order of the Phoenix',
    shortTitle: 'Order of the Phoenix',
    synopsis: 'Future GBC Cartridge Slot — Dumbledore\'s Army and the Department of Mysteries.',
    shellColor: '#1e3a5f',
    shellHighlight: '#2b5285',
    accentColor: '#60a5fa',
    playable: false,
    featureHighlights: ['Coming Soon Cartridge Slot'],
  },
  {
    slotNumber: 6,
    bookId: null,
    yearLabel: 'YEAR 6',
    title: 'Harry Potter and the Half-Blood Prince',
    shortTitle: 'Half-Blood Prince',
    synopsis: 'Future GBC Cartridge Slot — Advanced Potions, Felix Felicis, and the Sea Cave.',
    shellColor: '#243c2c',
    shellHighlight: '#355941',
    accentColor: '#86efac',
    playable: false,
    featureHighlights: ['Coming Soon Cartridge Slot'],
  },
  {
    slotNumber: 7,
    bookId: null,
    yearLabel: 'YEAR 7',
    title: 'Harry Potter and the Deathly Hallows',
    shortTitle: 'Deathly Hallows',
    synopsis: 'Future GBC Cartridge Slot — Horcrux Quest and the Battle of Hogwarts.',
    shellColor: '#27272a',
    shellHighlight: '#3f3f46',
    accentColor: '#fcd34d',
    playable: false,
    featureHighlights: ['Coming Soon Cartridge Slot'],
  },
];
