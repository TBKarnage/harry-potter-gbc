import React, { useEffect, useRef, useState } from 'react';
import { gbcAudio } from '../audio/gbcAudio';
import { SHELL_THEMES, type LcdMode, type ShellThemeId } from '../config/appDefaults';
import {
  DEFAULT_CONTROL_LAYOUT,
  saveControlLayout,
  type ControlWidgetId,
  type CustomControlLayout,
} from '../utils/storage';
import { SHELF_CARTRIDGES } from '../wizarding-rpg-engine/cartridgeRegistry';
import { WizardingRpgScreen, type WizardingRpgHandle } from '../wizarding-rpg-engine/WizardingRpgScreen';
import type { BookId, GbcButton } from '../wizarding-rpg-engine/types';
import { BoltIcon, EjectIcon, FullscreenIcon, LayoutMoveIcon } from './Icons';

interface HandheldConsoleProps {
  loadedBookId: BookId | null;
  insertingBookId: BookId | null;
  isZoomed: boolean;
  shellTheme: ShellThemeId;
  lcdMode: LcdMode;
  turboEnabled: boolean;
  hapticsEnabled: boolean;
  unlockAllMinigames: boolean;
  controlLayout: CustomControlLayout;
  onUpdateControlLayout: (next: CustomControlLayout) => void;
  onEject: () => void;
  onToggleTurbo: () => void;
  onToggleLcd: () => void;
  onCycleShell: () => void;
  onQuickInspectBook: (bookId: BookId) => void;
  onSramChanged: () => void;
}

const ALL_GBC_BUTTONS: GbcButton[] = [
  'UP',
  'DOWN',
  'LEFT',
  'RIGHT',
  'A',
  'B',
  'START',
  'SELECT',
];

function formatKeyCode(code: string): string {
  return code
    .replace(/^Key/, '')
    .replace(/^Arrow/, 'Arr')
    .replace(/^ShiftRight$/, 'RShift')
    .replace(/^ShiftLeft$/, 'LShift');
}

export const HandheldConsole: React.FC<HandheldConsoleProps> = ({
  loadedBookId,
  insertingBookId,
  isZoomed,
  shellTheme,
  lcdMode,
  turboEnabled,
  hapticsEnabled,
  unlockAllMinigames,
  controlLayout,
  onUpdateControlLayout,
  onEject,
  onToggleTurbo,
  onToggleLcd,
  onCycleShell,
  onQuickInspectBook,
  onSramChanged,
}) => {
  const rpgRef = useRef<WizardingRpgHandle | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);

  const [pressedVisual, setPressedVisual] = useState<Set<GbcButton>>(new Set());
  const [customizing, setCustomizing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(() => Math.round(gbcAudio.getVolume() * 100));
  const [showVolToast, setShowVolToast] = useState(false);
  const volToastTimerRef = useRef<number | null>(null);
  const [selectedWidget, setSelectedWidget] = useState<ControlWidgetId>('dpad');
  const [rebindingBtn, setRebindingBtn] = useState<GbcButton | null>(null);

  const activeFullscreen = isFullscreen && Boolean(loadedBookId);

  const updateVolume = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
    setVolume(clamped);
    gbcAudio.setVolume(clamped / 100);
    setShowVolToast(true);
    if (volToastTimerRef.current !== null) {
      window.clearTimeout(volToastTimerRef.current);
    }
    volToastTimerRef.current = window.setTimeout(() => {
      setShowVolToast(false);
    }, 1100);
  };

  useEffect(() => {
    if (!activeFullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [activeFullscreen]);

  const dragStateRef = useRef<{
    widget: ControlWidgetId;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  const activeTheme =
    SHELL_THEMES.find((t) => t.id === shellTheme) ?? SHELL_THEMES[0];

  const currentSlotBookId = insertingBookId ?? loadedBookId;
  const activeCartEntry = currentSlotBookId
    ? SHELF_CARTRIDGES.find((c) => c.bookId === currentSlotBookId)
    : undefined;

  const triggerPress = (btn: GbcButton) => {
    if (customizing) return;
    setPressedVisual((prev) => {
      if (prev.has(btn)) return prev;
      const next = new Set(prev);
      next.add(btn);
      return next;
    });
    rpgRef.current?.pressButton(btn);
  };

  const triggerRelease = (btn: GbcButton) => {
    setPressedVisual((prev) => {
      if (!prev.has(btn)) return prev;
      const next = new Set(prev);
      next.delete(btn);
      return next;
    });
    rpgRef.current?.releaseButton(btn);
  };

  // Keyboard bindings + rebinding capture
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (rebindingBtn) {
        e.preventDefault();
        const updated: CustomControlLayout = {
          ...controlLayout,
          keyBindings: {
            ...controlLayout.keyBindings,
            [rebindingBtn]: e.code,
          },
        };
        onUpdateControlLayout(updated);
        saveControlLayout(updated);
        setRebindingBtn(null);
        return;
      }

      if (!loadedBookId || customizing) return;

      const bindings = controlLayout.keyBindings;
      let matched: GbcButton | null = null;
      for (const btn of ALL_GBC_BUTTONS) {
        if (bindings[btn] === e.code) {
          matched = btn;
          break;
        }
      }
      // Helpful default WASD / Space / Backspace fallbacks if unbound
      if (!matched) {
        if (e.code === 'KeyW') matched = 'UP';
        else if (e.code === 'KeyS') matched = 'DOWN';
        else if (e.code === 'KeyA') matched = 'LEFT';
        else if (e.code === 'KeyD') matched = 'RIGHT';
        else if (e.code === 'Space') matched = 'A';
        else if (e.code === 'Backspace' || e.code === 'ShiftLeft') matched = 'SELECT';
      }

      if (matched) {
        e.preventDefault();
        triggerPress(matched);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const bindings = controlLayout.keyBindings;
      let matched: GbcButton | null = null;
      for (const btn of ALL_GBC_BUTTONS) {
        if (bindings[btn] === e.code) {
          matched = btn;
          break;
        }
      }
      if (!matched) {
        if (e.code === 'KeyW') matched = 'UP';
        else if (e.code === 'KeyS') matched = 'DOWN';
        else if (e.code === 'KeyA') matched = 'LEFT';
        else if (e.code === 'KeyD') matched = 'RIGHT';
        else if (e.code === 'Space') matched = 'A';
        else if (e.code === 'Backspace' || e.code === 'ShiftLeft') matched = 'SELECT';
      }
      if (matched) {
        triggerRelease(matched);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlLayout, loadedBookId, customizing, rebindingBtn]);

  // Standard Gamepad API polling
  useEffect(() => {
    if (!loadedBookId || customizing) return;
    const prevPadPressed = new Set<GbcButton>();
    let raf = 0;

    const poll = () => {
      try {
        const pads = navigator.getGamepads?.() ?? [];
        const pad = pads.find(Boolean);
        if (pad) {
          const activeNow = new Set<GbcButton>();
          if (pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.45) activeNow.add('UP');
          if (pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.45) activeNow.add('DOWN');
          if (pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.45) activeNow.add('LEFT');
          if (pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.45) activeNow.add('RIGHT');
          if (pad.buttons[0]?.pressed || pad.buttons[1]?.pressed) activeNow.add('A');
          if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) activeNow.add('B');
          if (pad.buttons[8]?.pressed) activeNow.add('SELECT');
          if (pad.buttons[9]?.pressed) activeNow.add('START');

          for (const b of ALL_GBC_BUTTONS) {
            if (activeNow.has(b) && !prevPadPressed.has(b)) {
              prevPadPressed.add(b);
              triggerPress(b);
            } else if (!activeNow.has(b) && prevPadPressed.has(b)) {
              prevPadPressed.delete(b);
              triggerRelease(b);
            }
          }
        }
      } catch {
        // Ignore gamepad sandbox errors
      }
      raf = window.requestAnimationFrame(poll);
    };
    raf = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedBookId, customizing]);

  // Drag-and-Drop Widget Positioning inside .gbc-controls-deck
  const startWidgetDrag = (widget: ControlWidgetId, e: React.PointerEvent<HTMLElement>) => {
    if (!customizing) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedWidget(widget);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      widget,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: controlLayout.widgets[widget].xPct,
      origYPct: controlLayout.widgets[widget].yPct,
    };
  };

  const moveWidgetDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    const deck = deckRef.current;
    if (!drag || !deck || !customizing) return;
    const rect = deck.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    const nextX = Math.round(Math.max(12, Math.min(88, drag.origXPct + dxPct)) * 10) / 10;
    const nextY = Math.round(Math.max(15, Math.min(90, drag.origYPct + dyPct)) * 10) / 10;

    const updated: CustomControlLayout = {
      ...controlLayout,
      widgets: {
        ...controlLayout.widgets,
        [drag.widget]: {
          ...controlLayout.widgets[drag.widget],
          xPct: nextX,
          yPct: nextY,
        },
      },
    };
    onUpdateControlLayout(updated);
  };

  const endWidgetDrag = () => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    saveControlLayout(controlLayout);
  };

  const handleScaleChange = (newScale: number) => {
    const clamped = Math.round(Math.max(0.7, Math.min(1.45, newScale)) * 100) / 100;
    const updated: CustomControlLayout = {
      ...controlLayout,
      widgets: {
        ...controlLayout.widgets,
        [selectedWidget]: {
          ...controlLayout.widgets[selectedWidget],
          scale: clamped,
        },
      },
    };
    onUpdateControlLayout(updated);
    saveControlLayout(updated);
  };

  const handleResetLayout = () => {
    const fresh: CustomControlLayout = JSON.parse(
      JSON.stringify(DEFAULT_CONTROL_LAYOUT)
    ) as CustomControlLayout;
    onUpdateControlLayout(fresh);
    saveControlLayout(fresh);
  };

  const bindTouchButton = (btn: GbcButton) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (customizing) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      triggerPress(btn);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (customizing) return;
      e.preventDefault();
      triggerRelease(btn);
    },
    onPointerCancel: () => {
      if (!customizing) triggerRelease(btn);
    },
  });

  return (
    <div
      className={`handheld-stage ${isZoomed ? 'is-zoomed' : 'is-shelf-view'} ${activeFullscreen ? 'is-fullscreen' : ''}`}
    >
      {/* Outer Bezel Utility Bar (Eject, Full Screen, Customize Controls, Turbo, LCD) */}
      <div className="bezel-utility-bar" role="toolbar" aria-label="Handheld Console Controls">
        {isZoomed || loadedBookId ? (
          <button
            id="eject-cartridge-btn"
            type="button"
            className="bezel-chip-btn is-eject"
            onClick={() => {
              setCustomizing(false);
              setIsFullscreen(false);
              onEject();
            }}
          >
            <EjectIcon size={14} />
            <span>Eject / Change Game</span>
          </button>
        ) : (
          <button
            id="cycle-shell-btn"
            type="button"
            className="bezel-chip-btn"
            onClick={onCycleShell}
            title="Cycle Game Boy Color Shell Theme"
          >
            <span>Shell: {activeTheme.shortLabel}</span>
          </button>
        )}

        {(isZoomed || loadedBookId) && (
          <button
            id="fullscreen-toggle-btn"
            type="button"
            className={`bezel-chip-btn ${activeFullscreen ? 'is-active' : ''}`}
            onClick={() => {
              setCustomizing(false);
              setIsFullscreen((v) => !v);
            }}
            title={activeFullscreen ? 'Exit Full Screen (Esc)' : 'Expand Game to Fill Screen'}
          >
            <FullscreenIcon size={13} active={activeFullscreen} />
            <span>{activeFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>
        )}

        {!activeFullscreen && (
          <button
            id="customize-controls-btn"
            type="button"
            className={`bezel-chip-btn ${customizing ? 'is-active' : ''}`}
            onClick={() => {
              setRebindingBtn(null);
              setCustomizing((v) => !v);
            }}
          >
            <LayoutMoveIcon size={14} />
            <span>{customizing ? 'Done Customizing' : 'Customize Layout'}</span>
          </button>
        )}

        <button
          id="bezel-turbo-btn"
          type="button"
          className={`bezel-chip-btn ${turboEnabled ? 'is-active' : ''}`}
          onClick={onToggleTurbo}
          title="Toggle 2x Turbo Speed"
        >
          <BoltIcon size={13} />
          <span>2x</span>
        </button>

        <button
          id="bezel-lcd-btn"
          type="button"
          className="bezel-chip-btn"
          onClick={onToggleLcd}
          title="Switch between Sharp Pixel mode and Authentic GBC LCD Grid"
        >
          <span>{lcdMode === 'lcd' ? 'LCD' : 'Sharp'}</span>
        </button>
      </div>

      {/* Top Physical Cartridge Slot & Slide-In Animation */}
      <div className="gbc-top-slot-bay" aria-hidden="true">
        {activeCartEntry && (
          <div
            className={`inserted-cartridge-lip ${insertingBookId ? 'is-sliding-in' : 'is-locked-in'}`}
            style={{ '--cart-color': activeCartEntry.shellColor } as React.CSSProperties}
          >
            <span className="lip-title">{activeCartEntry.shortTitle.toUpperCase()}</span>
          </div>
        )}
      </div>

      {/* Physical Game Boy Color Shell + Side Hardware Controls */}
      <div className="gbc-shell-frame">
        {/* Authentic Left-Edge Knurled Volume Wheel (non-fullscreen) */}
        {!activeFullscreen && (
          <div
            className="gbc-side-volume-wheel"
            title={`Volume: ${volume}% (Drag or scroll wheel)`}
            onWheel={(e) => {
              e.preventDefault();
              updateVolume(volume + (e.deltaY < 0 ? 8 : -8));
            }}
          >
            <input
              id="gbc-volume-wheel"
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              aria-label="Game Boy Color Volume Wheel"
              className="gbc-volume-input"
              onChange={(e) => updateVolume(Number(e.target.value))}
            />
            <div
              className="gbc-volume-knurl"
              style={{ backgroundPositionY: `${Math.round(volume * 0.6)}px` }}
              aria-hidden="true"
            />
            <span className="gbc-side-hw-tag">VOL</span>
            {showVolToast && <span className="gbc-vol-toast">{volume}%</span>}
          </div>
        )}

        {/* Authentic Right-Edge Physical Power Slide Switch (non-fullscreen) */}
        {!activeFullscreen && (
          <button
            id="gbc-side-power-switch"
            type="button"
            className={`gbc-side-power-switch ${loadedBookId ? 'is-on' : ''}`}
            title={loadedBookId ? 'Power Switch (ON) — Click to Power Off / Eject' : 'Power Switch (OFF)'}
            aria-label={loadedBookId ? 'Power Off Console' : 'Console Power Switch'}
            onClick={() => {
              if (loadedBookId) {
                setCustomizing(false);
                setIsFullscreen(false);
                onEject();
              }
            }}
          >
            <span className="power-switch-nub" />
            <span className="gbc-side-hw-tag">PWR</span>
          </button>
        )}

        <div
          id="gbc-console-shell"
          className={`gbc-shell ${activeTheme.translucent ? 'is-translucent' : ''} ${customizing ? 'is-customizing' : ''}`}
          style={
            {
              '--shell-bg': activeTheme.shellBg,
              '--shell-border': activeTheme.shellBorder,
              '--shell-shadow': activeTheme.shellShadow,
              '--btn-accent-a': activeTheme.buttonAccentA,
              '--btn-accent-b': activeTheme.buttonAccentB,
            } as React.CSSProperties
          }
        >
          {/* Subtle PCB traces visible under Atomic Purple translucent shell */}
          {activeTheme.translucent && <div className="gbc-pcb-traces" aria-hidden="true" />}

          {/* Upper Screen Lens Bezel */}
          <div className="gbc-lens-bezel">
            <div className="gbc-power-indicator">
              <div className="power-led-row">
                <span className={`power-led ${loadedBookId ? 'is-on' : ''}`} />
                <span className="power-waves" aria-hidden="true">)))</span>
              </div>
              <span className="power-label">POWER</span>
            </div>

          <div className="gbc-screen-well">
            {loadedBookId ? (
              <WizardingRpgScreen
                ref={rpgRef}
                bookId={loadedBookId}
                lcdMode={lcdMode}
                turboEnabled={turboEnabled}
                hapticsEnabled={hapticsEnabled}
                unlockAllMinigames={unlockAllMinigames}
                onSramChanged={onSramChanged}
              />
            ) : (
              <div className="gbc-standby-screen">
                <p className="standby-logo">HOGWARTS POCKET CHRONICLES</p>
                <p className="standby-hint">
                  {insertingBookId
                    ? 'LOCKING CARTRIDGE INTO SLOT...'
                    : 'Select a cartridge on the shelf to inspect & play!'}
                </p>
                {!insertingBookId && (
                  <div className="standby-quick-picks">
                    <button
                      type="button"
                      className="standby-pick-btn"
                      onClick={() => onQuickInspectBook('book_01')}
                    >
                      Book 1: Sorcerer&apos;s Stone
                    </button>
                    <button
                      type="button"
                      className="standby-pick-btn"
                      onClick={() => onQuickInspectBook('book_02')}
                    >
                      Book 2: Chamber of Secrets
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="gbc-lens-wordmark" aria-hidden="true">
            <span className="wordmark-gb">GAME BOY</span>
            <span className="wordmark-c1">C</span>
            <span className="wordmark-c2">O</span>
            <span className="wordmark-c3">L</span>
            <span className="wordmark-c4">O</span>
            <span className="wordmark-c5">R</span>
          </div>
        </div>

        {/* Customize Controls Drawer (when Customize Layout is active) */}
        {customizing && (
          <div className="customize-drawer" role="region" aria-label="Control Layout Customizer">
            <div className="customize-row-top">
              <span className="customize-badge">
                Drag controls below • Selected: <strong>{selectedWidget.toUpperCase()}</strong>
              </span>
              <button
                id="reset-controls-btn"
                type="button"
                className="customize-mini-btn"
                onClick={handleResetLayout}
              >
                Reset Default
              </button>
            </div>

            <label className="customize-scale-row">
              <span>Size ({Math.round(controlLayout.widgets[selectedWidget].scale * 100)}%)</span>
              <input
                id="widget-scale-slider"
                type="range"
                min="0.7"
                max="1.45"
                step="0.05"
                value={controlLayout.widgets[selectedWidget].scale}
                onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
              />
            </label>

            <div className="keybind-grid">
              {ALL_GBC_BUTTONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`keybind-pill ${rebindingBtn === b ? 'is-listening' : ''}`}
                  onClick={() => setRebindingBtn(rebindingBtn === b ? null : b)}
                >
                  <span>{b}:</span>
                  <strong>
                    {rebindingBtn === b ? 'Press Key...' : formatKeyCode(controlLayout.keyBindings[b])}
                  </strong>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Lower Physical Control Deck (Draggable & Resizable!) */}
        <div ref={deckRef} className="gbc-controls-deck">
          {/* D-Pad Widget */}
          <div
            id="widget-dpad"
            className={`control-widget dpad-widget ${customizing && selectedWidget === 'dpad' ? 'is-selected-widget' : ''}`}
            style={{
              left: `${controlLayout.widgets.dpad.xPct}%`,
              top: `${controlLayout.widgets.dpad.yPct}%`,
              transform: `translate(-50%, -50%) scale(${controlLayout.widgets.dpad.scale})`,
            }}
            onPointerDown={(e) => startWidgetDrag('dpad', e)}
            onPointerMove={moveWidgetDrag}
            onPointerUp={endWidgetDrag}
          >
            <div className="dpad-cross">
              <button
                id="gbc-btn-UP"
                type="button"
                aria-label="D-Pad Up"
                className={`dpad-arm arm-up ${pressedVisual.has('UP') ? 'is-pressed' : ''}`}
                {...bindTouchButton('UP')}
              >
                <span className="dpad-arrow">▲</span>
              </button>
              <button
                id="gbc-btn-LEFT"
                type="button"
                aria-label="D-Pad Left"
                className={`dpad-arm arm-left ${pressedVisual.has('LEFT') ? 'is-pressed' : ''}`}
                {...bindTouchButton('LEFT')}
              >
                <span className="dpad-arrow">◀</span>
              </button>
              <div className="dpad-pivot" aria-hidden="true" />
              <button
                id="gbc-btn-RIGHT"
                type="button"
                aria-label="D-Pad Right"
                className={`dpad-arm arm-right ${pressedVisual.has('RIGHT') ? 'is-pressed' : ''}`}
                {...bindTouchButton('RIGHT')}
              >
                <span className="dpad-arrow">▶</span>
              </button>
              <button
                id="gbc-btn-DOWN"
                type="button"
                aria-label="D-Pad Down"
                className={`dpad-arm arm-down ${pressedVisual.has('DOWN') ? 'is-pressed' : ''}`}
                {...bindTouchButton('DOWN')}
              >
                <span className="dpad-arrow">▼</span>
              </button>
            </div>
          </div>

          {/* B Button Widget */}
          <div
            id="widget-b"
            className={`control-widget action-widget ${customizing && selectedWidget === 'b' ? 'is-selected-widget' : ''}`}
            style={{
              left: `${controlLayout.widgets.b.xPct}%`,
              top: `${controlLayout.widgets.b.yPct}%`,
              transform: `translate(-50%, -50%) scale(${controlLayout.widgets.b.scale})`,
            }}
            onPointerDown={(e) => startWidgetDrag('b', e)}
            onPointerMove={moveWidgetDrag}
            onPointerUp={endWidgetDrag}
          >
            <button
              id="gbc-btn-B"
              type="button"
              className={`gbc-round-btn btn-b ${pressedVisual.has('B') ? 'is-pressed' : ''}`}
              {...bindTouchButton('B')}
            >
              B
            </button>
          </div>

          {/* A Button Widget */}
          <div
            id="widget-a"
            className={`control-widget action-widget ${customizing && selectedWidget === 'a' ? 'is-selected-widget' : ''}`}
            style={{
              left: `${controlLayout.widgets.a.xPct}%`,
              top: `${controlLayout.widgets.a.yPct}%`,
              transform: `translate(-50%, -50%) scale(${controlLayout.widgets.a.scale})`,
            }}
            onPointerDown={(e) => startWidgetDrag('a', e)}
            onPointerMove={moveWidgetDrag}
            onPointerUp={endWidgetDrag}
          >
            <button
              id="gbc-btn-A"
              type="button"
              className={`gbc-round-btn btn-a ${pressedVisual.has('A') ? 'is-pressed' : ''}`}
              {...bindTouchButton('A')}
            >
              A
            </button>
          </div>

          {/* SELECT Pill Widget */}
          <div
            id="widget-select"
            className={`control-widget meta-widget ${customizing && selectedWidget === 'select' ? 'is-selected-widget' : ''}`}
            style={{
              left: `${controlLayout.widgets.select.xPct}%`,
              top: `${controlLayout.widgets.select.yPct}%`,
              transform: `translate(-50%, -50%) scale(${controlLayout.widgets.select.scale})`,
            }}
            onPointerDown={(e) => startWidgetDrag('select', e)}
            onPointerMove={moveWidgetDrag}
            onPointerUp={endWidgetDrag}
          >
            <button
              id="gbc-btn-SELECT"
              type="button"
              className={`gbc-meta-pill ${pressedVisual.has('SELECT') ? 'is-pressed' : ''}`}
              {...bindTouchButton('SELECT')}
            >
              <span className="pill-rubber" />
              <span className="pill-caption">SELECT</span>
            </button>
          </div>

          {/* START Pill Widget */}
          <div
            id="widget-start"
            className={`control-widget meta-widget ${customizing && selectedWidget === 'start' ? 'is-selected-widget' : ''}`}
            style={{
              left: `${controlLayout.widgets.start.xPct}%`,
              top: `${controlLayout.widgets.start.yPct}%`,
              transform: `translate(-50%, -50%) scale(${controlLayout.widgets.start.scale})`,
            }}
            onPointerDown={(e) => startWidgetDrag('start', e)}
            onPointerMove={moveWidgetDrag}
            onPointerUp={endWidgetDrag}
          >
            <button
              id="gbc-btn-START"
              type="button"
              className={`gbc-meta-pill ${pressedVisual.has('START') ? 'is-pressed' : ''}`}
              {...bindTouchButton('START')}
            >
              <span className="pill-rubber" />
              <span className="pill-caption">START</span>
            </button>
          </div>

          {/* Classic Bottom-Right Speaker Grille */}
          <div className="gbc-speaker-grille" aria-hidden="true">
            {Array.from({ length: 16 }).map((_, i) => (
              <span key={i} className="speaker-hole" />
            ))}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
