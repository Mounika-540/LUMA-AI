import { Menu, Moon, Sun, Volume2 } from 'lucide-react';
import type { AppSettings, ModeId } from '../types.ts';
import { DEFAULT_SETTINGS } from '../types.ts';
import { MODE_LIST } from '../lib/modes.ts';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  availableVoices: SpeechSynthesisVoice[];
  ttsSupported: boolean;
  onTestVoice: () => void;
  onOpenMobileMenu: () => void;
}

const SHORTCUTS = [
  { keys: 'Enter', action: 'Send message' },
  { keys: 'Shift + Enter', action: 'Insert a new line' },
  { keys: 'Ctrl / Cmd + K', action: 'Start a new conversation' },
  { keys: 'Ctrl / Cmd + M', action: 'Toggle voice listening' },
];

export function SettingsPage({
  settings,
  onUpdateSettings,
  availableVoices,
  ttsSupported,
  onTestVoice,
  onOpenMobileMenu,
}: SettingsPageProps) {
  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      <header className="flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-white/[0.07] dark:bg-[#070B16] sm:px-8">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Settings
        </h1>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 space-y-6">
        {/* Appearance */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#090D1A]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Appearance
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choose your preferred workspace theme and default conversation mode.
          </p>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-white/[0.06]">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white">Theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Dark obsidian or crisp luminous light interface.
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05] w-full sm:w-52">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label htmlFor="default-mode" className="text-sm font-medium text-slate-900 dark:text-white">
                Default Thinking Mode
              </label>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Used automatically when you start a new conversation.
              </div>
            </div>
            <select
              id="default-mode"
              value={settings.defaultMode}
              onChange={(e) => onUpdateSettings({ defaultMode: e.target.value as ModeId })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
            >
              {MODE_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* 3D Companion */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#090D1A]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            3D Companion
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Fine-tune LUMI&apos;s interactive Three.js character and motion behavior.
          </p>

          <div className="mt-5 divide-y divide-slate-100 dark:divide-white/[0.06]">
            <label className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Show 3D orb in chat</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Keep LUMI animated above your conversation stage.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showOrbInChat}
                onChange={(e) => onUpdateSettings({ showOrbInChat: e.target.checked })}
                className="h-4 w-4 accent-violet-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Reduced motion</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Slow down orbital rotation and wave displacement for calmer focus.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-violet-600"
              />
            </label>

            <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label htmlFor="particle-density" className="text-sm font-medium text-slate-900 dark:text-white">
                  Constellation Particles
                </label>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Adjust the glowing halo density orbiting LUMI.
                </div>
              </div>
              <select
                id="particle-density"
                value={settings.particleDensity}
                onChange={(e) =>
                  onUpdateSettings({ particleDensity: e.target.value as AppSettings['particleDensity'] })
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
              >
                <option value="low">Low</option>
                <option value="normal">Balanced</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
        </section>

        {/* Voice Assistant */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#090D1A]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Voice Assistant
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Configure speech playback, chimes, and browser voice selection.
              </p>
            </div>
            {ttsSupported && (
              <button
                type="button"
                onClick={onTestVoice}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06] whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Test Voice</span>
              </button>
            )}
          </div>

          <div className="mt-5 space-y-5">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Auto-speak responses</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Read LUMI&apos;s replies aloud automatically when finished streaming.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                className="h-4 w-4 accent-violet-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Subtle sound chimes</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Play soft synthesized tones when sending messages or tapping the orb.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.soundEffects}
                onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
                className="h-4 w-4 accent-violet-600"
              />
            </label>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="speech-rate">Speech Rate</label>
                  <span className="font-mono tabular-nums">{settings.speechRate.toFixed(1)}x</span>
                </div>
                <input
                  id="speech-rate"
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.1}
                  value={settings.speechRate}
                  onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
                  className="mt-2 w-full accent-violet-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="speech-pitch">Speech Pitch</label>
                  <span className="font-mono tabular-nums">{settings.speechPitch.toFixed(1)}</span>
                </div>
                <input
                  id="speech-pitch"
                  type="range"
                  min={0.8}
                  max={1.3}
                  step={0.1}
                  value={settings.speechPitch}
                  onChange={(e) => onUpdateSettings({ speechPitch: Number(e.target.value) })}
                  className="mt-2 w-full accent-violet-600"
                />
              </div>
            </div>

            {availableVoices.length > 0 && (
              <div>
                <label htmlFor="voice-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Playback Voice
                </label>
                <select
                  id="voice-select"
                  value={settings.preferredVoiceUri}
                  onChange={(e) => onUpdateSettings({ preferredVoiceUri: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
                >
                  <option value="">Browser Default Voice</option>
                  {availableVoices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#090D1A]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Keyboard Shortcuts
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.06]">
            {SHORTCUTS.map((s) => (
              <div key={s.keys} className="flex items-center justify-between py-3 text-sm">
                <span className="text-slate-600 dark:text-slate-400">{s.action}</span>
                <kbd className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end pb-6">
          <button
            type="button"
            onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Reset Preferences to Defaults
          </button>
        </div>
      </main>
    </div>
  );
}
