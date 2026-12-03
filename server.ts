import express from 'express';
import { createServer as createViteServer } from 'vite';
import { POST as signUpload } from './api/upload-sign';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Rate limit sederhana per IP (in-memory) supaya key NVIDIA tidak dikuras orang lain.
  const RATE_WINDOW_MS = 60_000;
  const RATE_MAX = 15;
  const hits = new Map<string, { count: number; resetAt: number }>();
  const rateLimit = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return next();
    }
    entry.count += 1;
    if (entry.count > RATE_MAX) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000).toString());
      return res.status(429).json({
        error: 'Too many requests',
        fallback: 'Terlalu banyak permintaan. Coba lagi sebentar lagi ya.',
      });
    }
    next();
  };
  const cleanupTimer: any = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, RATE_WINDOW_MS);
  cleanupTimer.unref?.();

  // NVIDIA NIM (OpenAI-compatible API). Key tetap di server, tidak pernah dikirim ke browser.
  const nvidiaKey = process.env.NVIDIA_API_KEY;
  const nvidiaModel = process.env.NVIDIA_MODEL || 'meta/llama-3.1-8b-instruct';
  const nvidiaBaseUrl = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/+$/, '');

  // API Route: AI Assistant Chat
  app.post('/api/assistant', rateLimit, async (req, res) => {
    try {
      const { message, history = [], portfolioContext } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }
      if (message.length > 1000) {
        return res.status(400).json({ error: 'Message too long' });
      }

      const contextPrompt = (typeof portfolioContext === 'string' ? portfolioContext.slice(0, 8000) : '') || 'Database portofolio saat ini masih kosong dan belum diisi melalui Admin Dashboard.';

      const systemInstruction = `Anda adalah asisten AI resmi untuk website portofolio ini.
Gaya bicara: Ramah, santun, berbahasa Indonesia natural, profesional, ringkas, dan to the point.
Tugas Anda:
1. Menjawab pertanyaan pengunjung HANYA berdasarkan konteks portofolio berikut. Jangan mengarang proyek, nama, email, atau keahlian yang tidak tercantum dalam konteks.
2. Jika suatu bagian masih "Belum diisi" atau kosong, beri tahu dengan jujur bahwa data tersebut belum ditambahkan oleh pemilik portofolio di Admin Dashboard.
3. Konteks Portofolio Saat Ini:
${contextPrompt}
`;

      if (nvidiaKey) {
        const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
          { role: 'system', content: systemInstruction },
        ];

        if (Array.isArray(history)) {
          for (const item of history.slice(-6)) {
            if (!item || typeof item.text !== 'string') continue;
            messages.push({
              role: item.role === 'user' ? 'user' : 'assistant',
              content: item.text.slice(0, 1000),
            });
          }
        }

        messages.push({ role: 'user', content: message });

        const nimRes = await fetch(`${nvidiaBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${nvidiaKey}`,
          },
          body: JSON.stringify({
            model: nvidiaModel,
            messages,
            temperature: 0.5,
            max_tokens: 1024,
            stream: false,
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (!nimRes.ok) {
          const errText = await nimRes.text().catch(() => '');
          throw new Error(`NVIDIA NIM ${nimRes.status}: ${errText.slice(0, 300)}`);
        }

        const data: any = await nimRes.json();
        const replyText =
          data?.choices?.[0]?.message?.content?.trim() ||
          'Maaf, saya tidak dapat memproses jawaban saat ini.';
        return res.json({ reply: replyText });
      }

      const fallback = `Silakan tinjau informasi langsung pada halaman portofolio atau kirim pesan melalui formulir Contact Me.`;
      return res.json({ reply: fallback });
    } catch (err: any) {
      console.error('Error in /api/assistant:', err);
      return res.status(500).json({
        error: 'Terjadi kendala pada asisten AI',
        fallback: 'Maaf, asisten sedang tidak dapat memproses permintaan. Silakan kirim pesan lewat formulir Contact Me.',
      });
    }
  });

  // API Route: Contact Form storage ping
  // Dev lokal: pakai handler yang sama dengan Vercel Function (api/upload-sign.ts)
  app.post('/api/upload-sign', rateLimit, async (req, res) => {
    const request = new Request(`http://${req.headers.host || 'localhost'}${req.originalUrl}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: String(req.headers.authorization || ''),
      },
      body: JSON.stringify(req.body ?? {}),
    });
    const response = await signUpload(request);
    res.status(response.status).type('application/json').send(await response.text());
  });

  app.post('/api/contact', (req, res) => {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    // Return success response; frontend also stores in localStorage for the Admin CMS
    return res.json({ success: true, message: 'Message sent successfully' });
  });

  // Route for admin page
  app.get('/admin', (_req, res) => {
    res.redirect('/admin.html');
  });

  // In development, hook Vite middleware
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve static dist
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('/admin.html', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'admin.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
