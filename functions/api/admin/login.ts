import {
  type Env,
  ensureSchema,
  PORTAL_ADMIN_EMAIL,
  PORTAL_ADMIN_PASSWORD_HASH,
  sha256Hex,
  jsonResponse,
} from '../../_shared/db';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';

    if (!email || !password) {
      return jsonResponse({ error: 'Email and password are required.' }, 400);
    }

    const hash = await sha256Hex(password);
    if (email !== PORTAL_ADMIN_EMAIL || hash !== PORTAL_ADMIN_PASSWORD_HASH) {
      return jsonResponse({ error: 'Invalid email or password.' }, 401);
    }

    await ensureSchema(env.DB);

    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    await env.DB.prepare(
      `INSERT INTO admin_sessions (token, email, expires_at) VALUES (?1, ?2, ?3)`
    )
      .bind(token, PORTAL_ADMIN_EMAIL, expiresAt)
      .run();

    const cookie = `bb_admin_token=${encodeURIComponent(token)}; Path=/; Max-Age=${7 * 24 * 60 * 60}; SameSite=Lax; HttpOnly; Secure`;
    return jsonResponse(
      {
        token,
        email: PORTAL_ADMIN_EMAIL,
        expiresAt,
      },
      200,
      { 'Set-Cookie': cookie }
    );
  } catch (err) {
    console.error('Admin login error:', err);
    return jsonResponse({ error: 'Authentication service error.' }, 500);
  }
};
