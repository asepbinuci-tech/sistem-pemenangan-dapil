# Sistem Pemenangan Dapil Kota (MVP / Tahap Uji Coba)

Aplikasi web manajemen pemenangan pemilu tingkat dapil kota dengan fitur bedah TPS, input calon pemilih, proyeksi suara, log kegiatan lapangan, dan entri suara 2029.

**Stack 100% Gratis:**
- Frontend: Next.js 15 (App Router) + Tailwind CSS + Lucide Icons + Recharts
- Backend & DB: Supabase Free Tier (PostgreSQL + Auth + RLS)
- Deploy: Vercel Hobby Free Tier

---

## Fitur Utama

1. **Autentikasi & RBAC Berjenjang** — Admin Dapil, Koordinator Kecamatan/Kelurahan, Relawan RW/RT/TPS dengan Row-Level Security ketat
2. **Dashboard Bedah TPS** — Filter hierarkis Kecamatan → Kelurahan → RW → RT → TPS, perbandingan suara 2019/2024/Proyeksi 2029 + grafik
3. **Input Calon Pemilih** — Mobile-first, dropdown wilayah terkunci sesuai profil, cek duplikasi NIP, ubah status "Data Awal" → "Yakin Memilih"
4. **Proyeksi 2029 Otomatis** — Bobot dapat diatur admin (default: Yakin=1.0, Data Awal=0.4)
5. **Log Kegiatan Lapangan** — Resume total kegiatan/peserta/biaya + riwayat
6. **Entri Suara 2029** — Input angka cepat per TPS + selisih vs proyeksi
7. **Import Excel/CSV** — Data suara historis 2019 & 2024
8. **Manajemen Relawan** — Admin membuat akun + atur wilayah kerja

---

## Setup Cepat

### 1. Supabase

1. Buat project baru di [supabase.com](https://supabase.com) (Free Tier)
2. Buka **SQL Editor**, jalankan berurutan:
   - `supabase/schema.sql`
   - `supabase/seed.sql`
3. Catat **Project URL** dan **anon public key** (Settings → API)
4. Buat user admin di **Authentication → Users → Add user**:
   - Email: `admin@dapil.test`
   - Password: `AdminDapil123!`
5. Jalankan di SQL Editor:

```sql
UPDATE public.profiles
SET nama = 'Admin Dapil',
    role = 'admin_dapil',
    aktif = true
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@dapil.test');
```

### 2. Local Development

```bash
# Clone / masuk folder project
cd sistem-pemenangan-dapil

# Install dependencies
npm install

# Buat file environment
cp .env.example .env.local
# Edit .env.local isi URL & anon key Supabase

# Jalankan
npm run dev
```

Buka http://localhost:3000

### 3. Deploy ke Vercel (Gratis)

1. Push project ke GitHub
2. Import di [vercel.com](https://vercel.com)
3. Tambahkan Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

---

## Struktur Project

```
sistem-pemenangan-dapil/
├── supabase/
│   ├── schema.sql          # Tabel, index, fungsi, RLS lengkap
│   └── seed.sql            # 2 kecamatan, 12 kelurahan, ~72 TPS, data sampel
├── src/
│   ├── app/
│   │   ├── login/          # Halaman login
│   │   ├── dashboard/      # Dashboard bedah TPS + grafik
│   │   ├── calon-pemilih/  # Input & daftar calon pemilih
│   │   ├── kegiatan/       # Log kegiatan lapangan
│   │   ├── suara-2029/     # Entri suara cepat
│   │   ├── manajemen-relawan/  # Admin only
│   │   └── import/         # Import Excel/CSV (admin)
│   ├── components/
│   │   ├── ui/             # Button, Input, Select, Card
│   │   ├── layout/         # Sidebar, AppShell
│   │   ├── dashboard/      # DashboardClient
│   │   └── forms/          # Form components
│   ├── lib/
│   │   ├── supabase/       # Client, server, middleware
│   │   └── utils.ts
│   ├── types/
│   └── middleware.ts
├── package.json
├── tailwind.config.ts
└── README.md
```

---

## Akun Uji Coba (setelah seed)

| Role | Email | Password | Wilayah |
|------|-------|----------|---------|
| Admin Dapil | admin@dapil.test | AdminDapil123! | Semua |
| Koordinator Kecamatan | kordesukamaju@dapil.test | Relawan123! | Kecamatan Sukamaju |
| Relawan TPS | relawan.tps@dapil.test | Relawan123! | TPS 001 RW 01 RT 01 Mekarjaya |

> Lihat instruksi lengkap di `supabase/seed.sql` untuk membuat akun tambahan.

---

## Catatan Teknis

- **RLS**: Setiap query `calon_pemilih` dan `kegiatan_lapangan` otomatis difilter sesuai wilayah profil user. Admin dapil bypass semua.
- **Proyeksi**: Fungsi PostgreSQL `hitung_proyeksi()` dipanggil via RPC Supabase.
- **Mobile-first**: Touch target minimum 44px, sidebar collapsible di HP.
- **Free Tier Limits**: Supabase Free = 500 MB DB, 50.000 MAU. Vercel Hobby = unlimited bandwidth untuk personal.

---

## Lisensi

MIT — Bebas digunakan untuk keperluan kampanye dan organisasi politik.
