import {
  type Env,
  ensureSchema,
  seedDefaultPhotosIfNeeded,
  verifyAdminRequest,
  jsonResponse,
} from '../_shared/db';

const SECTION_META = {
  title_en: 'Banner HD Photos',
  title_mr: 'बॅनर एचडी फोटो',
  subtitle_en:
    'Official high-resolution portraits and public gathering photographs curated for banners, hoardings, and print designs. Click download on any photo for full HD quality.',
  subtitle_mr:
    'बॅनर, होर्डिंग्ज आणि डिझाइनसाठी अधिकृत उच्च-गुणवत्तेची छायाचित्रे. पूर्ण एचडी गुणवत्तेतील फोटो मिळवण्यासाठी कोणत्याही फोटोवरील डाउनलोड बटणावर क्लिक करा.',
};

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    await seedDefaultPhotosIfNeeded(env.DB);
    const result = await env.DB.prepare(
      `SELECT id, title_en, title_mr, category, image_url, thumbnail_url, width, height, created_at
       FROM banner_hd_photos
       ORDER BY sort_order ASC, created_at DESC`
    ).all();

    return jsonResponse({
      ...SECTION_META,
      items: result.results || [],
    });
  } catch (err) {
    console.error('GET /api/banner-hd-photos error:', err);
    return jsonResponse({ error: 'Failed to load Banner HD Photos.' }, 500);
  }
};

export const onRequestHead: PagesFunction<Env> = onRequestGet;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const admin = await verifyAdminRequest(request, env.DB);
    if (!admin) {
      return jsonResponse({ error: 'Unauthorized. Please sign in as admin.' }, 401);
    }

    await seedDefaultPhotosIfNeeded(env.DB);

    const body = (await request.json().catch(() => null)) as {
      id?: string;
      title_en?: string;
      title_mr?: string;
      category?: string;
      image_url?: string;
      thumbnail_url?: string;
      width?: number | null;
      height?: number | null;
      created_at?: string;
    } | null;

    if (!body?.image_url || !body.image_url.trim()) {
      return jsonResponse({ error: 'image_url is required.' }, 400);
    }

    const minRow = await env.DB.prepare(
      `SELECT COALESCE(MIN(sort_order), 100) AS min_order FROM banner_hd_photos`
    ).first<{ min_order: number }>();

    const nextOrder = (minRow?.min_order ?? 100) - 10;
    const id = body.id?.trim() || `bhd-${Date.now()}`;
    const titleEn = body.title_en?.trim() || 'Banner HD Photo';
    const titleMr = body.title_mr?.trim() || titleEn;
    const category = body.category?.trim() || 'banner';
    const imageUrl = body.image_url.trim();
    const thumbnailUrl = (body.thumbnail_url || imageUrl).trim();
    const createdAt = body.created_at || new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO banner_hd_photos
         (id, title_en, title_mr, category, image_url, thumbnail_url, width, height, sort_order, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
    )
      .bind(
        id,
        titleEn,
        titleMr,
        category,
        imageUrl,
        thumbnailUrl,
        body.width ?? null,
        body.height ?? null,
        nextOrder,
        createdAt
      )
      .run();

    return jsonResponse(
      {
        item: {
          id,
          title_en: titleEn,
          title_mr: titleMr,
          category,
          image_url: imageUrl,
          thumbnail_url: thumbnailUrl,
          width: body.width ?? undefined,
          height: body.height ?? undefined,
          created_at: createdAt,
        },
      },
      201
    );
  } catch (err) {
    console.error('POST /api/banner-hd-photos error:', err);
    return jsonResponse({ error: 'Failed to save Banner HD Photo.' }, 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const admin = await verifyAdminRequest(request, env.DB);
    if (!admin) {
      return jsonResponse({ error: 'Unauthorized. Please sign in as admin.' }, 401);
    }

    await ensureSchema(env.DB);
    const url = new URL(request.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) {
      return jsonResponse({ error: 'Missing photo id.' }, 400);
    }

    const existing = await env.DB.prepare(
      `SELECT image_url FROM banner_hd_photos WHERE id = ?1`
    )
      .bind(id)
      .first<{ image_url: string }>();

    if (existing?.image_url?.startsWith('/api/banner-media/')) {
      const mediaKey = existing.image_url.replace('/api/banner-media/', '');
      if (mediaKey) {
        await env.BANNER_MEDIA.delete(mediaKey).catch(() => {});
      }
    }

    await env.DB.prepare(`DELETE FROM banner_hd_photos WHERE id = ?1`).bind(id).run();
    return jsonResponse({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/banner-hd-photos error:', err);
    return jsonResponse({ error: 'Failed to delete Banner HD Photo.' }, 500);
  }
};
