import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  createSession,
  db,
  deleteSession,
  getUserBySessionToken,
  hashPassword,
  isValidMode,
  toPublicUser,
  verifyPassword,
  type ConversationRow,
  type DbUser,
  type MessageRow,
  type ModeId,
} from './server/db.ts';
import {
  completeLumiReply,
  generateTitle,
  GROQ_MODEL,
  isGroqConfigured,
  mapGroqError,
  streamLumiReply,
} from './server/groq.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

const GUEST_ID_REGEX = /^guest_[a-zA-Z0-9_-]{12,64}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthContext {
  user: DbUser | null;
  ownerId: string | null;
  bearerToken: string | null;
}

function resolveAuthContext(req: Request): AuthContext {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.length >= 16) {
      const user = getUserBySessionToken(token);
      if (user) {
        return { user, ownerId: `user_${user.id}`, bearerToken: token };
      }
    }
  }

  const guestId = req.headers['x-guest-id'];
  if (typeof guestId === 'string' && GUEST_ID_REGEX.test(guestId)) {
    return { user: null, ownerId: guestId, bearerToken: null };
  }

  return { user: null, ownerId: null, bearerToken: null };
}

function formatConversation(row: ConversationRow) {
  return {
    id: row.id,
    title: row.title,
    mode: isValidMode(row.mode) ? row.mode : 'general',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messageCount: Number(row.message_count ?? 0),
    lastMessage: row.last_message ?? '',
  };
}

function formatMessage(row: MessageRow) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    mode: isValidMode(row.mode) ? row.mode : 'general',
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
  };
}

app.get('/api/health', (_req, res) => {
  const configured = isGroqConfigured();
  res.json({
    ok: true,
    aiConfigured: configured,
    demoMode: !configured,
    model: GROQ_MODEL,
  });
});

app.post('/api/auth/register', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const guestId = req.headers['x-guest-id'];

  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'Please enter a name between 2 and 60 characters.' });
    return;
  }
  if (!EMAIL_REGEX.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, bio, focus_area, avatar_theme, preferred_mode, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, email, passwordHash, '', 'Curious Explorer', 'violet-cyan', 'general', now);

  if (typeof guestId === 'string' && GUEST_ID_REGEX.test(guestId)) {
    db.prepare('UPDATE conversations SET owner_id = ? WHERE owner_id = ?').run(`user_${id}`, guestId);
  }

  const token = createSession(id);
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as DbUser;

  res.status(201).json({
    token,
    user: toPublicUser(userRow),
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const guestId = req.headers['x-guest-id'];

  if (!EMAIL_REGEX.test(email) || !password) {
    res.status(400).json({ error: 'Please enter your email and password.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as DbUser | undefined;
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }

  if (typeof guestId === 'string' && GUEST_ID_REGEX.test(guestId)) {
    db.prepare('UPDATE conversations SET owner_id = ? WHERE owner_id = ?').run(`user_${userRow.id}`, guestId);
  }

  const token = createSession(userRow.id);
  res.json({
    token,
    user: toPublicUser(userRow),
  });
});

app.post('/api/auth/logout', (req, res) => {
  const auth = resolveAuthContext(req);
  if (auth.bearerToken) {
    deleteSession(auth.bearerToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.user) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  res.json({ user: toPublicUser(auth.user) });
});

app.patch('/api/auth/profile', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.user) {
    res.status(401).json({ error: 'Please sign in to update your profile.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : auth.user.name;
  const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 280) : auth.user.bio;
  const focusArea =
    typeof req.body?.focusArea === 'string' ? req.body.focusArea.trim().slice(0, 80) : auth.user.focus_area;
  const avatarTheme =
    typeof req.body?.avatarTheme === 'string' &&
    ['violet-cyan', 'indigo-blue', 'cyan-teal', 'aurora'].includes(req.body.avatarTheme)
      ? req.body.avatarTheme
      : auth.user.avatar_theme;
  const preferredMode: ModeId = isValidMode(req.body?.preferredMode)
    ? req.body.preferredMode
    : isValidMode(auth.user.preferred_mode)
      ? auth.user.preferred_mode
      : 'general';

  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'Display name must be between 2 and 60 characters.' });
    return;
  }

  db.prepare(
    `UPDATE users SET name = ?, bio = ?, focus_area = ?, avatar_theme = ?, preferred_mode = ? WHERE id = ?`
  ).run(name, bio, focusArea, avatarTheme, preferredMode, auth.user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(auth.user.id) as unknown as DbUser;
  res.json({ user: toPublicUser(updated) });
});

app.get('/api/conversations', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.json({ conversations: [] });
    return;
  }

  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const modeFilter = isValidMode(req.query.mode) ? req.query.mode : null;

  const rows = db
    .prepare(
      `SELECT c.*,
              COUNT(m.id) AS message_count,
              (SELECT m2.content FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.created_at DESC LIMIT 1) AS last_message
       FROM conversations c
       LEFT JOIN messages m ON m.conversation_id = c.id
       WHERE c.owner_id = ?
       GROUP BY c.id
       ORDER BY c.updated_at DESC`
    )
    .all(auth.ownerId) as unknown as ConversationRow[];

  const filtered = rows.filter((row) => {
    if (modeFilter && row.mode !== modeFilter) return false;
    if (search) {
      const hay = `${row.title} ${row.last_message ?? ''}`.toLowerCase();
      return hay.includes(search);
    }
    return true;
  });

  res.json({ conversations: filtered.map(formatConversation) });
});

app.post('/api/conversations', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const mode: ModeId = isValidMode(req.body?.mode) ? req.body.mode : 'general';
  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const title = rawTitle.slice(0, 80) || 'New Conversation';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO conversations (id, owner_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, auth.ownerId, title, mode, now, now);

  res.status(201).json({
    conversation: formatConversation({
      id,
      owner_id: auth.ownerId,
      title,
      mode,
      created_at: now,
      updated_at: now,
      message_count: 0,
      last_message: '',
    }),
  });
});

app.get('/api/conversations/:id', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND owner_id = ?')
    .get(req.params.id, auth.ownerId) as ConversationRow | undefined;

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const messages = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(conv.id) as unknown as MessageRow[];

  res.json({
    conversation: formatConversation({ ...conv, message_count: messages.length }),
    messages: messages.map(formatMessage),
  });
});

app.patch('/api/conversations/:id', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND owner_id = ?')
    .get(req.params.id, auth.ownerId) as ConversationRow | undefined;

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : conv.title;
  const mode: ModeId = isValidMode(req.body?.mode) ? req.body.mode : isValidMode(conv.mode) ? conv.mode : 'general';
  const now = new Date().toISOString();

  db.prepare('UPDATE conversations SET title = ?, mode = ?, updated_at = ? WHERE id = ? AND owner_id = ?').run(
    title || conv.title,
    mode,
    now,
    conv.id,
    auth.ownerId
  );

  const countRow = db
    .prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?')
    .get(conv.id) as { count: number };

  res.json({
    conversation: formatConversation({
      ...conv,
      title: title || conv.title,
      mode,
      updated_at: now,
      message_count: countRow.count,
    }),
  });
});

app.delete('/api/conversations/:id', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const result = db
    .prepare('DELETE FROM conversations WHERE id = ? AND owner_id = ?')
    .run(req.params.id, auth.ownerId);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  res.json({ ok: true });
});

app.delete('/api/conversations/:id/messages', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const conv = db
    .prepare('SELECT id FROM conversations WHERE id = ? AND owner_id = ?')
    .get(req.params.id, auth.ownerId);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  db.prepare('DELETE FROM messages WHERE conversation_id = ?').run(req.params.id);
  db.prepare('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?').run(
    'New Conversation',
    new Date().toISOString(),
    req.params.id
  );

  res.json({ ok: true });
});

app.get('/api/stats', (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.json({
      totalConversations: 0,
      totalMessages: 0,
      favoriteMode: 'general',
      modeBreakdown: { learning: 0, creative: 0, focus: 0, general: 0 },
    });
    return;
  }

  const convCount = db
    .prepare('SELECT COUNT(*) AS count FROM conversations WHERE owner_id = ?')
    .get(auth.ownerId) as { count: number };

  const msgCount = db
    .prepare(
      `SELECT COUNT(*) AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE c.owner_id = ?`
    )
    .get(auth.ownerId) as { count: number };

  const modeRows = db
    .prepare('SELECT mode, COUNT(*) AS count FROM conversations WHERE owner_id = ? GROUP BY mode')
    .all(auth.ownerId) as Array<{ mode: string; count: number }>;

  const breakdown: Record<ModeId, number> = { learning: 0, creative: 0, focus: 0, general: 0 };
  let favoriteMode: ModeId = 'general';
  let topCount = 0;

  for (const row of modeRows) {
    if (isValidMode(row.mode)) {
      breakdown[row.mode] = Number(row.count);
      if (Number(row.count) > topCount) {
        topCount = Number(row.count);
        favoriteMode = row.mode;
      }
    }
  }

  res.json({
    totalConversations: Number(convCount.count),
    totalMessages: Number(msgCount.count),
    favoriteMode,
    modeBreakdown: breakdown,
  });
});

function writeSseEvent(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

app.post('/api/chat', async (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const messageText = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const mode: ModeId = isValidMode(req.body?.mode) ? req.body.mode : 'general';
  const rawConvId =
    typeof req.body?.conversation_id === 'string'
      ? req.body.conversation_id
      : typeof req.body?.conversationId === 'string'
        ? req.body.conversationId
        : '';
  let conversationId = rawConvId.trim();

  if (!messageText) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }
  if (messageText.length > 8000) {
    res.status(400).json({ error: 'Message is too long (maximum 8,000 characters).' });
    return;
  }

  let conv: ConversationRow | undefined;
  if (conversationId) {
    conv = db
      .prepare('SELECT * FROM conversations WHERE id = ? AND owner_id = ?')
      .get(conversationId, auth.ownerId) as ConversationRow | undefined;
  }

  const now = new Date().toISOString();
  let isNewOrUntitled = false;

  if (!conv) {
    conversationId = crypto.randomUUID();
    const initialTitle = messageText.replace(/\s+/g, ' ').slice(0, 44) || 'New Conversation';
    db.prepare(
      'INSERT INTO conversations (id, owner_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(conversationId, auth.ownerId, initialTitle, mode, now, now);
    conv = {
      id: conversationId,
      owner_id: auth.ownerId,
      title: initialTitle,
      mode,
      created_at: now,
      updated_at: now,
    };
    isNewOrUntitled = true;
  } else {
    const existingCount = db
      .prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?')
      .get(conversationId) as { count: number };
    if (existingCount.count === 0 || conv.title === 'New Conversation') {
      isNewOrUntitled = true;
    }
  }

  const history = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(conversationId) as unknown as MessageRow[];

  const userMsgId = crypto.randomUUID();
  db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, mode, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(userMsgId, conversationId, 'user', messageText, mode, 0, now);

  try {
    const { text: reply, isDemo } = await completeLumiReply({
      history,
      userMessage: messageText,
      mode,
    });

    const assistantMsgId = crypto.randomUUID();
    const replyTime = new Date().toISOString();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, mode, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(assistantMsgId, conversationId, 'assistant', reply, mode, isDemo ? 1 : 0, replyTime);

    let updatedTitle = conv.title;
    if (isNewOrUntitled) {
      updatedTitle = await generateTitle(messageText);
    }

    db.prepare('UPDATE conversations SET title = ?, mode = ?, updated_at = ? WHERE id = ?').run(
      updatedTitle,
      mode,
      replyTime,
      conversationId
    );

    res.json({
      reply,
      conversation_id: conversationId,
      title: updatedTitle,
      status: isDemo ? 'demo' : 'ok',
      isDemo,
      userMessage: {
        id: userMsgId,
        conversationId,
        role: 'user',
        content: messageText,
        mode,
        isDemo: false,
        createdAt: now,
      },
      assistantMessage: {
        id: assistantMsgId,
        conversationId,
        role: 'assistant',
        content: reply,
        mode,
        isDemo,
        createdAt: replyTime,
      },
    });
  } catch (err) {
    const mapped = mapGroqError(err);
    res.status(mapped.status).json({ error: mapped.message, status: 'error' });
  }
});

app.post('/api/chat/stream', async (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const messageText = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const mode: ModeId = isValidMode(req.body?.mode) ? req.body.mode : 'general';
  let conversationId = typeof req.body?.conversationId === 'string' ? req.body.conversationId.trim() : '';

  if (!messageText) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }
  if (messageText.length > 8000) {
    res.status(400).json({ error: 'Message is too long (maximum 8,000 characters).' });
    return;
  }

  let conv: ConversationRow | undefined;
  if (conversationId) {
    conv = db
      .prepare('SELECT * FROM conversations WHERE id = ? AND owner_id = ?')
      .get(conversationId, auth.ownerId) as ConversationRow | undefined;
  }

  const now = new Date().toISOString();
  let isNewOrUntitled = false;

  if (!conv) {
    conversationId = crypto.randomUUID();
    const initialTitle = messageText.replace(/\s+/g, ' ').slice(0, 44) || 'New Conversation';
    db.prepare(
      'INSERT INTO conversations (id, owner_id, title, mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(conversationId, auth.ownerId, initialTitle, mode, now, now);
    conv = {
      id: conversationId,
      owner_id: auth.ownerId,
      title: initialTitle,
      mode,
      created_at: now,
      updated_at: now,
    };
    isNewOrUntitled = true;
  } else {
    const existingCount = db
      .prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?')
      .get(conversationId) as { count: number };
    if (existingCount.count === 0 || conv.title === 'New Conversation') {
      isNewOrUntitled = true;
    }
  }

  const history = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(conversationId) as unknown as MessageRow[];

  const userMsgId = crypto.randomUUID();
  db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, mode, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(userMsgId, conversationId, 'user', messageText, mode, 0, now);

  db.prepare('UPDATE conversations SET mode = ?, updated_at = ? WHERE id = ?').run(mode, now, conversationId);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  writeSseEvent(res, {
    type: 'meta',
    conversationId,
    userMessage: {
      id: userMsgId,
      conversationId,
      role: 'user',
      content: messageText,
      mode,
      isDemo: false,
      createdAt: now,
    },
  });

  let fullReply = '';
  let usedDemo = false;

  try {
    for await (const chunk of streamLumiReply({ history, userMessage: messageText, mode })) {
      fullReply += chunk.text;
      if (chunk.isDemo) usedDemo = true;
      writeSseEvent(res, { type: 'delta', text: chunk.text, isDemo: chunk.isDemo });
    }

    if (!fullReply.trim()) {
      fullReply = 'I received your prompt, though I did not produce a text response. Could you try phrasing it slightly differently?';
      writeSseEvent(res, { type: 'delta', text: fullReply, isDemo: usedDemo });
    }

    const assistantMsgId = crypto.randomUUID();
    const replyTime = new Date().toISOString();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, mode, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(assistantMsgId, conversationId, 'assistant', fullReply, mode, usedDemo ? 1 : 0, replyTime);

    let updatedTitle = conv.title;
    if (isNewOrUntitled) {
      updatedTitle = await generateTitle(messageText);
    }

    db.prepare('UPDATE conversations SET title = ?, mode = ?, updated_at = ? WHERE id = ?').run(
      updatedTitle,
      mode,
      replyTime,
      conversationId
    );

    writeSseEvent(res, {
      type: 'done',
      title: updatedTitle,
      isDemo: usedDemo,
      assistantMessage: {
        id: assistantMsgId,
        conversationId,
        role: 'assistant',
        content: fullReply,
        mode,
        isDemo: usedDemo,
        createdAt: replyTime,
      },
    });
  } catch (err) {
    const mapped = mapGroqError(err);
    writeSseEvent(res, { type: 'error', status: mapped.status, error: mapped.message });
  } finally {
    res.end();
  }
});

app.post('/api/chat/regenerate', async (req, res) => {
  const auth = resolveAuthContext(req);
  if (!auth.ownerId) {
    res.status(401).json({ error: 'Session identifier required.' });
    return;
  }

  const conversationId = typeof req.body?.conversationId === 'string' ? req.body.conversationId.trim() : '';
  const modeOverride: ModeId | null = isValidMode(req.body?.mode) ? req.body.mode : null;

  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND owner_id = ?')
    .get(conversationId, auth.ownerId) as ConversationRow | undefined;

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const allMessages = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(conversationId) as unknown as MessageRow[];

  if (allMessages.length === 0) {
    res.status(400).json({ error: 'Nothing to regenerate yet.' });
    return;
  }

  let lastUserIdx = -1;
  for (let i = allMessages.length - 1; i >= 0; i--) {
    if (allMessages[i].role === 'user') {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx === -1) {
    res.status(400).json({ error: 'No user message found to regenerate from.' });
    return;
  }

  const lastUserMsg = allMessages[lastUserIdx];
  const priorHistory = allMessages.slice(0, lastUserIdx);
  const trailingIds = allMessages.slice(lastUserIdx + 1).map((m) => m.id);
  const activeMode: ModeId = modeOverride || (isValidMode(conv.mode) ? conv.mode : 'general');

  for (const id of trailingIds) {
    db.prepare('DELETE FROM messages WHERE id = ? AND conversation_id = ?').run(id, conversationId);
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let fullReply = '';
  let usedDemo = false;
  try {
    for await (const chunk of streamLumiReply({
      history: priorHistory,
      userMessage: lastUserMsg.content,
      mode: activeMode,
    })) {
      fullReply += chunk.text;
      if (chunk.isDemo) usedDemo = true;
      writeSseEvent(res, { type: 'delta', text: chunk.text, isDemo: chunk.isDemo });
    }

    const assistantMsgId = crypto.randomUUID();
    const replyTime = new Date().toISOString();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, mode, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(assistantMsgId, conversationId, 'assistant', fullReply, activeMode, usedDemo ? 1 : 0, replyTime);
    db.prepare('UPDATE conversations SET mode = ?, updated_at = ? WHERE id = ?').run(
      activeMode,
      replyTime,
      conversationId
    );

    writeSseEvent(res, {
      type: 'done',
      title: conv.title,
      isDemo: usedDemo,
      assistantMessage: {
        id: assistantMsgId,
        conversationId,
        role: 'assistant',
        content: fullReply,
        mode: activeMode,
        isDemo: usedDemo,
        createdAt: replyTime,
      },
    });
  } catch (err) {
    const mapped = mapGroqError(err);
    writeSseEvent(res, { type: 'error', status: mapped.status, error: mapped.message });
  } finally {
    res.end();
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUMI AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LUMI AI server:', err);
  process.exit(1);
});
