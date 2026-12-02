import React, { useCallback, useEffect, useState } from 'react';
import { gbcAudio } from './audio/gbcAudio';
import { CartridgeModal } from './components/CartridgeModal';
import { CartridgeShelf } from './components/CartridgeShelf';
import { HandheldConsole } from './components/HandheldConsole';
import { HubButton } from './components/HubButton';
import { GearIcon, PaletteSwatchIcon, SpeakerIcon } from './components/Icons';
import { SettingsModal } from './components/SettingsModal';
import { SHELL_THEMES, type AppSettings } from './config/appDefaults';
import {
  getCarryoverCardsFromBook1,
  loadBookSram,
  loadControlLayout,
  loadSettings,
  saveSettings,
  type CustomControlLayout,
} from './utils/storage';
import { SHELF_CARTRIDGES, type ShelfCartridgeEntry } from './wizarding-rpg-engine/cartridgeRegistry';
import type { BookId, BookSramData } from './wizarding-rpg-engine/types';

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [controlLayout, setControlLayout] = useState<CustomControlLayout>(() =>
    loadControlLayout()
  );
  const [sramSummary, setSramSummary] = useState<Record<BookId, BookSramData>>(() => ({
    book_01: loadBookSram('book_01'),
    book_02: loadBookSram('book_02'),
  }));
  const [book1CarryoverCount, setBook1CarryoverCount] = useState<number>(
    () => Object.keys(getCarryoverCardsFromBook1()).length
  );

  const [inspectEntry, setInspectEntry] = useState<ShelfCartridgeEntry | null>(null);
  const [insertingBookId, setInsertingBookId] = useState<BookId | null>(null);
  const [loadedBookId, setLoadedBookId] = useState<BookId | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    gbcAudio.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  const refreshSramState = useCallback(() => {
    setSramSummary({
      book_01: loadBookSram('book_01'),
      book_02: loadBookSram('book_02'),
    });
    setBook1CarryoverCount(Object.keys(getCarryoverCardsFromBook1()).length);
  }, []);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    gbcAudio.setEnabled(next.soundEnabled);
  };

  const handleCycleShell = () => {
    gbcAudio.unlock();
    gbcAudio.playSfx('cursor');
    const idx = SHELL_THEMES.findIndex((t) => t.id === settings.shellTheme);
    const nextTheme = SHELL_THEMES[(idx + 1) % SHELL_THEMES.length];
    handleUpdateSettings({ ...settings, shellTheme: nextTheme.id });
  };

  const handleSelectCartridge = (entry: ShelfCartridgeEntry) => {
    if (!entry.playable || !entry.bookId) return;
    gbcAudio.unlock();
    gbcAudio.playSfx('confirm');
    refreshSramState();
    setInspectEntry(entry);
  };

  const handleLoadAndPlay = (entry: ShelfCartridgeEntry) => {
    if (!entry.bookId) return;
    const targetBook = entry.bookId;
    gbcAudio.unlock();
    gbcAudio.playSfx('cartridgeInsert');
    setInspectEntry(null);
    setLoadedBookId(null);
    setInsertingBookId(targetBook);

    // Slide cartridge into top bay, then zoom camera smoothly to handheld & boot!
    window.setTimeout(() => {
      setIsZoomed(true);
    }, 240);

    window.setTimeout(() => {
      setInsertingBookId(null);
      setLoadedBookId(targetBook);
    }, 640);
  };

  const handleEjectCartridge = () => {
    gbcAudio.unlock();
    gbcAudio.playSfx('cartridgeEject');
    gbcAudio.setTrack('none');
    setLoadedBookId(null);
    setInsertingBookId(null);
    setIsZoomed(false);
    refreshSramState();
  };

  const handleQuickInspectBook = (bookId: BookId) => {
    const found = SHELF_CARTRIDGES.find((c) => c.bookId === bookId);
    if (found) handleSelectCartridge(found);
  };

  const handleFullStateRestored = () => {
    setSettings(loadSettings());
    setControlLayout(loadControlLayout());
    refreshSramState();
  };

  return (
    <div className="app-shell">
      {/* Persistent Top Sub-Hub Navigation Bar */}
      <header className="top-hud">
        <div className="hud-left">
          <HubButton />
          <h1 className="hud-brand-title">Hogwarts Pocket Chronicles</h1>
        </div>

        <div className="hud-right">
          <button
            id="hud-shell-btn"
            type="button"
            className="hud-btn hud-icon-btn"
            onClick={handleCycleShell}
            title="Switch Game Boy Color Shell Colorway"
            aria-label="Switch Game Boy Color Shell Colorway"
          >
            <PaletteSwatchIcon size={15} />
          </button>

          <button
            id="hud-sound-btn"
            type="button"
            className="hud-btn hud-icon-btn"
            onClick={() => {
              gbcAudio.unlock();
              handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled });
            }}
            title={settings.soundEnabled ? 'Mute Chiptune Audio' : 'Enable Chiptune Audio'}
            aria-label={settings.soundEnabled ? 'Mute Chiptune Audio' : 'Enable Chiptune Audio'}
          >
            <SpeakerIcon size={16} muted={!settings.soundEnabled} />
          </button>

          <button
            id="settings-open-btn"
            type="button"
            className="hud-btn hud-icon-btn"
            onClick={() => {
              gbcAudio.unlock();
              gbcAudio.playSfx('cursor');
              setSettingsOpen(true);
            }}
            title="Settings, How to Play & Parent Controls"
            aria-label="Open Settings"
          >
            <GearIcon size={16} />
          </button>
        </div>
      </header>

      {/* Main Sub-Hub Stage: Handheld Console + Cartridge Rack */}
      <main className={`hub-workspace ${isZoomed ? 'mode-zoomed' : 'mode-shelf'}`}>
        <HandheldConsole
          loadedBookId={loadedBookId}
          insertingBookId={insertingBookId}
          isZoomed={isZoomed}
          shellTheme={settings.shellTheme}
          lcdMode={settings.lcdMode}
          turboEnabled={settings.turboEnabled}
          hapticsEnabled={settings.hapticsEnabled}
          unlockAllMinigames={settings.unlockAllMinigames}
          controlLayout={controlLayout}
          onUpdateControlLayout={setControlLayout}
          onEject={handleEjectCartridge}
          onToggleTurbo={() =>
            handleUpdateSettings({ ...settings, turboEnabled: !settings.turboEnabled })
          }
          onToggleLcd={() =>
            handleUpdateSettings({
              ...settings,
              lcdMode: settings.lcdMode === 'lcd' ? 'sharp' : 'lcd',
            })
          }
          onCycleShell={handleCycleShell}
          onQuickInspectBook={handleQuickInspectBook}
          onSramChanged={refreshSramState}
        />

        <div className="shelf-column-wrapper">
          <CartridgeShelf
            loadedBookId={loadedBookId}
            insertingBookId={insertingBookId}
            sramSummary={sramSummary}
            book1CarryoverCount={book1CarryoverCount}
            onSelectCartridge={handleSelectCartridge}
          />
        </div>
      </main>

      {/* Cartridge Inspection & Load Modal */}
      <CartridgeModal
        entry={inspectEntry}
        sram={inspectEntry?.bookId ? sramSummary[inspectEntry.bookId] : null}
        book1CarryoverCount={book1CarryoverCount}
        onClose={() => setInspectEntry(null)}
        onLoadAndPlay={handleLoadAndPlay}
      />

      {/* Platform Settings, How to Play, Bugs & Ideas, and Parent PIN Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onFullStateRestored={handleFullStateRestored}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};

export default App;
