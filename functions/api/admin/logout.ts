import { type Env, ensureSchema, extractAuthToken, jsonResponse } from '../../_shared/db';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensureSchema(env.DB);
    const token = extractAuthToken(request);
    if (token) {
      await env.DB.prepare(`DELETE FROM admin_sessions WHERE token = ?1`).bind(token).run();
    }
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': 'bb_admin_token=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly; Secure' }
    );
  } catch (err) {
    console.error('Admin logout error:', err);
    return jsonResponse({ error: 'Logout failed.' }, 500);
  }
};
