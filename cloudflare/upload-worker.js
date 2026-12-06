/**
 * Diaspora Mall – image upload Worker (Cloudflare Workers + R2)
 *
 * The Flutter app POSTs multipart/form-data with a single field "file" and
 * expects:  { "url": "https://<public-host>/<key>" }
 *
 * Setup (once):
 *   1. wrangler r2 bucket create diaspora-listing-images
 *   2. Make the bucket publicly readable: R2 > bucket > Settings > Public access
 *      (custom domain such as images.yourdomain.com is recommended).
 *   3. Set PUBLIC_BASE_URL in wrangler.toml to that public address.
 *   4. wrangler deploy
 *   5. Build the app with:
 *        --dart-define=IMAGE_UPLOAD_URL=https://<your-worker>.workers.dev/upload
 *
 * Optional: set a secret with `wrangler secret put UPLOAD_TOKEN` to require
 * "Authorization: Bearer <UPLOAD_TOKEN>". For real per-user protection, verify
 * the Firebase ID token the app can send via ImageUploader.authTokenProvider.
 */

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const cors = (origin = '*') => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
});

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors() },
  });

/** Detect the real file type from its first bytes instead of trusting the client. */
function sniff(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return 'image/webp';
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    if (url.pathname !== '/upload' || request.method !== 'POST') return json({ error: 'Not found' }, 404);

    if (env.UPLOAD_TOKEN) {
      const auth = request.headers.get('Authorization') || '';
      if (auth !== `Bearer ${env.UPLOAD_TOKEN}`) return json({ error: 'Unauthorized' }, 401);
    }

    const declared = Number(request.headers.get('Content-Length') || 0);
    if (declared > MAX_BYTES + 64 * 1024) return json({ error: 'This photo is too large (max 8 MB).' }, 413);

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ error: 'Invalid upload.' }, 400);
    }

    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'No file received.' }, 400);
    if (file.size > MAX_BYTES) return json({ error: 'This photo is too large (max 8 MB).' }, 413);

    const buffer = await file.arrayBuffer();
    const type = sniff(new Uint8Array(buffer.slice(0, 12)));
    if (!type || !ALLOWED[type]) return json({ error: 'Only JPG, PNG or WebP photos are allowed.' }, 415);

    const now = new Date();
    const key = `listings/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ALLOWED[type]}`;

    await env.IMAGES.put(key, buffer, {
      httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' },
    });

    return json({ url: `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`, key });
  },
};
