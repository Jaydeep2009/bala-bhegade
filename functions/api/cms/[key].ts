import {
  type Env,
  ensureSchema,
  verifyAdminRequest,
  jsonResponse,
} from '../../_shared/db';

const SAFE_KEY_PATTERN = /^[a-z0-9_-]{2,48}$/;

function parseSafeKey(rawKey: string | string[] | undefined): string | null {
  if (!rawKey || typeof rawKey !== 'string') return null;
  const clean = rawKey.trim().toLowerCase();
  return SAFE_KEY_PATTERN.test(clean) ? clean : null;
}

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  try {
    const key = parseSafeKey(params.key);
    if (!key) {
      return jsonResponse({ error: 'Invalid document key.' }, 400);
    }

    await ensureSchema(env.DB);
    const row = await env.DB.prepare(
      `SELECT value, updated_at FROM site_documents WHERE doc_key = ?1`
    )
      .bind(key)
      .first<{ value: string; updated_at: string }>();

    if (!row) {
      return jsonResponse({ exists: false, key, value: null });
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(row.value);
    } catch {
      parsed = null;
    }

    return jsonResponse({
      exists: parsed !== null,
      key,
      value: parsed,
      updated_at: row.updated_at,
    });
  } catch (err) {
    console.error('GET /api/cms/:key error:', err);
    return jsonResponse({ error: 'Failed to load document.' }, 500);
  }
};

export const onRequestHead: PagesFunction<Env> = onRequestGet;

export const onRequestPut: PagesFunction<Env> = async ({ request, params, env }) => {
  try {
    const admin = await verifyAdminRequest(request, env.DB);
    if (!admin) {
      return jsonResponse({ error: 'Unauthorized. Please sign in again as admin.' }, 401);
    }

    const key = parseSafeKey(params.key);
    if (!key) {
      return jsonResponse({ error: 'Invalid document key.' }, 400);
    }

    const body = (await request.json().catch(() => null)) as { value?: unknown } | null;
    if (!body || body.value === undefined) {
      return jsonResponse({ error: 'Missing value in request body.' }, 400);
    }

    await ensureSchema(env.DB);
    const updatedAt = new Date().toISOString();
    const serialized = JSON.stringify(body.value);

    await env.DB.prepare(
      `INSERT INTO site_documents (doc_key, value, updated_at)
       VALUES (?1, ?2, ?3)
       ON CONFLICT(doc_key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at`
    )
      .bind(key, serialized, updatedAt)
      .run();

    return jsonResponse({
      ok: true,
      key,
      updated_at: updatedAt,
    });
  } catch (err) {
    console.error('PUT /api/cms/:key error:', err);
    return jsonResponse({ error: 'Failed to save document.' }, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = onRequestPut;
