// Vercel Function: POST /api/assistant
// Asisten AI portofolio memakai NVIDIA NIM (OpenAI-compatible). Key hanya ada di server.

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 15;
const hits = new Map<string, { count: number; resetAt: number }>();

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function clientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  return (xff ? xff.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'unknown';
}

// Rate limit best-effort per instance. Untuk batas yang ketat, pakai Vercel Firewall (Rate Limiting).
function retryAfterSeconds(ip: string): number {
  const now = Date.now();
  if (hits.size > 1000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return 0;
  }
  entry.count += 1;
  return entry.count > RATE_MAX ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

export async function POST(request: Request): Promise<Response> {
  const retry = retryAfterSeconds(clientIp(request));
  if (retry > 0) {
    return json(
      { error: 'Too many requests', fallback: 'Terlalu banyak permintaan. Coba lagi sebentar lagi ya.' },
      429,
      { 'Retry-After': String(retry) },
    );
  }

  try {
    const raw = await request.text();
    if (raw.length > 100_000) return json({ error: 'Payload too large' }, 413);

    let body: any;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }

    const { message, history = [], portfolioContext } = body ?? {};
    if (!message || typeof message !== 'string') return json({ error: 'Message is required' }, 400);
    if (message.length > 1000) return json({ error: 'Message too long' }, 400);

    const contextPrompt =
      (typeof portfolioContext === 'string' ? portfolioContext.slice(0, 8000) : '') ||
      'Database portofolio saat ini masih kosong dan belum diisi melalui Admin Dashboard.';

    const systemInstruction = `Anda adalah asisten AI resmi untuk website portofolio ini.
Gaya bicara: Ramah, santun, berbahasa Indonesia natural, profesional, ringkas, dan to the point.
Tugas Anda:
1. Menjawab pertanyaan pengunjung HANYA berdasarkan konteks portofolio berikut. Jangan mengarang proyek, nama, email, atau keahlian yang tidak tercantum dalam konteks.
2. Jika suatu bagian masih "Belum diisi" atau kosong, beri tahu dengan jujur bahwa data tersebut belum ditambahkan oleh pemilik portofolio di Admin Dashboard.
3. Konteks Portofolio Saat Ini:
${contextPrompt}
`;

    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) {
      return json({
        reply: 'Silakan tinjau informasi langsung pada halaman portofolio atau kirim pesan melalui formulir Contact Me.',
      });
    }

    const model = process.env.NVIDIA_MODEL || 'meta/llama-3.1-8b-instruct';
    const baseUrl = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/+$/, '');

    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      { role: 'system', content: systemInstruction },
    ];
    if (Array.isArray(history)) {
      for (const item of history.slice(-6)) {
        if (!item || typeof item.text !== 'string') continue;
        messages.push({ role: item.role === 'user' ? 'user' : 'assistant', content: item.text.slice(0, 1000) });
      }
    }
    messages.push({ role: 'user', content: message });

    const nimRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 1024, stream: false }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!nimRes.ok) {
      const errText = await nimRes.text().catch(() => '');
      throw new Error(`NVIDIA NIM ${nimRes.status}: ${errText.slice(0, 300)}`);
    }

    const data: any = await nimRes.json();
    const reply = data?.choices?.[0]?.message?.content?.trim() || 'Maaf, saya tidak dapat memproses jawaban saat ini.';
    return json({ reply });
  } catch (err) {
    console.error('Error in /api/assistant:', err);
    return json(
      {
        error: 'Terjadi kendala pada asisten AI',
        fallback: 'Maaf, asisten sedang tidak dapat memproses permintaan. Silakan kirim pesan lewat formulir Contact Me.',
      },
      500,
    );
  }
}
