import { ArrowUpRight, BookOpen, Briefcase, Code2, Cpu, FileText, Lightbulb, Menu } from 'lucide-react';
import type { ModeId } from '../types.ts';
import { MODE_LIST } from '../lib/modes.ts';

interface ExplorePageProps {
  onLaunchPrompt: (mode: ModeId, prompt: string) => void;
  onStartMode: (mode: ModeId) => void;
  onOpenMobileMenu: () => void;
}

const COSMIC_WAVE_IMAGE = '/src/assets/images/explore_cosmic_wave_1797912943002.jpg';

const FEATURE_CARDS: Array<{
  title: string;
  description: string;
  mode: ModeId;
  prompt: string;
  icon: typeof Code2;
}> = [
  {
    title: 'Programming Concepts',
    description: 'Understand algorithms, async patterns, and architecture with clean examples.',
    mode: 'learning',
    prompt: 'Explain async/await and event loops in JavaScript step by step with a practical example.',
    icon: Code2,
  },
  {
    title: 'Mathematics Intuition',
    description: 'Visualize linear algebra, probability, and calculus ideas without dry jargon.',
    mode: 'learning',
    prompt: 'Give me an intuitive visual explanation of eigenvalues and eigenvectors and where they show up in ML.',
    icon: BookOpen,
  },
  {
    title: 'Project Ideas',
    description: 'Spark original hackathon builds, capstone concepts, and portfolio standout apps.',
    mode: 'creative',
    prompt: 'Suggest 4 ambitious yet buildable software project ideas combining 3D graphics and real-world student needs.',
    icon: Lightbulb,
  },
  {
    title: 'Technical Deep Dives',
    description: 'Explore operating systems, networks, databases, and distributed systems clearly.',
    mode: 'general',
    prompt: 'Walk me through what happens from the moment I press Enter on a URL until the page renders.',
    icon: Cpu,
  },
  {
    title: 'Interview Preparation',
    description: 'Practice structured problem solving, system design, and behavioral stories.',
    mode: 'focus',
    prompt: 'Run a mock technical interview warm-up with me: ask one medium DSA problem and wait for my thought process.',
    icon: Briefcase,
  },
  {
    title: 'Smart Summarization',
    description: 'Distill dense readings, papers, or meeting notes into crisp takeaways.',
    mode: 'focus',
    prompt: 'Show me a reusable framework for turning a 20-page research paper into a 1-page study sheet.',
    icon: FileText,
  },
];

export function ExplorePage({ onLaunchPrompt, onStartMode, onOpenMobileMenu }: ExplorePageProps) {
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
          Explore AI Features
        </h1>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 space-y-12">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#05070F] dark:border-white/[0.08]">
          <img
            src={COSMIC_WAVE_IMAGE}
            alt="Luminous ribbon waves representing LUMI AI thinking modes"
            referrerPolicy="no-referrer"
            className="h-56 w-full object-cover opacity-80 sm:h-64"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#05070F]/92 via-[#05070F]/65 to-transparent"
          />
          <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10">
            <h2 className="max-w-lg font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              Launch right into guided thinking workflows
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Pick any capability below to open a fresh conversation pre-loaded with the ideal mode and starter prompt.
            </p>
          </div>
        </section>

        {/* Specialized Modes */}
        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Thinking Modes
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Each mode adapts LUMI&apos;s personality, response structure, and 3D lighting palette.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {MODE_LIST.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onStartMode(mode.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all duration-150 hover:border-violet-400/60 dark:border-white/[0.08] dark:bg-[#090D1A] dark:hover:border-cyan-400/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Icon className={`h-5 w-5 ${mode.badgeTextClass}`} />
                      <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-violet-500 dark:group-hover:text-cyan-400" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {mode.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {mode.description}
                    </p>
                  </div>
                  <div className="mt-5 text-xs text-slate-500 dark:text-slate-400">
                    {mode.personality}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Prompt Playbooks */}
        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Guided Playbooks
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Jump straight into popular study, coding, and brainstorming workflows.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onLaunchPrompt(card.mode, card.prompt)}
                  className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-violet-400/60 dark:border-white/[0.08] dark:bg-[#090D1A] dark:hover:border-cyan-400/40"
                >
                  <Icon className="h-5 w-5 text-violet-600 dark:text-cyan-400" />
                  <h3 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {card.description}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-cyan-400">
                    <span>Try prompt</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
