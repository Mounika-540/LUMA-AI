import { Compass, GraduationCap, Sparkles, Target, type LucideIcon } from 'lucide-react';
import type { ModeId } from '../types.ts';

export interface ModeDefinition {
  id: ModeId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  personality: string;
  icon: LucideIcon;
  accentHex: string;
  secondaryHex: string;
  rimHex: string;
  badgeTextClass: string;
  activeButtonClass: string;
  prompts: string[];
}

export const MODES: Record<ModeId, ModeDefinition> = {
  learning: {
    id: 'learning',
    name: 'Learning Mode',
    shortName: 'Learning',
    tagline: 'Step-by-step understanding',
    description: 'Breaks complex subjects into clear analogies, worked examples, and guided check-ins.',
    personality: 'Patient, structured, and analytical tutor',
    icon: GraduationCap,
    accentHex: '#06B6D4',
    secondaryHex: '#3B82F6',
    rimHex: '#67E8F9',
    badgeTextClass: 'text-cyan-600 dark:text-cyan-400',
    activeButtonClass:
      'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/35',
    prompts: [
      'Explain recursion using a real-world analogy and a simple code example',
      'Walk me through Bayes theorem step by step with an intuitive example',
      'How do transformers and attention mechanisms actually work?',
      'Teach me Big-O notation like I am preparing for my first interview',
    ],
  },
  creative: {
    id: 'creative',
    name: 'Creative Mode',
    shortName: 'Creative',
    tagline: 'Original ideas and concepts',
    description: 'Generates imaginative project ideas, storytelling directions, and fresh visual angles.',
    personality: 'Bold, expressive, and inventive partner',
    icon: Sparkles,
    accentHex: '#8B5CF6',
    secondaryHex: '#6366F1',
    rimHex: '#C4B5FD',
    badgeTextClass: 'text-violet-600 dark:text-violet-400',
    activeButtonClass:
      'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/35',
    prompts: [
      'Brainstorm 5 standout full-stack portfolio projects using 3D web graphics',
      'Invent a sci-fi short story premise about a companion that collects memories',
      'Design a unique hackathon idea that helps students study with less stress',
      'Give me 3 fresh brand concepts for a minimalist focus timer app',
    ],
  },
  focus: {
    id: 'focus',
    name: 'Focus Mode',
    shortName: 'Focus',
    tagline: 'Tasks, plans, and momentum',
    description: 'Organizes study schedules, prioritizes workloads, and turns goals into clear action blocks.',
    personality: 'Concise, calm, and action-oriented strategist',
    icon: Target,
    accentHex: '#14B8A6',
    secondaryHex: '#0EA5E9',
    rimHex: '#5EEAD4',
    badgeTextClass: 'text-teal-600 dark:text-teal-400',
    activeButtonClass:
      'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/35',
    prompts: [
      'Build a focused 7-day study schedule for Data Structures & Algorithms',
      'Help me prioritize these three goals: exam prep, portfolio app, and resume',
      'Create a 90-minute deep work session plan with short recovery breaks',
      'Give me a calm checklist to stop procrastinating on a tough assignment',
    ],
  },
  general: {
    id: 'general',
    name: 'General Mode',
    shortName: 'General',
    tagline: 'Everyday thinking companion',
    description: 'Answers everyday questions, explains code, solves math, summarizes notes, and chats naturally.',
    personality: 'Warm, sharp, and versatile companion',
    icon: Compass,
    accentHex: '#3B82F6',
    secondaryHex: '#7C3AED',
    rimHex: '#38BDF8',
    badgeTextClass: 'text-blue-600 dark:text-blue-400',
    activeButtonClass:
      'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/35',
    prompts: [
      'Help me compare SQL and NoSQL databases for a student web app',
      'Ask me 3 realistic behavioral interview questions and review my approach',
      'Summarize the core principles of clean UI/UX design in 5 bullets',
      'Solve this calculus intuition: what does a derivative really measure?',
    ],
  },
};

export const MODE_LIST: ModeDefinition[] = [
  MODES.general,
  MODES.learning,
  MODES.creative,
  MODES.focus,
];
