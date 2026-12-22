import { useState } from 'react';
import { ArrowRight, Mic, Layers, ShieldCheck } from 'lucide-react';
import type { AvatarState, ModeId, PageId, ThemeMode } from '../types.ts';
import { MODE_LIST, MODES } from '../lib/modes.ts';
import { LumiAvatar3D } from '../components/LumiAvatar3D.tsx';
import { LumiLogo } from '../components/LumiLogo.tsx';

interface LandingPageProps {
  theme: ThemeMode;
  onNavigate: (page: PageId) => void;
  onStartWithMode: (mode: ModeId) => void;
  onOrbSound?: () => void;
}

const COSMIC_WAVE_IMAGE = '/src/assets/images/explore_cosmic_wave_1797912943002.jpg';

export function LandingPage({ theme, onNavigate, onStartWithMode, onOrbSound }: LandingPageProps) {
  const [previewMode, setPreviewMode] = useState<ModeId>('general');
  const [orbState, setOrbState] = useState<AvatarState>('idle');

  const activeModeMeta = MODES[previewMode];

  const handleOrbClick = () => {
    onOrbSound?.();
    setOrbState('reacting');
    window.setTimeout(() => setOrbState('idle'), 900);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F6F8FC]/95 dark:border-white/[0.07] dark:bg-[#05070F]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <LumiLogo size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a href="#modes" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Modes
            </a>
            <a href="#capabilities" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              History
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-4 py-2 text-sm font-medium text-white transition-all duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Open LUMI
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <main>
        <section className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-7">
              <div className="text-xs font-medium tracking-wide text-violet-600 dark:text-cyan-400">
                Interactive 3D thinking companion
              </div>

              <h1 className="font-display text-[clamp(2.5rem,4.8vw,3.9rem)] font-semibold leading-[1.08] tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                Think out loud with a companion that reacts with you.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                LUMI pairs a living 3D sculptural character with intelligent conversation, natural voice interaction,
                four specialized thinking modes, and saved history designed for deep study and creative work.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onStartWithMode(previewMode)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Start Exploring</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:bg-white/[0.08] whitespace-nowrap"
                >
                  <span>Sign In</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Real-time 3D reactions</span>
                <span aria-hidden="true">·</span>
                <span>Voice input and playback</span>
                <span aria-hidden="true">·</span>
                <span>Saved conversation history</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center">
              <LumiAvatar3D
                state={orbState}
                mode={previewMode}
                theme={theme}
                size="hero"
                onOrbClick={handleOrbClick}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 text-center">
                Move your cursor around or click LUMI · Currently previewing {activeModeMeta.name}
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Mode Switcher Strip */}
        <section id="modes" className="border-t border-slate-200 dark:border-white/[0.07] py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                Four thinking modes tuned for how you work
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Select any mode below to shift LUMI&apos;s energy and personality, then launch straight into a guided chat.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MODE_LIST.map((mode) => {
                const Icon = mode.icon;
                const isActive = previewMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setPreviewMode(mode.id);
                      setOrbState('reacting');
                      window.setTimeout(() => setOrbState('idle'), 700);
                    }}
                    className={`flex flex-col items-start rounded-2xl border p-6 text-left transition-all duration-150 ${
                      isActive
                        ? 'border-violet-500/50 bg-white dark:bg-[#0D1326] shadow-sm'
                        : 'border-slate-200 bg-white/70 hover:border-slate-300 dark:border-white/[0.08] dark:bg-[#090D1A] dark:hover:border-white/20'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${mode.badgeTextClass}`} />
                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {mode.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {mode.description}
                    </p>
                    <div className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {mode.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Capabilities Showcase */}
        <section id="capabilities" className="border-t border-slate-200 dark:border-white/[0.07] py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-white/[0.08] min-h-[280px] bg-[#05070F]">
                <img
                  src={COSMIC_WAVE_IMAGE}
                  alt="Sculptural light wave ribbons in violet, blue, and cyan"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#05070F]/85 via-[#05070F]/20 to-transparent"
                />
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="font-display text-xl font-semibold text-white">
                    Voice, memory, and 3D presence in one calm workspace
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">
                    Built for students, developers, and curious thinkers who want clarity over clutter.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between divide-y divide-slate-200 dark:divide-white/[0.08]">
                <div className="flex gap-4 pb-6">
                  <Mic className="mt-0.5 h-5 w-5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Hands-free voice conversation
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      Speak naturally using browser speech recognition and listen to LUMI&apos;s replies with adjustable speed, pitch, and voice playback.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4 py-6">
                  <Layers className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Organized conversation history
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      Every thread saves automatically to the database. Search by topic, filter by mode, rename threads, or pick up right where you left off.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4 pt-6">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Server-managed AI intelligence
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      All AI responses stream directly from the backend so your browser stays fast, clean, and focused on thinking.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/[0.07] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row">
          <div>LUMI AI — Your Interactive Thinking Companion</div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => onNavigate('explore')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Explore
            </button>
            <button type="button" onClick={() => onNavigate('settings')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Settings
            </button>
            <button type="button" onClick={() => onNavigate('chat')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Chat Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
