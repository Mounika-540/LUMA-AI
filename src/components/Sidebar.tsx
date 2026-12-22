import {
  Compass,
  History,
  LogIn,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { Conversation, ModeId, PageId, ThemeMode, User } from '../types.ts';
import { MODES } from '../lib/modes.ts';
import { LumiLogo } from './LumiLogo.tsx';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: (mode?: ModeId) => void;
  onDeleteConversation: (id: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  user: User | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof MessageSquare }> = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'history', label: 'History', icon: History },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export function Sidebar({
  activePage,
  onNavigate,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  theme,
  onToggleTheme,
  user,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const recent = conversations.slice(0, 8);

  const handleNav = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#090D1A] border-r border-slate-200 dark:border-white/[0.07]">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
        >
          <LumiLogo size="md" />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3.5 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>New Conversation</span>
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="px-2.5 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-100 text-slate-900 dark:bg-white/[0.08] dark:text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-violet-600 dark:text-cyan-400' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Recent Conversations */}
      <div className="mt-5 flex-1 overflow-y-auto px-2.5">
        <div className="px-3 pb-2 text-xs font-medium text-slate-500 dark:text-slate-500">
          Recent conversations
        </div>
        {recent.length === 0 ? (
          <p className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
            Your saved chats will appear here as soon as you start talking with LUMI.
          </p>
        ) : (
          <div className="space-y-0.5">
            {recent.map((conv) => {
              const isSelected = activePage === 'chat' && activeConversationId === conv.id;
              const modeMeta = MODES[conv.mode] || MODES.general;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                    isSelected
                      ? 'bg-slate-100 text-slate-900 dark:bg-white/[0.08] dark:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-[13px] font-medium">{conv.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500 truncate">
                      {modeMeta.shortName} · {conv.messageCount} {conv.messageCount === 1 ? 'msg' : 'msgs'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(conv.id);
                    }}
                    aria-label={`Delete ${conv.title}`}
                    className="rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Theme & Account */}
      <div className="border-t border-slate-200 dark:border-white/[0.07] p-3 space-y-2">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
        >
          <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.05]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 font-display text-xs font-semibold text-white">
              {user.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user.name}
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user.email}
              </div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleNav('auth')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] whitespace-nowrap"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Sign In or Register</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-[264px] lg:shrink-0 lg:h-screen lg:sticky lg:top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-[280px] max-w-[85vw]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
