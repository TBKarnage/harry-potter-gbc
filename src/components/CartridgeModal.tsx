import React from 'react';
import { CARTRIDGES, type ShelfCartridgeEntry } from '../wizarding-rpg-engine/cartridgeRegistry';
import { getFolioCompletionSummary } from '../wizarding-rpg-engine/engineLogic';
import type { BookSramData } from '../wizarding-rpg-engine/types';
import { CartridgeIcon, CloseIcon } from './Icons';

interface CartridgeModalProps {
  entry: ShelfCartridgeEntry | null;
  sram: BookSramData | null;
  book1CarryoverCount: number;
  onClose: () => void;
  onLoadAndPlay: (entry: ShelfCartridgeEntry) => void;
}

export const CartridgeModal: React.FC<CartridgeModalProps> = ({
  entry,
  sram,
  book1CarryoverCount,
  onClose,
  onLoadAndPlay,
}) => {
  if (!entry || !entry.bookId) return null;
  const cart = CARTRIDGES[entry.bookId];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cartridge-modal-title"
      onClick={onClose}
    >
      <div
        className="cartridge-modal-card"
        style={{ '--modal-accent': entry.accentColor } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          id="cartridge-modal-close"
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close cartridge details"
        >
          <CloseIcon size={18} />
        </button>

        <div className="cartridge-modal-layout">
          <div
            className="modal-cartridge-showcase"
            style={
              {
                '--cart-color': entry.shellColor,
                '--cart-highlight': entry.shellHighlight,
              } as React.CSSProperties
            }
          >
            <div className="showcase-cart-body">
              <div className="showcase-cart-header">GAME BOY COLOR</div>
              <div className="showcase-sticker">
                {entry.labelArtUrl && (
                  <img src={entry.labelArtUrl} alt={entry.title} className="showcase-art" />
                )}
              </div>
              <div className="showcase-arrow" />
            </div>
          </div>

          <div className="modal-cartridge-info">
            <span className="modal-year-badge">
              {entry.yearLabel} • GBC RPG CARTRIDGE
            </span>
            <h2 id="cartridge-modal-title" className="modal-book-title">
              {entry.title}
            </h2>
            <p className="modal-synopsis">{entry.synopsis}</p>

            <ul className="modal-highlights">
              {entry.featureHighlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            {entry.bookId === 'book_02' && book1CarryoverCount > 0 && (
              <div className="carryover-callout">
                <strong>Cross-Book SRAM Link Active:</strong> {book1CarryoverCount} Wizard Card(s)
                from your <em>Sorcerer&apos;s Stone</em> SRAM will automatically import into new{' '}
                <em>Chamber of Secrets</em> files!
              </div>
            )}

            {sram && (
              <div className="modal-sram-preview">
                <span className="sram-preview-heading">3-Slot Virtual SRAM Status:</span>
                <div className="sram-slots-mini">
                  {sram.slots.map((slot, idx) => {
                    if (!slot) {
                      return (
                        <div key={idx} className="sram-mini-pill is-empty">
                          <span>Slot {idx + 1}</span>
                          <strong>EMPTY</strong>
                        </div>
                      );
                    }
                    const folio = getFolioCompletionSummary(cart, slot);
                    return (
                      <div key={idx} className="sram-mini-pill is-used">
                        <span>
                          Slot {idx + 1} • Ch.{slot.chapterNumber}
                        </span>
                        <strong>Folio {folio.overallPct}%</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="modal-actions-row">
              <button
                id="load-cartridge-play-btn"
                type="button"
                className="primary-gold-btn"
                onClick={() => onLoadAndPlay(entry)}
              >
                <CartridgeIcon size={17} />
                <span>Load Cartridge &amp; Play</span>
              </button>
              <button type="button" className="secondary-wood-btn" onClick={onClose}>
                Back to Shelf
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
