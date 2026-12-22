import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Menu,
  Mic,
  MicOff,
  Moon,
  RotateCcw,
  Send,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppSettings, AvatarState, Message, ModeId } from '../types.ts';
import { MODE_LIST, MODES } from '../lib/modes.ts';
import { LumiAvatar3D } from '../components/LumiAvatar3D.tsx';
import { MarkdownMessage } from '../components/MarkdownMessage.tsx';

interface ChatDashboardProps {
  conversationId: string | null;
  conversationTitle: string;
  messages: Message[];
  streamingText: string;
  isGenerating: boolean;
  error: string | null;
  mode: ModeId;
  onChangeMode: (mode: ModeId) => void;
  onSendMessage: (text: string) => void;
  onStopGenerating: () => void;
  onRegenerate: () => void;
  onClearChat: () => void;
  avatarState: AvatarState;
  onOrbClick: () => void;
  settings: AppSettings;
  onToggleTheme: () => void;
  onToggleOrb: () => void;
  onOpenMobileMenu: () => void;
  isListening: boolean;
  isSpeaking: boolean;
  speakingMessageId: string | null;
  interimTranscript: string;
  voiceError: string | null;
  sttSupported: boolean;
  onToggleListening: () => void;
  onSpeakMessage: (text: string, id: string) => void;
  onStopSpeaking: () => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  demoMode?: boolean;
  modelName?: string;
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatDashboard({
  conversationTitle,
  messages,
  streamingText,
  isGenerating,
  error,
  mode,
  onChangeMode,
  onSendMessage,
  onStopGenerating,
  onRegenerate,
  onClearChat,
  avatarState,
  onOrbClick,
  settings,
  onToggleTheme,
  onToggleOrb,
  onOpenMobileMenu,
  isListening,
  isSpeaking,
  speakingMessageId,
  interimTranscript,
  voiceError,
  sttSupported,
  onToggleListening,
  onSpeakMessage,
  onStopSpeaking,
  pendingPrompt,
  onConsumePendingPrompt,
  demoMode = false,
  modelName = 'openai/gpt-oss-20b',
}: ChatDashboardProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeMode = MODES[mode] || MODES.general;
  const hasMessages = messages.length > 0 || Boolean(streamingText) || isGenerating;

  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      onConsumePendingPrompt?.();
      textareaRef.current?.focus();
    }
  }, [pendingPrompt, onConsumePendingPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streamingText, isGenerating]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    });
  };

  const stateLabel =
    avatarState === 'listening'
      ? 'Listening to your voice'
      : avatarState === 'thinking'
        ? 'Thinking through your prompt'
        : avatarState === 'speaking'
          ? 'Speaking response'
          : avatarState === 'reacting'
            ? 'Ready'
            : activeMode.tagline;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      {/* Top Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-white/[0.07] dark:bg-[#070B16] sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white">
              {hasMessages ? conversationTitle : 'LUMI Companion'}
            </h1>
          </div>
          <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500">·</span>
          <span className={`hidden sm:inline text-xs font-medium whitespace-nowrap ${activeMode.badgeTextClass}`}>
            {activeMode.shortName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleOrb}
            aria-label={settings.showOrbInChat ? 'Hide 3D companion' : 'Show 3D companion'}
            title={settings.showOrbInChat ? 'Hide 3D companion' : 'Show 3D companion'}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white whitespace-nowrap"
          >
            {settings.showOrbInChat ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span className="hidden md:inline">{settings.showOrbInChat ? 'Hide Orb' : 'Show Orb'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light and dark theme"
            title="Toggle theme"
            className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>

          {hasMessages && (
            confirmClear ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearChat();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-500 whitespace-nowrap"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-red-500/10 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden md:inline">Clear</span>
              </button>
            )
          )}
        </div>
      </header>

      {/* Main Scrollable Stage */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-4xl flex-col px-4 pb-6 pt-3 sm:px-6">
          {/* Interactive 3D Character Stage */}
          {settings.showOrbInChat && (
            <div className="flex flex-col items-center shrink-0">
              <LumiAvatar3D
                state={avatarState}
                mode={mode}
                theme={settings.theme}
                size={hasMessages ? 'compact' : 'stage'}
                particleDensity={settings.particleDensity}
                reducedMotion={settings.reducedMotion}
                onOrbClick={onOrbClick}
              />
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{stateLabel}</span>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={onStopSpeaking}
                    className="inline-flex items-center gap-1 font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    <span>Stop audio</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {demoMode && (
            <div
              role="status"
              className="mx-auto mt-3 mb-1 w-full max-w-2xl rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-800 dark:text-amber-200"
            >
              Demo Mode active — <code className="font-mono">GROQ_API_KEY</code> is not configured in Settings &gt; Secrets. Replies below are clearly labelled sample previews, not live <code className="font-mono">{modelName}</code> output.
            </div>
          )}

          {/* Empty Welcome State */}
          {!hasMessages ? (
            <div className="animate-lumi-in flex flex-1 flex-col items-center justify-center py-4 text-center">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                Hello! I&apos;m LUMI. What would you like to explore today?
              </h2>
              <p className="mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
                {activeMode.description}
              </p>

              {/* Mode Selector */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {MODE_LIST.map((m) => {
                  const Icon = m.icon;
                  const active = m.id === mode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeMode(m.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all duration-150 whitespace-nowrap ${
                        active
                          ? m.activeButtonClass
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#0B1020] dark:text-slate-400 dark:hover:border-white/20 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{m.shortName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Suggested Prompts */}
              <div className="mt-7 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 text-left">
                {activeMode.prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-snug text-slate-700 transition-all duration-150 hover:border-violet-400/60 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#0B1020] dark:text-slate-300 dark:hover:border-cyan-400/40 dark:hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Conversation Thread */
            <div className="mt-4 flex-1 space-y-5">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant = !isUser && idx === messages.length - 1 && !isGenerating;
                const msgMode = MODES[msg.mode] || MODES.general;
                const isThisSpeaking = isSpeaking && speakingMessageId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`animate-lumi-in flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {isUser ? (
                      <div className="max-w-[85%] sm:max-w-[74%] rounded-2xl rounded-tr-md bg-gradient-to-br from-violet-600 via-blue-600 to-cyan-600 px-4 py-3 text-[15px] leading-relaxed text-white shadow-sm">
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        <div className="mt-1.5 text-right text-[11px] text-white/75 tabular-nums">
                          {formatMessageTime(msg.createdAt)}
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-[94%] sm:max-w-[84%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-5 py-4 dark:border-white/[0.08] dark:bg-[#0B1020]">
                        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-display font-semibold text-slate-800 dark:text-slate-200">LUMI</span>
                          <span aria-hidden="true">·</span>
                          <span className={msgMode.badgeTextClass}>{msgMode.shortName}</span>
                          {msg.isDemo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-600 dark:text-amber-300 font-medium">Demo sample</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatMessageTime(msg.createdAt)}</span>
                        </div>

                        <MarkdownMessage content={msg.content} />

                        <div className="mt-3.5 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2.5 dark:border-white/[0.06]">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-cyan-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (isThisSpeaking) {
                                onStopSpeaking();
                              } else {
                                onSpeakMessage(msg.content, msg.id);
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                              isThisSpeaking
                                ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white'
                            }`}
                          >
                            {isThisSpeaking ? (
                              <VolumeX className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>{isThisSpeaking ? 'Stop' : 'Listen'}</span>
                          </button>

                          {isLastAssistant && (
                            <button
                              type="button"
                              onClick={onRegenerate}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Streaming / Thinking Bubble */}
              {isGenerating && (
                <div className="flex justify-start">
                  <div className="max-w-[94%] sm:max-w-[84%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-5 py-4 dark:border-white/[0.08] dark:bg-[#0B1020]">
                    <div className="mb-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-display font-semibold text-slate-800 dark:text-slate-200">LUMI</span>
                      <span aria-hidden="true">·</span>
                      <span className={activeMode.badgeTextClass}>{activeMode.shortName}</span>
                    </div>
                    {streamingText ? (
                      <MarkdownMessage content={streamingText} />
                    ) : (
                      <div className="flex items-center gap-2 py-1 text-sm text-slate-500 dark:text-slate-400">
                        <div className="flex items-end gap-1 h-4" aria-hidden="true">
                          {[0, 1, 2, 3].map((n) => (
                            <span
                              key={n}
                              className="w-1 h-3.5 rounded-full bg-gradient-to-t from-violet-500 to-cyan-400"
                              style={{
                                animation: 'lumiWave 0.9s ease-in-out infinite',
                                animationDelay: `${n * 0.14}s`,
                              }}
                            />
                          ))}
                        </div>
                        <span>Thinking...</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Composer */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 dark:border-white/[0.07] dark:bg-[#070B16] sm:px-6">
        <div className="mx-auto max-w-4xl">
          {/* Compact mode switcher when in active thread */}
          {hasMessages && (
            <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {MODE_LIST.map((m) => {
                const Icon = m.icon;
                const active = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMode(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? m.activeButtonClass
                        : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{m.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}

          {(isListening || voiceError) && (
            <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs text-cyan-800 dark:text-cyan-200">
              {isListening ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className="w-0.5 h-3 rounded-full bg-cyan-500 dark:bg-cyan-300"
                        style={{
                          animation: 'lumiWave 0.75s ease-in-out infinite',
                          animationDelay: `${n * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="truncate">
                    {interimTranscript || 'Listening... speak your message clearly.'}
                  </span>
                </div>
              ) : (
                <span>{voiceError}</span>
              )}
              {isListening && (
                <button
                  type="button"
                  onClick={onToggleListening}
                  className="font-medium text-cyan-700 underline dark:text-cyan-300 whitespace-nowrap shrink-0"
                >
                  Stop
                </button>
              )}
            </div>
          )}

          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition-colors focus-within:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:focus-within:border-cyan-400/70">
            <button
              type="button"
              onClick={onToggleListening}
              title={sttSupported ? 'Voice input (Ctrl+M)' : 'Voice input not supported in this browser'}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-150 ${
                isListening
                  ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/30'
                  : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message LUMI in ${activeMode.name}...`}
              className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
            />

            {isGenerating ? (
              <button
                type="button"
                onClick={onStopGenerating}
                aria-label="Stop generating"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-white transition-colors hover:bg-slate-700 dark:bg-white/15 dark:hover:bg-white/25"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white transition-all duration-150 hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-400 dark:text-slate-500">
            <span>Enter to send · Shift+Enter for new line</span>
            <span className="hidden sm:inline">Ctrl+K new chat · Ctrl+M voice</span>
          </div>
        </div>
      </div>
    </div>
  );
}
