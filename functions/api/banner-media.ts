import { type Env, verifyAdminRequest, jsonResponse } from '../_shared/db';

const MAX_BYTES = 20 * 1024 * 1024; // 20MB

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const admin = await verifyAdminRequest(request, env.DB);
    if (!admin) {
      return jsonResponse({ error: 'Unauthorized. Please sign in as admin.' }, 401);
    }

    let fileBytes: ArrayBuffer;
    let contentType = request.headers.get('Content-Type') || 'application/octet-stream';
    let filename = request.headers.get('X-File-Name') || 'banner-photo.jpg';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        return jsonResponse({ error: 'No image file provided.' }, 400);
      }
      if (!file.type.startsWith('image/')) {
        return jsonResponse({ error: 'Invalid image file type.' }, 400);
      }
      if (file.size > MAX_BYTES) {
        return jsonResponse({ error: 'File exceeds 20MB limit.' }, 400);
      }
      fileBytes = await file.arrayBuffer();
      contentType = file.type;
      filename = file.name || filename;
    } else {
      if (!contentType.startsWith('image/')) {
        return jsonResponse({ error: 'Invalid image content type.' }, 400);
      }
      fileBytes = await request.arrayBuffer();
      if (fileBytes.byteLength === 0 || fileBytes.byteLength > MAX_BYTES) {
        return jsonResponse({ error: 'Image size must be between 1 byte and 20MB.' }, 400);
      }
    }

    const ext =
      contentType === 'image/png'
        ? 'png'
        : contentType === 'image/webp'
          ? 'webp'
          : 'jpg';
    const key = `media-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

    await env.BANNER_MEDIA.put(key, fileBytes, {
      metadata: { contentType, filename },
    });

    return jsonResponse(
      {
        url: `/api/banner-media/${key}`,
        key,
      },
      201
    );
  } catch (err) {
    console.error('POST /api/banner-media error:', err);
    return jsonResponse({ error: 'Media upload failed.' }, 500);
  }
};
