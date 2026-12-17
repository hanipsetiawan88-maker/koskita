# Panduan Setup Supabase — KosKita Full Stack

Aplikasi KosKita Web kini mendukung **Supabase** (PostgreSQL + Login Bcrypt + Storage foto/bukti bayar + Realtime sync antar perangkat) dengan tampilan UI yang tetap sama persis.

> Jika `config.js` belum diisi, aplikasi otomatis berjalan dalam **Mode Lokal (`localStorage`)** agar tetap bisa dibuka tanpa error.

## 3 Langkah Menghubungkan ke Supabase

### 1. Buat Proyek Gratis di Supabase
1. Buka [https://supabase.com](https://supabase.com) lalu buat proyek baru (Free Plan).
2. Tunggu sekitar 1 menit hingga database selesai dibuat.

### 2. Jalankan Skema SQL & Data Awal
1. Di dashboard Supabase, buka menu **SQL Editor** → **New query**.
2. Salin seluruh isi file `supabase/schema.sql`, tempel di editor, lalu klik **Run**.
3. Skrip ini otomatis membuat:
   - 10 tabel PostgreSQL (`app_users`, `kamar`, `keluhan`, `tagihan`, `jadwal_bayar`, `target_waktu`, `telat`, `rawat`, `rawat_log`, `pesan`)
   - Fungsi login aman dengan hash password `bcrypt` (`pgcrypto`)
   - Bucket **Storage** `koskita-media` untuk unggah foto kerusakan & bukti transfer
   - Publikasi **Realtime** agar data sinkron otomatis antar perangkat
   - Data contoh *The Hanna Kost* (10 kamar + akun Pemilik, Penjaga, dan 10 Penghuni dengan sandi `kos123`)

### 3. Isi Kredensial di `config.js`
1. Buka **Project Settings** → **API** di dashboard Supabase.
2. Salin **Project URL** dan **anon / public key**.
3. Buka file `config.js` lalu isi:
   ```js
   window.KOSKITA_CONFIG = {
     SUPABASE_URL: 'https://xxxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...',
     STORAGE_BUCKET: 'koskita-media'
   };
   ```
4. *Refresh* `http://localhost:8080`. Cek menu **Akun** — badge akan berubah menjadi **Supabase Cloud aktif**.
