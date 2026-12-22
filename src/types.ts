export type ModeId = 'learning' | 'creative' | 'focus' | 'general';

export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'reacting';

export type PageId =
  | 'landing'
  | 'auth'
  | 'chat'
  | 'history'
  | 'explore'
  | 'settings'
  | 'profile';

export type ThemeMode = 'dark' | 'light';

export interface User {
  id: string;
  name: string;
  email: string;
  bio: string;
  focusArea: string;
  avatarTheme: string;
  preferredMode: ModeId;
  createdAt: string;
  isGuest: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  mode: ModeId;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  mode: ModeId;
  isDemo?: boolean;
  createdAt: string;
}

export interface UserStats {
  totalConversations: number;
  totalMessages: number;
  favoriteMode: ModeId;
  modeBreakdown: Record<ModeId, number>;
}

export interface AppSettings {
  theme: ThemeMode;
  autoSpeak: boolean;
  speechRate: number;
  speechPitch: number;
  preferredVoiceUri: string;
  soundEffects: boolean;
  particleDensity: 'low' | 'normal' | 'high';
  showOrbInChat: boolean;
  reducedMotion: boolean;
  defaultMode: ModeId;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  autoSpeak: false,
  speechRate: 1.0,
  speechPitch: 1.0,
  preferredVoiceUri: '',
  soundEffects: true,
  particleDensity: 'normal',
  showOrbInChat: true,
  reducedMotion: false,
  defaultMode: 'general',
};
