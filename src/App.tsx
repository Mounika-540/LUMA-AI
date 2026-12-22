import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearConversationMessages,
  deleteConversation,
  fetchHealth,
  fetchStats,
  getConversation,
  listConversations,
  logoutUser,
  renameConversation,
  setAuthToken,
  streamChatMessage,
  streamRegenerate,
} from './lib/api.ts';
import { playChime } from './lib/sound.ts';
import { useVoice } from './hooks/useVoice.ts';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type AvatarState,
  type Conversation,
  type Message,
  type ModeId,
  type PageId,
  type User,
  type UserStats,
} from './types.ts';
import { SplashScreen } from './components/SplashScreen.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ChatDashboard } from './pages/ChatDashboard.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';

const SETTINGS_KEY = 'lumi_preferences_v1';

function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [page, setPage] = useState<PageId>('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [stats, setStats] = useState<UserStats>({
    totalConversations: 0,
    totalMessages: 0,
    favoriteMode: 'general',
    modeBreakdown: { learning: 0, creative: 0, focus: 0, general: 0 },
  });

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [conversationTitle, setConversationTitle] = useState('New Conversation');
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingText, setStreamingText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [mode, setMode] = useState<ModeId>(settings.defaultMode);
  const [reacting, setReacting] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [modelName, setModelName] = useState('openai/gpt-oss-20b');

  const abortControllerRef = useRef<AbortController | null>(null);
  const reactTimerRef = useRef<number | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist non-sensitive UI preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const triggerOrbReaction = useCallback((duration = 800) => {
    setReacting(true);
    if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    reactTimerRef.current = window.setTimeout(() => setReacting(false), duration);
  }, []);

  const refreshConversations = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const [list, nextStats] = await Promise.all([listConversations(), fetchStats()]);
      setConversations(list);
      setStats(nextStats);
    } catch {
      // keep existing UI state gracefully
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void refreshConversations();
  }, [refreshConversations, user]);

  useEffect(() => {
    fetchHealth()
      .then((health) => {
        setDemoMode(Boolean(health.demoMode));
        if (health.model) setModelName(health.model);
      })
      .catch(() => undefined);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const sendMessageRef = useRef<(text: string) => void>(() => undefined);

  const voice = useVoice({
    speechRate: settings.speechRate,
    speechPitch: settings.speechPitch,
    preferredVoiceUri: settings.preferredVoiceUri,
    onTranscriptFinal: (text) => {
      setInterimTranscript('');
      if (text.trim()) {
        setPage('chat');
        sendMessageRef.current(text.trim());
      }
    },
    onTranscriptInterim: (text) => setInterimTranscript(text),
  });

  const handleStopGenerating = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
    setStreamingText('');
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (isGenerating) return;

      voice.stopSpeaking();
      setChatError(null);
      setStreamingText('');
      setIsGenerating(true);
      triggerOrbReaction(650);
      if (settings.soundEffects) playChime('send');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const optimisticId = `temp_${Date.now()}`;
      const optimisticUserMsg: Message = {
        id: optimisticId,
        conversationId: activeConversationId || 'pending',
        role: 'user',
        content: trimmed,
        mode,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);

      let nextConvId = activeConversationId;
      let accumulated = '';

      try {
        await streamChatMessage(
          { conversationId: activeConversationId, message: trimmed, mode },
          {
            onMeta: ({ conversationId: resolvedId, userMessage }) => {
              nextConvId = resolvedId;
              setActiveConversationId(resolvedId);
              setMessages((prev) =>
                prev.map((m) => (m.id === optimisticId ? userMessage : m))
              );
            },
            onDelta: (chunk) => {
              accumulated += chunk;
              setStreamingText(accumulated);
            },
            onDone: ({ title, assistantMessage }) => {
              setConversationTitle(title);
              setMessages((prev) => [...prev, assistantMessage]);
              setStreamingText('');
              setIsGenerating(false);
              if (settings.soundEffects) playChime('receive');
              if (settings.autoSpeak && voice.ttsSupported) {
                voice.speak(assistantMessage.content, assistantMessage.id);
              }
              void refreshConversations();
            },
            onError: (errMsg) => {
              setChatError(errMsg);
              setStreamingText('');
              setIsGenerating(false);
            },
          },
          controller.signal
        );
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setChatError(err instanceof Error ? err.message : 'Unable to reach LUMI right now.');
        }
        setStreamingText('');
        setIsGenerating(false);
      } finally {
        abortControllerRef.current = null;
        if (nextConvId && !activeConversationId) {
          setActiveConversationId(nextConvId);
        }
      }
    },
    [activeConversationId, isGenerating, mode, refreshConversations, settings.autoSpeak, settings.soundEffects, triggerOrbReaction, voice]
  );

  sendMessageRef.current = handleSendMessage;

  const handleRegenerate = useCallback(async () => {
    if (!activeConversationId || isGenerating) return;
    voice.stopSpeaking();
    setChatError(null);
    setStreamingText('');
    setIsGenerating(true);

    setMessages((prev) => {
      const next = [...prev];
      if (next.length > 0 && next[next.length - 1].role === 'assistant') {
        next.pop();
      }
      return next;
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let accumulated = '';

    try {
      await streamRegenerate(
        { conversationId: activeConversationId, mode },
        {
          onDelta: (chunk) => {
            accumulated += chunk;
            setStreamingText(accumulated);
          },
          onDone: ({ title, assistantMessage }) => {
            setConversationTitle(title);
            setMessages((prev) => [...prev, assistantMessage]);
            setStreamingText('');
            setIsGenerating(false);
            if (settings.autoSpeak && voice.ttsSupported) {
              voice.speak(assistantMessage.content, assistantMessage.id);
            }
            void refreshConversations();
          },
          onError: (errMsg) => {
            setChatError(errMsg);
            setStreamingText('');
            setIsGenerating(false);
          },
        },
        controller.signal
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setChatError(err instanceof Error ? err.message : 'Could not regenerate response.');
      }
      setStreamingText('');
      setIsGenerating(false);
    } finally {
      abortControllerRef.current = null;
    }
  }, [activeConversationId, isGenerating, mode, refreshConversations, settings.autoSpeak, voice]);

  const handleNewChat = useCallback(
    (targetMode?: ModeId) => {
      handleStopGenerating();
      voice.stopSpeaking();
      setActiveConversationId(null);
      setConversationTitle('New Conversation');
      setMessages([]);
      setChatError(null);
      setStreamingText('');
      setMode(targetMode || settings.defaultMode);
      setPage('chat');
      triggerOrbReaction(500);
    },
    [handleStopGenerating, settings.defaultMode, triggerOrbReaction, voice]
  );

  const handleSelectConversation = useCallback(
    async (id: string) => {
      handleStopGenerating();
      voice.stopSpeaking();
      setChatError(null);
      try {
        const res = await getConversation(id);
        setActiveConversationId(res.conversation.id);
        setConversationTitle(res.conversation.title);
        setMode(res.conversation.mode);
        setMessages(res.messages);
        setPage('chat');
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Failed to load conversation.');
      }
    },
    [handleStopGenerating, voice]
  );

  const handleRenameConversation = useCallback(
    async (id: string, title: string) => {
      const updated = await renameConversation(id, title);
      setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (activeConversationId === id) {
        setConversationTitle(updated.title);
      }
    },
    [activeConversationId]
  );

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setConversationTitle('New Conversation');
        setMessages([]);
      }
      void refreshConversations();
    },
    [activeConversationId, refreshConversations]
  );

  const handleClearChat = useCallback(async () => {
    handleStopGenerating();
    voice.stopSpeaking();
    setChatError(null);
    if (activeConversationId) {
      await clearConversationMessages(activeConversationId).catch(() => undefined);
    }
    setMessages([]);
    setConversationTitle('New Conversation');
    void refreshConversations();
  }, [activeConversationId, handleStopGenerating, refreshConversations, voice]);

  const handleLaunchPrompt = useCallback(
    (targetMode: ModeId, prompt: string) => {
      handleNewChat(targetMode);
      setPendingPrompt(prompt);
    },
    [handleNewChat]
  );

  const handleAuthenticated = useCallback(
    (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);
      setMode(nextUser.preferredMode || settings.defaultMode);
      setPage('chat');
      triggerOrbReaction(900);
    },
    [settings.defaultMode, triggerOrbReaction]
  );

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setActiveConversationId(null);
    setMessages([]);
    setConversationTitle('New Conversation');
    setPage('landing');
  }, []);

  const handleToggleListening = useCallback(() => {
    if (!voice.isListening && settings.soundEffects) {
      playChime('listen');
    }
    voice.toggleListening();
  }, [settings.soundEffects, voice]);

  const handleOrbClick = useCallback(() => {
    if (settings.soundEffects) playChime('orb');
    triggerOrbReaction(900);
  }, [settings.soundEffects, triggerOrbReaction]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (page !== 'chat') setPage('chat');
        handleToggleListening();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNewChat, handleToggleListening, page]);

  // Live 3D Avatar State synchronization
  const avatarState: AvatarState = voice.isListening
    ? 'listening'
    : voice.isSpeaking || (isGenerating && streamingText.length > 0)
      ? 'speaking'
      : isGenerating
        ? 'thinking'
        : reacting
          ? 'reacting'
          : 'idle';

  const isWorkspacePage = page !== 'landing' && page !== 'auth';

  return (
    <>
      {showSplash && (
        <SplashScreen
          reducedMotion={settings.reducedMotion}
          onComplete={() => setShowSplash(false)}
        />
      )}

      {page === 'landing' && (
        <LandingPage
          theme={settings.theme}
          onNavigate={setPage}
          onStartWithMode={(chosenMode) => handleNewChat(chosenMode)}
          onOrbSound={() => {
            if (settings.soundEffects) playChime('orb');
          }}
        />
      )}

      {page === 'auth' && (
        <AuthPage
          theme={settings.theme}
          onAuthenticated={handleAuthenticated}
          onNavigate={setPage}
        />
      )}

      {isWorkspacePage && (
        <div className="flex min-h-screen bg-[#F6F8FC] dark:bg-[#05070F]">
          <Sidebar
            activePage={page}
            onNavigate={setPage}
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onDeleteConversation={handleDeleteConversation}
            theme={settings.theme}
            onToggleTheme={toggleTheme}
            user={user}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="min-w-0 flex-1">
            {page === 'chat' && (
              <ChatDashboard
                conversationId={activeConversationId}
                conversationTitle={conversationTitle}
                messages={messages}
                streamingText={streamingText}
                isGenerating={isGenerating}
                error={chatError}
                mode={mode}
                onChangeMode={(nextMode) => {
                  setMode(nextMode);
                  triggerOrbReaction(650);
                }}
                onSendMessage={handleSendMessage}
                onStopGenerating={handleStopGenerating}
                onRegenerate={handleRegenerate}
                onClearChat={handleClearChat}
                avatarState={avatarState}
                onOrbClick={handleOrbClick}
                settings={settings}
                onToggleTheme={toggleTheme}
                onToggleOrb={() => updateSettings({ showOrbInChat: !settings.showOrbInChat })}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
                isListening={voice.isListening}
                isSpeaking={voice.isSpeaking}
                speakingMessageId={voice.speakingMessageId}
                interimTranscript={interimTranscript}
                voiceError={voice.voiceError}
                sttSupported={voice.sttSupported}
                onToggleListening={handleToggleListening}
                onSpeakMessage={(text, id) => voice.speak(text, id)}
                onStopSpeaking={voice.stopSpeaking}
                pendingPrompt={pendingPrompt}
                onConsumePendingPrompt={() => setPendingPrompt(null)}
                demoMode={demoMode}
                modelName={modelName}
              />
            )}

            {page === 'history' && (
              <HistoryPage
                conversations={conversations}
                loading={loadingHistory}
                onOpenConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onRenameConversation={handleRenameConversation}
                onDeleteConversation={handleDeleteConversation}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
            )}

            {page === 'explore' && (
              <ExplorePage
                onLaunchPrompt={handleLaunchPrompt}
                onStartMode={(m) => handleNewChat(m)}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
            )}

            {page === 'settings' && (
              <SettingsPage
                settings={settings}
                onUpdateSettings={updateSettings}
                availableVoices={voice.availableVoices}
                ttsSupported={voice.ttsSupported}
                onTestVoice={() =>
                  voice.speak("Hello! I'm LUMI, your interactive thinking companion.")
                }
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
            )}

            {page === 'profile' && (
              <ProfilePage
                user={user}
                stats={stats}
                onUserUpdated={setUser}
                onLogout={handleLogout}
                onNavigate={setPage}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
