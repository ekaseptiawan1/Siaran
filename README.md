# SIARAN — Android

Aplikasi sosial Android dengan desain modern berbasis Kotlin + Jetpack Compose.

## Status
**Tahap 1 — fondasi UI Android.** Proyek ini adalah prototipe antarmuka, bukan layanan produksi. Form login/daftar dan saldo saat ini hanya simulasi UI; belum ada akun yang disimpan atau transaksi uang/poin sungguhan.

## Fitur yang direncanakan
- Registrasi: nama depan, nama belakang, email, password.
- Login dan gerbang autentikasi (semua fitur terkunci sebelum sesi sah).
- Chat pribadi/grup, panggilan suara/video (WebRTC), live streaming konten umum.
- Pencarian pengguna sekitar berbasis izin lokasi dan pilihan tampil/tidak tampil.
- Dompet poin, top-up, ledger transaksi, hadiah live, serta tarif panggilan per menit.
- Moderasi, blokir, pelaporan, dan kontrol privasi.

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
