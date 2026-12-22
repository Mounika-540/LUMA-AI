import type { Conversation, Message, ModeId, User, UserStats } from '../types.ts';

const GUEST_STORAGE_KEY = 'lumi_guest_explorer_id';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getGuestId(): string {
  try {
    let existing = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!existing || !/^guest_[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      const randomPart =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now()}${Math.random().toString(36).slice(2, 12)}`;
      existing = `guest_${randomPart}`;
      window.localStorage.setItem(GUEST_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return `guest_${Date.now()}fallback0000`;
  }
}

function buildHeaders(extra?: Record<string, string>): HeadersInit {
  const headers: Record<string, string> = {
    'x-guest-id': getGuestId(),
    ...extra,
  };
  if (memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }
  return headers;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  aiConfigured: boolean;
  demoMode: boolean;
  model: string;
}> {
  const res = await fetch('/api/health');
  return parseJsonOrThrow(res);
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function logoutUser(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: buildHeaders(),
  }).catch(() => undefined);
  setAuthToken(null);
}

export async function updateProfile(payload: {
  name: string;
  bio: string;
  focusArea: string;
  avatarTheme: string;
  preferredMode: ModeId;
}): Promise<{ user: User }> {
  const res = await fetch('/api/auth/profile', {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function listConversations(params?: {
  q?: string;
  mode?: ModeId | 'all';
}): Promise<Conversation[]> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.mode && params.mode !== 'all') query.set('mode', params.mode);
  const qs = query.toString() ? `?${query.toString()}` : '';
  const res = await fetch(`/api/conversations${qs}`, {
    headers: buildHeaders(),
  });
  const data = await parseJsonOrThrow<{ conversations: Conversation[] }>(res);
  return data.conversations;
}

export async function createConversation(mode: ModeId, title?: string): Promise<Conversation> {
  const res = await fetch('/api/conversations', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ mode, title }),
  });
  const data = await parseJsonOrThrow<{ conversation: Conversation }>(res);
  return data.conversation;
}

export async function getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    headers: buildHeaders(),
  });
  return parseJsonOrThrow(res);
}

export async function renameConversation(id: string, title: string): Promise<Conversation> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ title }),
  });
  const data = await parseJsonOrThrow<{ conversation: Conversation }>(res);
  return data.conversation;
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  await parseJsonOrThrow(res);
}

export async function clearConversationMessages(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}/messages`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  await parseJsonOrThrow(res);
}

export async function fetchStats(): Promise<UserStats> {
  const res = await fetch('/api/stats', { headers: buildHeaders() });
  return parseJsonOrThrow(res);
}

export interface StreamHandlers {
  onMeta?: (data: { conversationId: string; userMessage: Message }) => void;
  onDelta: (text: string) => void;
  onDone: (data: { title: string; assistantMessage: Message }) => void;
  onError: (message: string) => void;
}

async function consumeSseStream(res: Response, handlers: StreamHandlers): Promise<void> {
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    handlers.onError(typeof errBody?.error === 'string' ? errBody.error : `Connection error (${res.status})`);
    return;
  }
  const reader = res.body?.getReader();
  if (!reader) {
    handlers.onError('Streaming response is unavailable in this browser.');
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const rawChunk = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');

      if (!rawChunk.startsWith('data:')) continue;
      const jsonStr = rawChunk.slice(5).trim();
      if (!jsonStr) continue;

      try {
        const evt = JSON.parse(jsonStr) as Record<string, unknown>;
        if (evt.type === 'meta' && handlers.onMeta) {
          handlers.onMeta({
            conversationId: String(evt.conversationId),
            userMessage: evt.userMessage as Message,
          });
        } else if (evt.type === 'delta' && typeof evt.text === 'string') {
          handlers.onDelta(evt.text);
        } else if (evt.type === 'done') {
          handlers.onDone({
            title: String(evt.title || 'New Conversation'),
            assistantMessage: evt.assistantMessage as Message,
          });
        } else if (evt.type === 'error') {
          handlers.onError(typeof evt.error === 'string' ? evt.error : 'LUMI could not finish responding.');
        }
      } catch {
        // Ignore malformed SSE frames
      }
    }
  }
}

export async function streamChatMessage(
  payload: { conversationId: string | null; message: string; mode: ModeId },
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
    signal,
  });
  await consumeSseStream(res, handlers);
}

export async function streamRegenerate(
  payload: { conversationId: string; mode: ModeId },
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/api/chat/regenerate', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
    signal,
  });
  await consumeSseStream(res, handlers);
}
