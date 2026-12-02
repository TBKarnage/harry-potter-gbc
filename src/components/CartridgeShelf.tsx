import React from 'react';
import { SHELF_CARTRIDGES, type ShelfCartridgeEntry } from '../wizarding-rpg-engine/cartridgeRegistry';
import type { BookId, BookSramData } from '../wizarding-rpg-engine/types';
import { CartridgeIcon, LockIcon } from './Icons';

interface CartridgeShelfProps {
  loadedBookId: BookId | null;
  insertingBookId: BookId | null;
  sramSummary: Record<BookId, BookSramData>;
  book1CarryoverCount: number;
  onSelectCartridge: (entry: ShelfCartridgeEntry) => void;
}

export const CartridgeShelf: React.FC<CartridgeShelfProps> = ({
  loadedBookId,
  insertingBookId,
  sramSummary,
  book1CarryoverCount,
  onSelectCartridge,
}) => {
  const playableEntries = SHELF_CARTRIDGES.filter((c) => c.playable);
  const futureEntries = SHELF_CARTRIDGES.filter((c) => !c.playable);

  return (
    <section className="cartridge-shelf-panel" aria-label="Hogwarts GBC Cartridge Rack">
      <div className="shelf-header">
        <div>
          <p className="shelf-eyebrow">HOGWARTS ARCHIVE RACK</p>
          <h2 className="shelf-title">Select a Game Cartridge</h2>
        </div>
        <span className="shelf-count-badge">
          <CartridgeIcon size={14} />
          <span>2 Ready • 5 Slots Reserved</span>
        </span>
      </div>

      <div className="playable-cartridges-grid">
        {playableEntries.map((entry) => {
          const isInserted = loadedBookId === entry.bookId || insertingBookId === entry.bookId;
          const sram = entry.bookId ? sramSummary[entry.bookId] : null;
          const occupiedSlots = sram ? sram.slots.filter(Boolean).length : 0;

          return (
            <button
              key={entry.slotNumber}
              id={`cartridge-card-${entry.bookId}`}
              type="button"
              className={`gbc-cartridge-card ${isInserted ? 'is-inserted-in-slot' : ''}`}
              style={
                {
                  '--cart-color': entry.shellColor,
                  '--cart-highlight': entry.shellHighlight,
                  '--cart-accent': entry.accentColor,
                } as React.CSSProperties
              }
              onClick={() => onSelectCartridge(entry)}
            >
              <div className="cart-top-grip">
                <span className="cart-grip-lines" />
                <span className="cart-header-emboss">GAME BOY COLOR</span>
              </div>

              <div className="cart-sticker-frame">
                {entry.labelArtUrl && (
                  <img
                    src={entry.labelArtUrl}
                    alt={entry.title}
                    className="cart-sticker-img"
                    draggable={false}
                  />
                )}
                <div className="cart-sticker-banner">
                  <span className="cart-year-tag">{entry.yearLabel}</span>
                  <strong className="cart-short-title">{entry.shortTitle}</strong>
                </div>
              </div>

              <div className="cart-footer-meta">
                <span className="cart-sram-pill">
                  {isInserted
                    ? 'IN CONSOLE SLOT'
                    : occupiedSlots > 0
                      ? `${occupiedSlots}/3 SRAM Saves`
                      : '3 Save Slots Ready'}
                </span>
                {entry.bookId === 'book_02' && book1CarryoverCount > 0 && (
                  <span className="cart-carryover-pill">+{book1CarryoverCount} Bk.1 Cards</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="future-slots-divider">
        <span>RESERVED SERIES SLOTS (YEARS 3–7)</span>
      </div>

      <div className="future-cartridges-strip">
        {futureEntries.map((entry) => (
          <div
            key={entry.slotNumber}
            id={`cartridge-locked-slot-${entry.slotNumber}`}
            className="locked-cartridge-slot"
            title={`${entry.title} — Coming Soon`}
          >
            <div className="locked-slot-top">
              <span className="locked-year">{entry.yearLabel}</span>
              <LockIcon size={12} />
            </div>
            <span className="locked-title">{entry.shortTitle}</span>
            <span className="locked-status">Coming Soon</span>
          </div>
        ))}
      </div>
    </section>
  );
};
