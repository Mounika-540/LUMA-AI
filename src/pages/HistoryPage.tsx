import { useState } from 'react';
import { Check, Menu, MessageSquare, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Conversation, ModeId } from '../types.ts';
import { MODE_LIST, MODES } from '../lib/modes.ts';

interface HistoryPageProps {
  conversations: Conversation[];
  loading: boolean;
  onOpenConversation: (id: string) => void;
  onNewChat: (mode?: ModeId) => void;
  onRenameConversation: (id: string, title: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  onOpenMobileMenu: () => void;
}

function formatDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

export function HistoryPage({
  conversations,
  loading,
  onOpenConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onOpenMobileMenu,
}: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | ModeId>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = conversations.filter((conv) => {
    if (filterMode !== 'all' && conv.mode !== filterMode) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        conv.title.toLowerCase().includes(q) ||
        conv.lastMessage.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const startEdit = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const commitEdit = async (id: string) => {
    const cleaned = editTitle.trim();
    if (!cleaned) {
      setEditingId(null);
      return;
    }
    await onRenameConversation(id, cleaned);
    setEditingId(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-white/[0.07] dark:bg-[#070B16] sm:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Conversation History
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNewChat()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Chat</span>
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {/* Search & Mode Filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles or messages..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0B1020] dark:text-white dark:focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All
            </button>
            {MODE_LIST.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFilterMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterMode === m.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {m.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Conversations List */}
        <div className="mt-7">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-2xl border border-slate-200 bg-white/70 dark:border-white/[0.06] dark:bg-[#0B1020]/70"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-white/[0.08] dark:bg-[#090D1A]">
              <MessageSquare className="mx-auto h-7 w-7 text-slate-400" />
              <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">
                {search || filterMode !== 'all' ? 'No matching conversations' : 'No saved conversations yet'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                {search || filterMode !== 'all'
                  ? 'Try clearing your search or switching back to All modes.'
                  : 'Start your first chat with LUMI to build a searchable library of ideas and answers.'}
              </p>
              <button
                type="button"
                onClick={() => onNewChat()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
                <span>Start First Conversation</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/[0.07] dark:border-white/[0.08] dark:bg-[#090D1A]">
              {filtered.map((conv) => {
                const modeInfo = MODES[conv.mode] || MODES.general;
                const isEditing = editingId === conv.id;
                const isConfirming = confirmDeleteId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.025] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            autoFocus
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void commitEdit(conv.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full max-w-md rounded-lg border border-violet-500 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-[#0D1326] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => void commitEdit(conv.id)}
                            aria-label="Save title"
                            className="rounded-lg bg-violet-600 p-1.5 text-white hover:bg-violet-500"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenConversation(conv.id)}
                          className="w-full text-left"
                        >
                          <div className="truncate font-display text-[15px] font-semibold text-slate-900 dark:text-white">
                            {conv.title}
                          </div>
                          {conv.lastMessage && (
                            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                              {conv.lastMessage}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            <span className={modeInfo.badgeTextClass}>{modeInfo.shortName}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {conv.messageCount} {conv.messageCount === 1 ? 'message' : 'messages'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(conv.updatedAt)}</span>
                          </div>
                        </button>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteConversation(conv.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(conv)}
                              aria-label={`Rename ${conv.title}`}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(conv.id)}
                              aria-label={`Delete ${conv.title}`}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
