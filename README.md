# SIARAN — Android

Aplikasi sosial Android dengan desain modern berbasis Kotlin + Jetpack Compose.

## Status
**Tahap 1 selesai:** fondasi UI Android (prototipe). **Tahap 2 ditambahkan:** backend autentikasi dan database PostgreSQL. UI Android saat ini masih demo dan belum memanggil API backend; belum siap untuk transaksi sungguhan.

## Fitur yang direncanakan
- Registrasi: nama depan, nama belakang, email, password.
- Login dan gerbang autentikasi (semua fitur terkunci sebelum sesi sah).
- Chat pribadi/grup, panggilan suara/video (WebRTC), live streaming konten umum.
- Pencarian pengguna sekitar berbasis izin lokasi dan pilihan tampil/tidak tampil.
- Dompet poin, top-up, ledger transaksi, hadiah live, serta tarif panggilan per menit.
- Moderasi, blokir, pelaporan, dan kontrol privasi.

## Backend API (tahap 2)

Backend tersedia di folder `backend/` menggunakan Node.js 22, Fastify, Prisma, dan PostgreSQL.

Jalankan secara lokal dari folder `backend/`:
```bash
export POSTGRES_PASSWORD='ganti-dengan-password-lokal-kuat'
export JWT_ACCESS_SECRET="$(openssl rand -base64 48)"
export CORS_ORIGIN=''
docker compose up --build
```
API berjalan di `http://localhost:8080`; health check: `GET /health`.

Endpoint (prefix `/v1/auth`):
- `POST /register` — nama depan, nama belakang, email, password.
- `POST /login` — login email/password.
- `POST /refresh` — rotasi refresh token.
- `POST /logout` — cabut sesi aktif.
- `GET /me` — profil pengguna dengan access token.

Password minimal 12 karakter dan di-hash Argon2id. Access token berumur pendek; refresh token acak disimpan sebagai hash dan dirotasi. Endpoint login/daftar dibatasi percobaannya.

**Sebelum deployment publik:** tambahkan verifikasi email dan pemulihan password, HTTPS/TLS, CORS domain yang benar, backup terenkripsi, secret manager, monitoring, dan audit keamanan. Ganti password contoh. Jangan letakkan secret server di aplikasi Android. Backend ini fondasi awal, belum diaudit untuk produksi; jangan sambungkan pembayaran atau poin sungguhan dulu.

## Menjalankan
1. Buka repositori ini di Android Studio (Ladybug atau lebih baru).
2. Gunakan JDK 17 dan Android SDK Platform 35.
3. Sync Gradle, lalu jalankan konfigurasi **app** pada emulator/perangkat Android.

## Arsitektur produksi yang dituju
- Android: Kotlin, Jetpack Compose, Navigation Compose.
- Backend API: autentikasi terkelola atau server-side identity; password tidak pernah disimpan plaintext.
- Database: PostgreSQL dengan kontrol akses per pengguna.
- Poin: ledger append-only di server; saldo dihitung/diubah secara atomik. Jangan percaya nominal atau durasi yang dikirim klien.
- Pembayaran: payment gateway resmi; kredit poin hanya setelah webhook terverifikasi dan idempotent.
- Panggilan: WebRTC + signaling server; biaya dihitung server berdasarkan sesi terverifikasi.
- Live: ingest/distribusi melalui layanan streaming; gift melalui transaksi ledger atomik.
- Keamanan: TLS, hash password Argon2id/bcrypt sesuai penyedia, MFA opsional, rate limit, proteksi brute force, validasi input, audit log, secret di environment, backup terenkripsi, dan pengujian keamanan.

## Batasan keamanan dan privasi
Tidak ada sistem yang dapat dijamin 100% kebal peretasan atau pelacakan. Lokasi harus opt-in, presisi minimum yang diperlukan, dan bisa dimatikan. Jangan menaruh API key, private key, password, atau secret di aplikasi Android maupun repositori.

## Keselamatan pengguna
Live streaming dirancang untuk konten umum yang sesuai usia, dengan pelaporan, moderasi, dan kontrol pengguna. Fitur konten dewasa/18+ dan monetisasinya tidak termasuk dalam proyek ini.

## Tahapan berikutnya
1. Backend autentikasi dan database.
2. API dompet poin dan integrasi pembayaran.
3. Chat realtime.
4. WebRTC untuk suara/video.
5. Live streaming, gift, moderasi, dan privasi lokasi.
