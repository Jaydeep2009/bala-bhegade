import { DEFAULT_BANNER_HD_ITEMS, type BannerHdPhotoRow } from './defaultBannerPhotos';

export interface Env {
  DB: D1Database;
  BANNER_MEDIA: KVNamespace;
}

export const PORTAL_ADMIN_EMAIL = 'admin@balabhegade.com';
export const PORTAL_ADMIN_PASSWORD_HASH =
  '19e715539d15b80299a06e260982ef26b3ba53615b65a82dfa3610810d48d2bf';

let schemaInitialized = false;

export async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS banner_hd_photos (
        id TEXT PRIMARY KEY,
        title_en TEXT NOT NULL,
        title_mr TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'banner',
        image_url TEXT NOT NULL,
        thumbnail_url TEXT,
        width INTEGER,
        height INTEGER,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS banner_hd_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS site_documents (
        doc_key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `),
  ]);
  schemaInitialized = true;
}

export async function seedDefaultPhotosIfNeeded(db: D1Database): Promise<void> {
  await ensureSchema(db);
  const seededRow = await db
    .prepare(`SELECT value FROM banner_hd_meta WHERE key = 'seeded'`)
    .first<{ value: string }>();

  if (seededRow?.value === '1') {
    return;
  }

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM banner_hd_photos`)
    .first<{ cnt: number }>();

  if ((countRow?.cnt ?? 0) === 0) {
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO banner_hd_photos
        (id, title_en, title_mr, category, image_url, thumbnail_url, width, height, sort_order, created_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
    `);
    const stmts = DEFAULT_BANNER_HD_ITEMS.map((item: BannerHdPhotoRow, index: number) =>
      insertStmt.bind(
        item.id,
        item.title_en,
        item.title_mr,
        item.category,
        item.image_url,
        item.thumbnail_url ?? item.image_url,
        item.width ?? null,
        item.height ?? null,
        (index + 1) * 100,
        item.created_at
      )
    );
    await db.batch(stmts);
  }

  await db
    .prepare(`INSERT OR REPLACE INTO banner_hd_meta (key, value) VALUES ('seeded', '1')`)
    .run();
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function extractAuthToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookieHeader = request.headers.get('Cookie');
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [name, ...rest] = part.trim().split('=');
      if (name === 'bb_admin_token') {
        const val = decodeURIComponent(rest.join('='));
        if (val) return val;
      }
    }
  }
  return null;
}

export async function verifyAdminRequest(
  request: Request,
  db: D1Database
): Promise<{ email: string; token: string } | null> {
  await ensureSchema(db);
  const token = extractAuthToken(request);
  if (!token) return null;

  const session = await db
    .prepare(`SELECT token, email, expires_at FROM admin_sessions WHERE token = ?1`)
    .bind(token)
    .first<{ token: string; email: string; expires_at: string }>();

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await db.prepare(`DELETE FROM admin_sessions WHERE token = ?1`).bind(token).run();
    return null;
  }

  return { email: session.email, token: session.token };
}

export function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}
