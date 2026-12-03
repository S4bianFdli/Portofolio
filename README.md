<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/fcdefcee-8d29-4552-a293-e888db37db31

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `NVIDIA_API_KEY` in [.env.local](.env.local) to your NVIDIA NIM API key (get one at build.nvidia.com)
3. Run the app:
   `npm run dev`

## Deploy ke Vercel

1. Push project ke GitHub, lalu *Import Project* di Vercel (framework terdeteksi Vite, `vercel.json` sudah diatur).
2. Di Project Settings → Environment Variables, isi `NVIDIA_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FIREBASE_API_KEY` (lihat `.env.example`), lalu **Redeploy**.
3. Firebase Console → Authentication → Settings → Authorized domains: tambahkan domain `*.vercel.app` / domain kustom kamu.
4. Asisten AI berjalan sebagai Vercel Function di `api/assistant.ts` (`server.ts` hanya untuk dev lokal).

Lokal: salin `.env.example` ke `.env`, isi `NVIDIA_API_KEY`, lalu `npm install && npm run dev`.

### Domain `yansxiters.my.id`
1. Vercel → Project → Settings → Domains → tambahkan `yansxiters.my.id` (dan `www.yansxiters.my.id`, set redirect www → domain utama).
2. Di DNS registrar, buat record persis seperti yang ditampilkan Vercel di halaman Domains (biasanya A `76.76.21.21` untuk root dan CNAME `cname.vercel-dns.com` untuk `www`).
3. Firebase Console → Authentication → Settings → Authorized domains: tambahkan `yansxiters.my.id` dan `www.yansxiters.my.id`.

### Upload file tanpa Firebase Storage
Firebase Storage kini butuh paket Blaze, jadi upload memakai **Cloudinary** (paket gratis: gambar & PDF maks 10 MB, video maks 100 MB).
Server (`api/upload-sign.ts`) hanya menandatangani upload untuk admin yang login; API secret tidak pernah ke browser.
Jika Cloudinary belum diisi, gambar tetap tersimpan terkompres di Firestore dan PDF kecil (<= 640 KB) juga bisa; CV/video butuh Cloudinary atau tempel URL.
Deploy rules cukup: `firebase deploy --only firestore:rules` (`storage.rules` tidak dipakai lagi).

### Cloudinary: wajib aktifkan pengiriman PDF
Akun Cloudinary gratis memblokir pengiriman PDF secara default. Aktifkan di Console → Settings → Security → **Allow delivery of PDF and ZIP files**, kalau tidak, CV/sertifikat PDF tidak bisa dibuka (error 401).
