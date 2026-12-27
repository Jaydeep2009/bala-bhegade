import { type Env } from '../../_shared/db';

interface MediaMetadata {
  contentType?: string;
  filename?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, params, env }) => {
  try {
    const id = params.id;
    if (!id || typeof id !== 'string') {
      return new Response('Not found', { status: 404 });
    }

    const { value, metadata } = await env.BANNER_MEDIA.getWithMetadata<MediaMetadata>(
      id,
      'arrayBuffer'
    );

    if (!value) {
      return new Response('Image not found', { status: 404 });
    }

    return new Response(request.method === 'HEAD' ? null : value, {
      status: 200,
      headers: {
        'Content-Type': metadata?.contentType || 'image/jpeg',
        'Content-Length': String(value.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Disposition': `inline; filename="${(metadata?.filename || id).replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
      },
    });
  } catch (err) {
    console.error('GET /api/banner-media/:id error:', err);
    return new Response('Internal server error', { status: 500 });
  }
};

export const onRequestHead: PagesFunction<Env> = onRequestGet;
