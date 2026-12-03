// Vercel Function: POST /api/upload-sign
// Memberi tanda tangan (signature) upload Cloudinary HANYA untuk admin yang login Firebase.
// API secret Cloudinary tidak pernah keluar dari server.
import { createHash } from 'node:crypto';

const ALLOWED_FOLDERS = ['projects', 'certificates', 'cv', 'avatars'];
const ALLOWED_RESOURCES = ['image', 'video'];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

async function isAdminToken(idToken: string): Promise<boolean> {
  const key = process.env.FIREBASE_API_KEY;
  if (!key) throw new Error('FIREBASE_API_KEY belum diset');
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!res.ok) return false;
  const data: any = await res.json();
  const user = data?.users?.[0];
  const adminEmail = (process.env.ADMIN_EMAIL || 'ynnzstore@gmail.com').toLowerCase();
  return !!user && user.emailVerified === true && String(user.email || '').toLowerCase() === adminEmail;
}

export async function POST(request: Request): Promise<Response> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return json({ error: 'not_configured', message: 'Cloudinary belum dikonfigurasi di server.' }, 503);
  }

  const auth = request.headers.get('authorization') || '';
  const idToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!idToken) return json({ error: 'unauthorized', message: 'Token login tidak ada.' }, 401);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request', message: 'Body harus JSON.' }, 400);
  }
  const folder = String(body?.folder || '');
  const resourceType = String(body?.resourceType || 'image');
  if (!ALLOWED_FOLDERS.includes(folder) || !ALLOWED_RESOURCES.includes(resourceType)) {
    return json({ error: 'bad_request', message: 'Folder atau tipe file tidak valid.' }, 400);
  }

  try {
    if (!(await isAdminToken(idToken))) {
      return json({ error: 'forbidden', message: 'Hanya admin yang boleh mengunggah.' }, 403);
    }
  } catch (err) {
    console.error('upload-sign verify error:', err);
    return json({ error: 'server_error', message: 'Gagal memverifikasi admin.' }, 500);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const cloudFolder = `portfolio/${folder}`;
  const signature = signParams({ folder: cloudFolder, timestamp }, apiSecret);
  return json({ cloudName, apiKey, timestamp, folder: cloudFolder, signature, resourceType });
}
