import React, { useState } from 'react';
import {
  APP_VERSION,
  GAME_NAME,
  SHELL_THEMES,
  type AppSettings,
  type ShellThemeId,
} from '../config/appDefaults';
import {
  clearFeedbackReports,
  exportFullBackupCode,
  importFullBackupCode,
  loadFeedbackReports,
  resetAllGameProgress,
  saveFeedbackReport,
  type FeedbackReport,
} from '../utils/storage';
import { BugReportIcon, CloseIcon, LockIcon, SparkleIdeaIcon } from './Icons';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onFullStateRestored: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'howto' | 'feedback' | 'parent';

const BUG_CATEGORIES = [
  { id: 'controls', title: 'Buttons / Controls', desc: 'D-Pad or A/B felt stuck' },
  { id: 'battle', title: 'Spell / Battle', desc: 'Something odd in a duel' },
  { id: 'map', title: 'Map / Doorway', desc: 'Could not find where to go' },
  { id: 'sound', title: 'Sound / Screen', desc: 'Music or display glitch' },
];

const ACTIVITY_PILLS = [
  'Exploring Hogwarts',
  'Casting Spells in Battle',
  'Playing a Minigame',
  'Checking Folios / Saves',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onUpdateSettings,
  onFullStateRestored,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [backupCode, setBackupCode] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [confirmResetStep, setConfirmResetStep] = useState(0);

  // Bugs & Ideas state
  const [fbKind, setFbKind] = useState<'bug' | 'idea'>('bug');
  const [fbCategory, setFbCategory] = useState(BUG_CATEGORIES[0].title);
  const [fbActivity, setFbActivity] = useState(ACTIVITY_PILLS[0]);
  const [fbNote, setFbNote] = useState('');
  const [fbSentMsg, setFbSentMsg] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);

  // Parent PIN state (NEVER display or hint default PIN!)
  const [pinInput, setPinInput] = useState('');
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinError, setPinError] = useState('');
  const [newPinDraft, setNewPinDraft] = useState('');
  const [reports, setReports] = useState<FeedbackReport[]>(() => loadFeedbackReports());

  if (!isOpen) return null;

  const patchSetting = <K extends keyof AppSettings>(key: K, val: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  const handleExportBackup = () => {
    const code = exportFullBackupCode();
    setBackupCode(code);
    try {
      void navigator.clipboard?.writeText(code);
      setBackupNotice('Backup code generated & copied to clipboard!');
    } catch {
      setBackupNotice('Backup code ready below — copy to save!');
    }
  };

  const handleImportBackup = () => {
    if (!backupCode.trim()) {
      setBackupNotice('Paste a backup code first.');
      return;
    }
    const ok = importFullBackupCode(backupCode);
    if (ok) {
      setBackupNotice('Save backup restored! Reloading SRAM & preferences...');
      onFullStateRestored();
    } else {
      setBackupNotice('Invalid backup code — please check and try again.');
    }
  };

  const handleResetAll = () => {
    if (confirmResetStep === 0) {
      setConfirmResetStep(1);
      return;
    }
    resetAllGameProgress();
    setConfirmResetStep(0);
    setBackupNotice('All SRAM slots and custom controls have been reset.');
    onFullStateRestored();
  };

  const handleVoiceDictation = () => {
    const WinSpeech = (
      window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
      }
    );
    const Rec = WinSpeech.SpeechRecognition || WinSpeech.webkitSpeechRecognition;
    if (!Rec) {
      setFbSentMsg('Voice dictation is not supported in this browser.');
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = 'en-US';
      setListeningVoice(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setFbNote((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setListeningVoice(false);
      rec.onend = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: FeedbackReport = {
      id: `${Date.now()}`,
      kind: fbKind,
      category: fbKind === 'bug' ? fbCategory : 'Game Idea',
      activity: fbActivity,
      note: fbNote.trim() || '(No extra note)',
      createdAt: new Date().toLocaleString(),
    };
    const updated = saveFeedbackReport(entry);
    setReports(updated);
    setFbNote('');
    setFbSentMsg('Saved to inbox! Thank you for helping improve Hogwarts Pocket Chronicles!');

    if (settings.parentWebhookUrl) {
      try {
        await fetch(settings.parentWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: GAME_NAME,
            version: APP_VERSION,
            ...entry,
          }),
        });
      } catch {
        // Offline-safe local inbox already saved
      }
    }
  };

  const handleUnlockParent = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === settings.parentPin) {
      setPinUnlocked(true);
      setPinError('');
      setPinInput('');
      setReports(loadFeedbackReports());
    } else {
      setPinError('Incorrect PIN.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div className="settings-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2 id="settings-modal-title">Settings &amp; Wizard&apos;s Guide</h2>
          <button
            id="settings-close-btn"
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close Settings"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="settings-tabs-bar" role="tablist">
          <button
            id="settings-tab-general"
            type="button"
            role="tab"
            aria-selected={tab === 'general'}
            className={`settings-tab-btn ${tab === 'general' ? 'is-active' : ''}`}
            onClick={() => setTab('general')}
          >
            Settings
          </button>
          <button
            id="settings-tab-howto"
            type="button"
            role="tab"
            aria-selected={tab === 'howto'}
            className={`settings-tab-btn ${tab === 'howto' ? 'is-active' : ''}`}
            onClick={() => setTab('howto')}
          >
            How to Play
          </button>
          <button
            id="settings-tab-feedback"
            type="button"
            role="tab"
            aria-selected={tab === 'feedback'}
            className={`settings-tab-btn ${tab === 'feedback' ? 'is-active' : ''}`}
            onClick={() => setTab('feedback')}
          >
            Bugs &amp; Ideas
          </button>
          <button
            id="settings-tab-parent"
            type="button"
            role="tab"
            aria-selected={tab === 'parent'}
            className={`settings-tab-btn ${tab === 'parent' ? 'is-active' : ''}`}
            onClick={() => setTab('parent')}
          >
            <LockIcon size={13} />
            <span>Parent</span>
          </button>
        </div>

        <div className="settings-body">
          {tab === 'general' && (
            <div className="settings-section-stack">
              <div className="toggle-row">
                <div>
                  <strong>4-Channel Chiptune Sound &amp; SFX</strong>
                  <p>Authentic Game Boy Color melodies and spell effects</p>
                </div>
                <button
                  id="toggle-sound-btn"
                  type="button"
                  className={`pill-switch ${settings.soundEnabled ? 'is-on' : ''}`}
                  onClick={() => patchSetting('soundEnabled', !settings.soundEnabled)}
                >
                  {settings.soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="toggle-row">
                <div>
                  <strong>Haptic Vibration Feedback</strong>
                  <p>Tactile buzz on mobile &amp; gamepad button presses and spell hits</p>
                </div>
                <button
                  id="toggle-haptics-btn"
                  type="button"
                  className={`pill-switch ${settings.hapticsEnabled ? 'is-on' : ''}`}
                  onClick={() => patchSetting('hapticsEnabled', !settings.hapticsEnabled)}
                >
                  {settings.hapticsEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="toggle-row">
                <div>
                  <strong>Authentic GBC Dot-Matrix LCD Grid</strong>
                  <p>Switch between nostalgic pixel sub-grid and crisp Sharp Pixel</p>
                </div>
                <button
                  id="toggle-lcd-btn"
                  type="button"
                  className={`pill-switch ${settings.lcdMode === 'lcd' ? 'is-on' : ''}`}
                  onClick={() =>
                    patchSetting('lcdMode', settings.lcdMode === 'lcd' ? 'sharp' : 'lcd')
                  }
                >
                  {settings.lcdMode === 'lcd' ? 'LCD' : 'SHARP'}
                </button>
              </div>

              <div className="toggle-row">
                <div>
                  <strong>2x Turbo Walk &amp; Battle Speed</strong>
                  <p>Doubles overworld movement and animation speed</p>
                </div>
                <button
                  id="toggle-turbo-btn"
                  type="button"
                  className={`pill-switch ${settings.turboEnabled ? 'is-on' : ''}`}
                  onClick={() => patchSetting('turboEnabled', !settings.turboEnabled)}
                >
                  {settings.turboEnabled ? '2X ON' : '1X'}
                </button>
              </div>

              <div className="toggle-row">
                <div>
                  <strong>Unlock All Arcade Minigames</strong>
                  <p>Play all 16 Book 1 &amp; Book 2 arcade modes right from the Main Menu</p>
                </div>
                <button
                  id="toggle-unlock-minigames-btn"
                  type="button"
                  className={`pill-switch ${settings.unlockAllMinigames ? 'is-on' : ''}`}
                  onClick={() =>
                    patchSetting('unlockAllMinigames', !settings.unlockAllMinigames)
                  }
                >
                  {settings.unlockAllMinigames ? 'ALL OPEN' : 'STORY'}
                </button>
              </div>

              <div className="shell-picker-box">
                <strong>Console Shell Colorway:</strong>
                <div className="shell-swatches-grid">
                  {SHELL_THEMES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`shell-choice-chip ${settings.shellTheme === st.id ? 'is-selected' : ''}`}
                      onClick={() => patchSetting('shellTheme', st.id as ShellThemeId)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: st.shellBg, borderColor: st.shellBorder }}
                      />
                      <span>{st.shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="backup-box">
                <strong>SRAM Save Backup &amp; Restore (All Books)</strong>
                <div className="backup-btn-row">
                  <button
                    id="export-backup-btn"
                    type="button"
                    className="secondary-wood-btn"
                    onClick={handleExportBackup}
                  >
                    Copy Save Code
                  </button>
                  <button
                    id="import-backup-btn"
                    type="button"
                    className="secondary-wood-btn"
                    onClick={handleImportBackup}
                  >
                    Import Save Code
                  </button>
                </div>
                <textarea
                  id="backup-code-textarea"
                  rows={2}
                  value={backupCode}
                  onChange={(e) => setBackupCode(e.target.value)}
                  placeholder="Paste Base64 SRAM backup code here or click Copy Save Code..."
                />
                {backupNotice && <p className="backup-notice">{backupNotice}</p>}
              </div>

              <div className="danger-reset-box">
                <div>
                  <strong>Start Over / Reset All SRAM</strong>
                  <p>Clears Book 1 &amp; Book 2 save slots and custom button positions</p>
                </div>
                <button
                  id="reset-all-progress-btn"
                  type="button"
                  className={`danger-btn ${confirmResetStep === 1 ? 'is-confirming' : ''}`}
                  onClick={handleResetAll}
                >
                  {confirmResetStep === 1 ? 'Tap Again to Confirm Erase' : 'Reset All'}
                </button>
              </div>
            </div>
          )}

          {tab === 'howto' && (
            <div className="howto-guide">
              <div className="guide-card">
                <h3>1. Loading Cartridges &amp; Saving</h3>
                <p>
                  Tap <strong>Book 1: The Sorcerer&apos;s Stone</strong> or{' '}
                  <strong>Book 2: The Chamber of Secrets</strong> on the wooden shelf and press{' '}
                  <strong>Load Cartridge &amp; Play</strong>. Each book has{' '}
                  <strong>3 Virtual SRAM Save Slots</strong>. Press <strong>START</strong> anytime in
                  the overworld to save, or press <strong>Eject / Change Game</strong> on the bezel
                  to switch cartridges!
                </p>
              </div>

              <div className="guide-card">
                <h3>2. Touch, Keyboard &amp; Gamepad Controls</h3>
                <ul>
                  <li>
                    <strong>D-Pad (Arrows / WASD):</strong> Walk, steer broomsticks, &amp; navigate
                    menus.
                  </li>
                  <li>
                    <strong>A Button (Z / Space):</strong> Talk to NPCs, search chests/dressers/wall
                    holes, &amp; confirm spells.
                  </li>
                  <li>
                    <strong>B Button (X):</strong> Cancel/back, or crouch under the Invisibility
                    Cloak in stealth minigames.
                  </li>
                  <li>
                    <strong>SELECT (Shift):</strong> Toggle the chapter objective &amp; location
                    banner (or switch tabs inside the Pause Menu).
                  </li>
                  <li>
                    <strong>START (Enter):</strong> Open Status/Equip, categorized Items, the Three
                    Folios, &amp; Save Game.
                  </li>
                </ul>
                <p>
                  Tip: Tap <strong>Customize Layout</strong> above the console to drag, resize, or
                  rebind any control!
                </p>
              </div>

              <div className="guide-card">
                <h3>3. Turn-Based Duels, Folios &amp; Book 1 → 2 Carryover</h3>
                <p>
                  Cast <strong>Informous (0 MP)</strong> to log monster HP and weaknesses into{' '}
                  <strong>Folio Bruti</strong>. Level up and open gold Dueling Chests to unlock{' '}
                  <strong>Uno / Duo / Tria</strong> spell tiers! Harry&apos;s{' '}
                  <strong>Folio Triplicus</strong> 3-card combos consume Common/Uncommon cards while{' '}
                  <strong>preserving Gold-Border Rare cards forever</strong>. All Wizard Cards saved
                  in Book 1 automatically import when you start Book 2!
                </p>
              </div>
            </div>
          )}

          {tab === 'feedback' && (
            <form className="feedback-form" onSubmit={handleSubmitFeedback}>
              <div className="fb-kind-toggle">
                <button
                  type="button"
                  className={`fb-kind-btn ${fbKind === 'bug' ? 'is-active' : ''}`}
                  onClick={() => setFbKind('bug')}
                >
                  <BugReportIcon size={16} />
                  <span>Report a Bug</span>
                </button>
                <button
                  type="button"
                  className={`fb-kind-btn ${fbKind === 'idea' ? 'is-active' : ''}`}
                  onClick={() => setFbKind('idea')}
                >
                  <SparkleIdeaIcon size={16} />
                  <span>Share an Idea</span>
                </button>
              </div>

              {fbKind === 'bug' && (
                <div>
                  <label className="fb-label">What felt wrong?</label>
                  <div className="fb-cards-grid">
                    {BUG_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`fb-choice-card ${fbCategory === cat.title ? 'is-picked' : ''}`}
                        onClick={() => setFbCategory(cat.title)}
                      >
                        <strong>{cat.title}</strong>
                        <span>{cat.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="fb-label">What were you doing right before?</label>
                <div className="fb-pills-row">
                  {ACTIVITY_PILLS.map((act) => (
                    <button
                      key={act}
                      type="button"
                      className={`fb-pill ${fbActivity === act ? 'is-picked' : ''}`}
                      onClick={() => setFbActivity(act)}
                    >
                      {act}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="fb-note-header">
                  <label htmlFor="fb-note-input" className="fb-label">
                    Tell us more (optional):
                  </label>
                  <button
                    type="button"
                    className="voice-btn"
                    onClick={handleVoiceDictation}
                  >
                    {listeningVoice ? 'Listening...' : 'Voice to Text'}
                  </button>
                </div>
                <textarea
                  id="fb-note-input"
                  rows={3}
                  value={fbNote}
                  onChange={(e) => setFbNote(e.target.value)}
                  placeholder={
                    fbKind === 'bug'
                      ? 'Example: I talked to Hagrid and...'
                      : 'Example: Add Prisoner of Azkaban Patronus battles!'
                  }
                />
              </div>

              <button id="submit-feedback-btn" type="submit" className="primary-gold-btn">
                Save {fbKind === 'bug' ? 'Bug Report' : 'Idea'}
              </button>
              {fbSentMsg && <p className="backup-notice">{fbSentMsg}</p>}
            </form>
          )}

          {tab === 'parent' && (
            <div className="parent-zone">
              {!pinUnlocked ? (
                <form className="pin-gate-form" onSubmit={handleUnlockParent}>
                  <p>Enter Parent PIN to view saved reports and notification settings:</p>
                  <div className="pin-row">
                    <input
                      id="parent-pin-input"
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="PIN"
                    />
                    <button id="parent-pin-unlock-btn" type="submit" className="primary-gold-btn">
                      Unlock
                    </button>
                  </div>
                  {pinError && <p className="pin-error">{pinError}</p>}
                </form>
              ) : (
                <div className="parent-unlocked-stack">
                  <div className="parent-field">
                    <label htmlFor="parent-webhook-input">Parent Webhook URL (Telegram / Discord / Home):</label>
                    <input
                      id="parent-webhook-input"
                      type="url"
                      value={settings.parentWebhookUrl}
                      onChange={(e) => patchSetting('parentWebhookUrl', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="parent-field">
                    <label htmlFor="parent-email-input">Parent Contact Email:</label>
                    <input
                      id="parent-email-input"
                      type="email"
                      value={settings.parentEmail}
                      onChange={(e) => patchSetting('parentEmail', e.target.value)}
                      placeholder="parent@example.com"
                    />
                  </div>
                  <div className="parent-field">
                    <label htmlFor="parent-new-pin-input">Change Parent PIN:</label>
                    <div className="pin-row">
                      <input
                        id="parent-new-pin-input"
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        value={newPinDraft}
                        onChange={(e) => setNewPinDraft(e.target.value)}
                        placeholder="New PIN"
                      />
                      <button
                        type="button"
                        className="secondary-wood-btn"
                        onClick={() => {
                          if (newPinDraft.trim().length >= 4) {
                            patchSetting('parentPin', newPinDraft.trim());
                            setNewPinDraft('');
                          }
                        }}
                      >
                        Update PIN
                      </button>
                    </div>
                  </div>

                  <div className="parent-inbox">
                    <div className="inbox-header">
                      <strong>Saved Bugs &amp; Ideas Inbox ({reports.length})</strong>
                      {reports.length > 0 && (
                        <button
                          type="button"
                          className="danger-btn"
                          onClick={() => {
                            clearFeedbackReports();
                            setReports([]);
                          }}
                        >
                          Clear Inbox
                        </button>
                      )}
                    </div>
                    {reports.length === 0 ? (
                      <p className="empty-inbox">No reports saved yet.</p>
                    ) : (
                      <ul className="inbox-list">
                        {reports.map((r) => (
                          <li key={r.id}>
                            <span>
                              [{r.kind.toUpperCase()}] <strong>{r.category}</strong> ({r.activity}) —{' '}
                              {r.createdAt}
                            </span>
                            <p>{r.note}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="settings-version-footer">
          {GAME_NAME} v{APP_VERSION} • Powered by wizarding-rpg-engine
        </footer>
      </div>
    </div>
  );
};
