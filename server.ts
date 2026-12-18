import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type {
  Profile,
  Post,
  CVData,
  ContactMessage,
  NewsletterSubscriber,
  AuthUser,
} from './src/types/index.ts';
import {
  initialProfile,
  initialCategories,
  initialPosts,
  initialCVData,
} from './src/data/portfolioData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

// Session signing key from env with cryptographic random fallback in memory
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

interface AdminCredential {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoreData {
  profile: Profile;
  cvData: CVData;
  posts: Post[];
  categories: string[];
  messages: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  adminCredential: AdminCredential | null;
}

interface TokenPayload {
  sub: string;
  role: 'admin' | 'viewer';
  jti: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  tokenId?: string;
}

// Track revoked token IDs with expiry timestamps in memory
const revokedTokens = new Map<string, number>();

// Simple in-memory IP rate limit for login/setup endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_ATTEMPTS = 15;

function cleanupMemoryCaches(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(jti);
  }
  for (const [ip, record] of authAttempts.entries()) {
    if (record.resetAt <= now) authAttempts.delete(ip);
  }
}

function checkRateLimit(ip: string): boolean {
  cleanupMemoryCaches();
  const now = Date.now();
  const current = authAttempts.get(ip);
  if (!current) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_AUTH_ATTEMPTS) {
    return false;
  }
  current.count += 1;
  return true;
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seeded: StoreData = {
      profile: initialProfile,
      cvData: initialCVData,
      posts: initialPosts,
      categories: initialCategories,
      messages: [],
      subscribers: [],
      adminCredential: null,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StoreData>;
  return {
    profile: parsed.profile || initialProfile,
    cvData: parsed.cvData || initialCVData,
    posts: Array.isArray(parsed.posts) ? parsed.posts : initialPosts,
    categories: Array.isArray(parsed.categories) ? parsed.categories : initialCategories,
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    adminCredential: parsed.adminCredential || null,
  };
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScryptPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signToken(username: string, role: 'admin' | 'viewer'): string {
  const payload: TokenPayload = {
    sub: username,
    role,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!safeCompareStrings(providedSig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!payload || !payload.sub || !payload.jti || typeof payload.exp !== 'number') {
      return null;
    }
    if (payload.exp <= Date.now()) {
      return null;
    }
    if (revokedTokens.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function isSafeMediaOrLinkUrl(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return true;
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:')
  ) {
    return false;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
  // Allow clean domain references like "mr-soth-cvs.pages.dev"
  return !normalized.includes(':');
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session is invalid or expired.' });
    return;
  }
  req.user = { username: payload.sub, role: payload.role };
  req.tokenId = payload.jti;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator permissions required.' });
    return;
  }
  next();
}

function sanitizePostSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `chronicle-${Date.now()}`
  );
}

async function startServer(): Promise<void> {
  // Ensure initial store file is provisioned cleanly on startup
  ensureStore();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // --- Public API Routes ---
  app.get('/api/portfolio', (_req, res) => {
    const store = ensureStore();
    // Never return adminCredential, messages, or subscribers on public endpoint
    res.json({
      profile: store.profile,
      cvData: store.cvData,
      posts: store.posts,
      categories: store.categories,
    });
  });

  app.post('/api/contact', (req, res) => {
    const { name, email, subject, message } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof subject !== 'string' ||
      typeof message !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid submission payload.' });
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 120 ||
      !cleanEmail.includes('@') ||
      cleanEmail.length > 160 ||
      cleanSubject.length < 2 ||
      cleanSubject.length > 200 ||
      cleanMessage.length < 5 ||
      cleanMessage.length > 4000
    ) {
      res.status(400).json({ error: 'Please complete all contact fields accurately.' });
      return;
    }

    const store = ensureStore();
    const entry: ContactMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };
    store.messages.unshift(entry);
    saveStore(store);

    res.status(201).json({ ok: true, id: entry.id });
  });

  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body || {};
    if (typeof email !== 'string') {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }

    const store = ensureStore();
    const exists = store.subscribers.some((s) => s.email === cleanEmail);
    if (!exists) {
      store.subscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email: cleanEmail,
        subscribedAt: new Date().toISOString(),
      });
      saveStore(store);
    }

    res.status(201).json({ ok: true });
  });

  // --- Auth API Routes (Direct URL login / setup only; never linked in public UI) ---
  app.get('/api/auth/status', (_req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const store = ensureStore();
    const envConfigured = Boolean(envPasscode);
    const setupRequired = !envConfigured && !store.adminCredential;
    res.json({ setupRequired, envConfigured });
  });

  app.post('/api/auth/setup', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many authentication attempts. Try again later.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const store = ensureStore();
    if (envPasscode || store.adminCredential) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }

    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }
    const cleanUser = username.trim();
    if (cleanUser.length < 3 || cleanUser.length > 50 || !/^[a-zA-Z0-9._-]+$/.test(cleanUser)) {
      res.status(400).json({
        error: 'Username must be 3–50 characters (letters, numbers, dot, underscore, hyphen).',
      });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    store.adminCredential = {
      username: cleanUser,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    saveStore(store);

    const token = signToken(cleanUser, 'admin');
    res.status(201).json({
      token,
      user: { username: cleanUser, role: 'admin' },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many authentication attempts. Try again later.' });
      return;
    }

    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const cleanUser = username.trim();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const envUsername = process.env.ADMIN_USERNAME?.trim() || 'admin';

    if (envPasscode) {
      const userOk = safeCompareStrings(cleanUser.toLowerCase(), envUsername.toLowerCase());
      const passOk = safeCompareStrings(password, envPasscode);
      if (!userOk || !passOk) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const token = signToken(envUsername, 'admin');
      res.json({
        token,
        user: { username: envUsername, role: 'admin' },
      });
      return;
    }

    const store = ensureStore();
    if (!store.adminCredential) {
      res.status(403).json({
        error: 'Administrator setup is not yet completed.',
        setupRequired: true,
      });
      return;
    }

    const userMatches = safeCompareStrings(
      cleanUser.toLowerCase(),
      store.adminCredential.username.toLowerCase()
    );
    const passMatches = verifyScryptPassword(
      password,
      store.adminCredential.salt,
      store.adminCredential.passwordHash
    );

    if (!userMatches || !passMatches) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signToken(store.adminCredential.username, 'admin');
    res.json({
      token,
      user: { username: store.adminCredential.username, role: 'admin' },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ authenticated: true, user: req.user });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.tokenId) {
      revokedTokens.set(req.tokenId, Date.now() + TOKEN_TTL_MS);
    }
    res.json({ ok: true });
  });

  // --- Protected Admin API Routes (Require Authenticated Admin Session) ---
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({
      profile: store.profile,
      cvData: store.cvData,
      posts: store.posts,
      categories: store.categories,
      messages: store.messages,
      subscribers: store.subscribers,
    });
  });

  app.put('/api/admin/profile', requireAuth, requireAdmin, (req, res) => {
    const incoming = req.body || {};
    const store = ensureStore();
    const current = store.profile;

    const strField = (val: unknown, fallback: string, maxLen = 500): string => {
      if (typeof val !== 'string') return fallback;
      const trimmed = val.trim();
      return trimmed.slice(0, maxLen);
    };

    const nextLinkedin = strField(incoming.linkedin, current.linkedin, 200);
    const nextGithub = strField(incoming.github, current.github, 200);
    const nextAvatar = strField(incoming.avatarUrl, current.avatarUrl, 500);

    if (
      !isSafeMediaOrLinkUrl(nextLinkedin) ||
      !isSafeMediaOrLinkUrl(nextGithub) ||
      !isSafeMediaOrLinkUrl(nextAvatar)
    ) {
      res.status(400).json({ error: 'Provided URL contains an unsupported scheme.' });
      return;
    }

    const updated: Profile = {
      ...current,
      name: strField(incoming.name, current.name, 120) || current.name,
      initials: strField(incoming.initials, current.initials, 6) || current.initials,
      siteTitle: strField(incoming.siteTitle, current.siteTitle, 120) || current.siteTitle,
      tagline: strField(incoming.tagline, current.tagline, 200),
      role: strField(incoming.role, current.role, 140),
      location: strField(incoming.location, current.location, 120),
      bioShort: strField(incoming.bioShort, current.bioShort, 600),
      bioLong: strField(incoming.bioLong, current.bioLong, 2000),
      email: strField(incoming.email, current.email, 160),
      phone: strField(incoming.phone, current.phone, 40),
      experienceYears: strField(incoming.experienceYears, current.experienceYears, 60),
      linkedin: nextLinkedin,
      github: nextGithub,
      avatarUrl: nextAvatar,
    };

    store.profile = updated;
    saveStore(store);
    res.json({ profile: updated });
  });

  app.post('/api/admin/posts', requireAuth, requireAdmin, (req, res) => {
    const { title, excerpt, content, category, tags, coverImage, featured } = req.body || {};
    if (
      typeof title !== 'string' ||
      typeof excerpt !== 'string' ||
      typeof content !== 'string' ||
      typeof category !== 'string'
    ) {
      res.status(400).json({ error: 'Title, excerpt, content, and category are required.' });
      return;
    }

    const cleanTitle = title.trim().slice(0, 200);
    const cleanExcerpt = excerpt.trim().slice(0, 500);
    const cleanContent = content.trim().slice(0, 25000);
    const cleanCategory = category.trim().slice(0, 80);

    if (!cleanTitle || !cleanExcerpt || !cleanContent || !cleanCategory) {
      res.status(400).json({ error: 'Post fields cannot be empty.' });
      return;
    }

    const safeCover =
      typeof coverImage === 'string' && coverImage.trim()
        ? coverImage.trim().slice(0, 500)
        : undefined;
    if (safeCover && !isSafeMediaOrLinkUrl(safeCover)) {
      res.status(400).json({ error: 'Invalid cover image URL.' });
      return;
    }

    const parsedTags = Array.isArray(tags)
      ? tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim().replace(/^#/, '').toLowerCase().slice(0, 40))
          .filter(Boolean)
      : [];

    const wordCount = cleanContent.split(/\s+/).filter(Boolean).length;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 200));

    const store = ensureStore();
    if (featured === true) {
      store.posts = store.posts.map((p) => ({ ...p, featured: false }));
    }

    const newPost: Post = {
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      slug: sanitizePostSlug(cleanTitle),
      title: cleanTitle,
      excerpt: cleanExcerpt,
      content: cleanContent,
      category: cleanCategory,
      tags: parsedTags.length > 0 ? parsedTags : ['chronicle'],
      date: new Date().toISOString().slice(0, 10),
      readTime: `${readMinutes} min read`,
      views: 1,
      featured: Boolean(featured),
      coverImage: safeCover,
    };

    if (!store.categories.includes(cleanCategory)) {
      store.categories.push(cleanCategory);
    }

    store.posts.unshift(newPost);
    saveStore(store);

    res.status(201).json({ post: newPost, posts: store.posts, categories: store.categories });
  });

  app.put('/api/admin/posts/:id', requireAuth, requireAdmin, (req, res) => {
    const postId = String(req.params.id || '');
    const store = ensureStore();
    const index = store.posts.findIndex((p) => p.id === postId);
    if (index === -1) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const existing = store.posts[index];
    const { title, excerpt, content, category, tags, coverImage, featured } = req.body || {};

    const cleanCover =
      typeof coverImage === 'string' ? coverImage.trim().slice(0, 500) : existing.coverImage;
    if (cleanCover && !isSafeMediaOrLinkUrl(cleanCover)) {
      res.status(400).json({ error: 'Invalid cover image URL.' });
      return;
    }

    if (featured === true) {
      store.posts = store.posts.map((p) => ({ ...p, featured: false }));
    }

    const cleanTitle =
      typeof title === 'string' && title.trim() ? title.trim().slice(0, 200) : existing.title;
    const cleanContent =
      typeof content === 'string' && content.trim()
        ? content.trim().slice(0, 25000)
        : existing.content;
    const wordCount = cleanContent.split(/\s+/).filter(Boolean).length;

    const updated: Post = {
      ...existing,
      title: cleanTitle,
      slug: sanitizePostSlug(cleanTitle),
      excerpt:
        typeof excerpt === 'string' && excerpt.trim()
          ? excerpt.trim().slice(0, 500)
          : existing.excerpt,
      content: cleanContent,
      category:
        typeof category === 'string' && category.trim()
          ? category.trim().slice(0, 80)
          : existing.category,
      tags: Array.isArray(tags)
        ? tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim().replace(/^#/, '').toLowerCase().slice(0, 40))
            .filter(Boolean)
        : existing.tags,
      coverImage: cleanCover || undefined,
      featured: typeof featured === 'boolean' ? featured : existing.featured,
      readTime: `${Math.max(1, Math.ceil(wordCount / 200))} min read`,
    };

    store.posts[index] = updated;
    saveStore(store);

    res.json({ post: updated, posts: store.posts });
  });

  app.delete('/api/admin/posts/:id', requireAuth, requireAdmin, (req, res) => {
    const postId = String(req.params.id || '');
    const store = ensureStore();
    const initialLen = store.posts.length;
    store.posts = store.posts.filter((p) => p.id !== postId);
    if (store.posts.length === initialLen) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    saveStore(store);
    res.json({ ok: true, posts: store.posts });
  });

  app.delete('/api/admin/messages/:id', requireAuth, requireAdmin, (req, res) => {
    const msgId = String(req.params.id || '');
    const store = ensureStore();
    store.messages = store.messages.filter((m) => m.id !== msgId);
    saveStore(store);
    res.json({ ok: true, messages: store.messages });
  });

  // Catch unhandled /api/* routes with JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middlewares in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
