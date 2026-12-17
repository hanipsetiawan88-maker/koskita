-- ============================================================
-- KosKita Full Stack — Supabase PostgreSQL Schema & Seed Data
-- The Hanna Kost
-- Jalankan seluruh file ini di: Supabase Dashboard > SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- 1. TABEL PENGGUNA (Pemilik, Penjaga, Penghuni)
create table if not exists public.app_users (
  id text primary key,
  role text not null check (role in ('pemilik', 'penjaga', 'penghuni')),
  nama text not null,
  hp text not null unique,
  email text,
  pw_hash text not null,
  created_at timestamptz not null default now()
);

-- 2. TABEL KAMAR
create table if not exists public.kamar (
  no text primary key,
  fas text not null,
  harga integer not null check (harga >= 0),
  pid text references public.app_users(id) on delete set null
);

-- 3. TABEL KELUHAN
create table if not exists public.keluhan (
  id text primary key,
  no text not null,
  pid text references public.app_users(id) on delete set null,
  kat text not null,
  des text not null,
  foto text,
  status text not null default 'Diterima' check (status in ('Diterima', 'Dijadwalkan', 'Selesai')),
  dil bigint not null,
  jp bigint,
  jadwal bigint,
  sel bigint,
  wa boolean not null default false,
  wa_at bigint
);

-- 4. TABEL TAGIHAN
create table if not exists public.tagihan (
  id text primary key,
  pid text references public.app_users(id) on delete cascade,
  mulai bigint not null,
  bulan integer not null default 3,
  nom integer not null,
  status text not null default 'Belum bayar' check (status in ('Belum bayar', 'Menunggu konfirmasi', 'Lunas')),
  bukti text,
  bayar bigint,
  auto boolean not null default false,
  tolak text,
  ingat bigint
);

-- 5. TABEL JADWAL PEMBAYARAN OTOMATIS
create table if not exists public.jadwal_bayar (
  pid text primary key references public.app_users(id) on delete cascade,
  nom integer not null,
  bulan integer not null default 3,
  berikut bigint not null
);

-- 6. TABEL TARGET WAKTU PENYELESAIAN (SLA)
create table if not exists public.target_waktu (
  kat text primary key,
  jam integer not null check (jam >= 1)
);

-- 7. TABEL LAPORAN PULANG TELAT / PULANG KAMPUNG
create table if not exists public.telat (
  id text primary key,
  pid text references public.app_users(id) on delete cascade,
  jenis text not null check (jenis in ('Pulang telat', 'Pulang kampung')),
  tgl bigint not null,
  jam text not null default '',
  sampai bigint,
  cat text not null default '',
  dibuat bigint not null
);

-- 8. TABEL PENGINGAT PEMELIHARAAN RUTIN
create table if not exists public.rawat (
  id text primary key,
  nama text not null,
  kat text not null default 'Lainnya',
  no text not null default '',
  tiap integer not null default 3,
  berikut bigint not null,
  last_done bigint
);

-- 9. TABEL RIWAYAT PEMELIHARAAN
create table if not exists public.rawat_log (
  id text primary key,
  nama text not null,
  kat text not null default 'Lainnya',
  no text not null default '',
  ts bigint not null
);

-- 10. TABEL PESAN PENGINGAT
create table if not exists public.pesan (
  id bigint generated always as identity primary key,
  pid text references public.app_users(id) on delete cascade,
  teks text not null,
  ts bigint not null
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Catatan: app_users tidak mengekspos pw_hash ke klien.
-- ============================================================
alter table public.app_users enable row level security;
alter table public.kamar enable row level security;
alter table public.keluhan enable row level security;
alter table public.tagihan enable row level security;
alter table public.jadwal_bayar enable row level security;
alter table public.target_waktu enable row level security;
alter table public.telat enable row level security;
alter table public.rawat enable row level security;
alter table public.rawat_log enable row level security;
alter table public.pesan enable row level security;

-- View publik pengguna tanpa password hash
create or replace view public.app_users_public as
select id, role, nama, hp, email
from public.app_users;

grant select on public.app_users_public to anon, authenticated;

-- Policy akses tabel operasional untuk klien web
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'kamar','keluhan','tagihan','jadwal_bayar',
    'target_waktu','telat','rawat','rawat_log','pesan'
  ] loop
    execute format('drop policy if exists "allow_all_%s" on public.%I', tbl, tbl);
    execute format('create policy "allow_all_%s" on public.%I for all to anon, authenticated using (true) with check (true)', tbl, tbl);
  end loop;
end $$;

-- app_users: hanya bisa diakses lewat RPC (login_user / create_penghuni) & view app_users_public
drop policy if exists "deny_direct_app_users" on public.app_users;
create policy "deny_direct_app_users" on public.app_users
  for select to anon, authenticated using (false);

-- ============================================================
-- RPC FUNCTIONS (Login Bcrypt, Tambah Penghuni, Reset Demo)
-- ============================================================

-- Login aman dengan verifikasi bcrypt di PostgreSQL
create or replace function public.login_user(p_role text, p_ident text, p_pw text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  u record;
  ident_clean text := lower(trim(p_ident));
begin
  select id, role, nama, hp, email, pw_hash
  into u
  from public.app_users
  where role = p_role
    and (lower(hp) = ident_clean or lower(coalesce(email, '')) = ident_clean)
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Akun tidak ditemukan untuk peran ' || p_role || '.');
  end if;

  if u.pw_hash <> crypt(p_pw, u.pw_hash) then
    return jsonb_build_object('ok', false, 'error', 'Kata sandi salah.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'user', jsonb_build_object('id', u.id, 'role', u.role, 'nama', u.nama, 'hp', u.hp, 'email', u.email)
  );
end;
$$;

grant execute on function public.login_user(text, text, text) to anon, authenticated;

-- Tambah penghuni baru dari form Data Kamar (password di-hash bcrypt di server)
create or replace function public.create_penghuni(p_id text, p_nama text, p_hp text, p_pw text default 'kos123')
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.app_users (id, role, nama, hp, pw_hash)
  values (p_id, 'penghuni', trim(p_nama), trim(p_hp), crypt(p_pw, gen_salt('bf')));

  return jsonb_build_object('ok', true, 'id', p_id);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'Nomor HP sudah terdaftar.');
end;
$$;

grant execute on function public.create_penghuni(text, text, text, text) to anon, authenticated;

-- Seed / Pulihkan data contoh The Hanna Kost
create or replace function public.seed_koskita_demo()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  h_ms bigint := 3600000;
  d_ms bigint := 86400000;
  today_ms bigint := (extract(epoch from date_trunc('day', now())) * 1000)::bigint;
  soon_ms bigint := ((floor((now_ms + 2 * h_ms) / h_ms) + 1) * h_ms)::bigint;
  pw_default text := crypt('kos123', gen_salt('bf'));
begin
  truncate table public.pesan, public.rawat_log, public.rawat, public.telat,
    public.tagihan, public.jadwal_bayar, public.keluhan, public.kamar,
    public.target_waktu, public.app_users cascade;

  -- Users
  insert into public.app_users (id, role, nama, hp, email, pw_hash) values
    ('pemilik', 'pemilik', 'Ibu Tantri', '087751414853', 'tantri@hannakost.id', pw_default),
    ('penjaga', 'penjaga', 'Pak Endra', '088215027946', null, pw_default),
    ('p1', 'penghuni', 'Trixie', '081300000001', null, pw_default),
    ('p2', 'penghuni', 'Jasmine Ruhmoatih', '081300000002', null, pw_default),
    ('p3', 'penghuni', 'Nadia Putri', '081300000003', null, pw_default),
    ('p4', 'penghuni', 'Dimas Arya', '081300000004', null, pw_default),
    ('p5', 'penghuni', 'Salsa Nabila', '081300000005', null, pw_default),
    ('p6', 'penghuni', 'Fikri Hamdan', '081300000006', null, pw_default),
    ('p7', 'penghuni', 'Laras Ayu', '081300000007', null, pw_default),
    ('p8', 'penghuni', 'Bima Sakti', '081300000008', null, pw_default),
    ('p9', 'penghuni', 'Rani Maharani', '081300000009', null, pw_default),
    ('p10', 'penghuni', 'Yoga Pratama', '081300000010', null, pw_default);

  -- 10 Kamar
  insert into public.kamar (no, fas, harga, pid) values
    ('A-01', 'AC + KM Dalam', 1500000, 'p1'),
    ('A-02', 'AC + KM Dalam', 1500000, 'p2'),
    ('A-03', 'Kipas + KM Luar', 1200000, 'p9'),
    ('A-04', 'AC + KM Luar', 1350000, 'p3'),
    ('A-05', 'Kipas + KM Luar', 1200000, 'p10'),
    ('B-01', 'AC + KM Dalam', 1500000, 'p4'),
    ('B-02', 'AC + KM Dalam', 1500000, 'p5'),
    ('B-03', 'Kipas + KM Dalam', 1300000, 'p6'),
    ('B-04', 'AC + KM Luar', 1350000, 'p7'),
    ('B-05', 'AC + KM Dalam', 1500000, 'p8');

  -- Target Waktu
  insert into public.target_waktu (kat, jam) values
    ('AC', 72), ('Toilet', 24), ('Listrik', 24),
    ('Air', 24), ('Kunci/smart lock', 12), ('Lainnya', 72);

  -- Keluhan
  insert into public.keluhan (id, no, pid, kat, des, status, dil, jp, jadwal, sel, wa, wa_at) values
    ('k1', 'A-02', 'p2', 'Air', 'Keran kamar mandi bocor', 'Diterima', now_ms - 8*h_ms, null, null, null, false, null),
    ('k2', 'B-05', 'p8', 'AC', 'AC tidak dingin sejak kemarin malam', 'Diterima', now_ms - 27*h_ms, null, null, null, false, null),
    ('k3', 'B-02', 'p5', 'Listrik', 'Stopkontak dekat meja tidak ada arus', 'Diterima', now_ms - 30*h_ms, null, null, null, false, null),
    ('k4', 'A-04', 'p3', 'Toilet', 'Flush toilet macet, air terus mengalir', 'Dijadwalkan', now_ms - 20*h_ms, now_ms - 18*h_ms, today_ms + d_ms + 10*h_ms, null, true, now_ms - 18*h_ms),
    ('k5', 'A-01', 'p1', 'Kunci/smart lock', 'Smart lock sering error saat dibuka', 'Dijadwalkan', now_ms - 5*h_ms, now_ms - 4*h_ms, soon_ms, null, true, now_ms - 4*h_ms),
    ('k6', 'B-01', 'p4', 'Listrik', 'Lampu kamar mati', 'Selesai', now_ms - 240*h_ms, now_ms - 238*h_ms, now_ms - 226*h_ms, now_ms - 222*h_ms, true, now_ms - 238*h_ms),
    ('k7', 'A-02', 'p2', 'AC', 'AC meneteskan air ke lantai', 'Selesai', now_ms - 360*h_ms, now_ms - 355*h_ms, now_ms - 316*h_ms, now_ms - 312*h_ms, true, now_ms - 355*h_ms),
    ('k8', 'B-03', 'p6', 'Air', 'Air kamar mandi kecil', 'Selesai', now_ms - 170*h_ms, now_ms - 160*h_ms, now_ms - 142*h_ms, now_ms - 140*h_ms, true, now_ms - 160*h_ms),
    ('k9', 'B-04', 'p7', 'Lainnya', 'Engsel pintu lemari lepas', 'Selesai', now_ms - 120*h_ms, now_ms - 116*h_ms, now_ms - 84*h_ms, now_ms - 82*h_ms, true, now_ms - 116*h_ms);

  -- Tagihan
  insert into public.tagihan (id, pid, mulai, bulan, nom, status, bukti, bayar, auto) values
    ('tp1', 'p1', today_ms + 4*d_ms, 3, 4500000, 'Menunggu konfirmasi', 'SAMPLE_BUKTI', null, false),
    ('tp2', 'p2', today_ms + 5*d_ms, 3, 4500000, 'Belum bayar', null, null, false),
    ('tp3', 'p3', today_ms - 20*d_ms, 3, 4050000, 'Lunas', null, today_ms - 23*d_ms, false),
    ('tp4', 'p4', today_ms + 2*d_ms, 3, 4500000, 'Belum bayar', null, null, false),
    ('tp5', 'p5', today_ms - 35*d_ms, 3, 4500000, 'Lunas', null, today_ms - 38*d_ms, false),
    ('tp6', 'p6', today_ms - 2*d_ms, 3, 3900000, 'Belum bayar', null, null, false),
    ('tp8', 'p8', today_ms - 50*d_ms, 3, 4500000, 'Lunas', null, today_ms - 53*d_ms, false),
    ('tp9', 'p9', today_ms - 10*d_ms, 3, 3600000, 'Lunas', null, today_ms - 13*d_ms, false),
    ('tp10', 'p10', today_ms + 1*d_ms, 3, 3600000, 'Belum bayar', null, null, false);

  -- Jadwal Pembayaran
  insert into public.jadwal_bayar (pid, nom, bulan, berikut) values
    ('p1', 4500000, 3, today_ms + 94*d_ms),
    ('p2', 4500000, 3, today_ms + 95*d_ms),
    ('p3', 4050000, 3, today_ms + 70*d_ms),
    ('p4', 4500000, 3, today_ms + 92*d_ms),
    ('p5', 4500000, 3, today_ms + 55*d_ms),
    ('p6', 3900000, 3, today_ms + 88*d_ms),
    ('p7', 4050000, 3, today_ms + 10*d_ms),
    ('p8', 4500000, 3, today_ms + 40*d_ms),
    ('p9', 3600000, 3, today_ms + 80*d_ms),
    ('p10', 3600000, 3, today_ms + 91*d_ms);

  -- Laporan Pulang Telat
  insert into public.telat (id, pid, jenis, tgl, jam, sampai, cat, dibuat) values
    ('l1', 'p2', 'Pulang telat', today_ms, '23:30', null, 'Kerja kelompok di kampus', now_ms - 2*h_ms),
    ('l2', 'p4', 'Pulang kampung', today_ms + 2*d_ms, '', today_ms + 5*d_ms, 'Acara keluarga di Kediri', now_ms - 20*h_ms);

  -- Pengingat Pemeliharaan
  insert into public.rawat (id, nama, kat, no, tiap, berikut, last_done) values
    ('r1', 'Servis AC semua kamar', 'AC', '', 3, today_ms + 12*d_ms + 9*h_ms, today_ms - 78*d_ms + 9*h_ms),
    ('r2', 'Cek baterai smart lock', 'Kunci/smart lock', '', 1, today_ms + 4*d_ms + 9*h_ms, today_ms - 26*d_ms + 9*h_ms),
    ('r3', 'Kuras tandon air', 'Air', '', 6, today_ms + 40*d_ms + 9*h_ms, today_ms - 140*d_ms + 9*h_ms),
    ('r4', 'Cek flush & saluran toilet', 'Toilet', 'A-04', 6, today_ms - 1*d_ms + 9*h_ms, today_ms - 181*d_ms + 9*h_ms);

  -- Riwayat Pemeliharaan
  insert into public.rawat_log (id, nama, kat, no, ts) values
    ('rl1', 'Servis AC semua kamar', 'AC', '', today_ms - 78*d_ms + 9*h_ms),
    ('rl2', 'Cek baterai smart lock', 'Kunci/smart lock', '', today_ms - 26*d_ms + 9*h_ms),
    ('rl3', 'Kuras tandon air', 'Air', '', today_ms - 140*d_ms + 9*h_ms);
end;
$$;

grant execute on function public.seed_koskita_demo() to anon, authenticated;

-- ============================================================
-- STORAGE BUCKET (Foto Kerusakan & Bukti Transfer)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('koskita-media', 'koskita-media', true)
on conflict (id) do nothing;

drop policy if exists "koskita_media_read" on storage.objects;
create policy "koskita_media_read" on storage.objects
  for select to public using (bucket_id = 'koskita-media');

drop policy if exists "koskita_media_write" on storage.objects;
create policy "koskita_media_write" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'koskita-media');

drop policy if exists "koskita_media_update" on storage.objects;
create policy "koskita_media_update" on storage.objects
  for update to anon, authenticated using (bucket_id = 'koskita-media');

-- ============================================================
-- REALTIME PUBLICATION (Sinkronisasi otomatis antar perangkat)
-- ============================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'kamar','keluhan','tagihan','jadwal_bayar',
    'target_waktu','telat','rawat','rawat_log','pesan'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- Jalankan seed awal (hanya jika belum ada pengguna)
do $$
begin
  if not exists (select 1 from public.app_users limit 1) then
    perform public.seed_koskita_demo();
  end if;
end $$;
