-- =====================================================
-- SISTEM PEMENANGAN DAPIL KOTA - Seed Data
-- 2 Kecamatan, 12 Kelurahan, ~80 TPS sampel
-- =====================================================

-- Catatan: 
-- 1. Jalankan schema.sql terlebih dahulu.
-- 2. Buat user di Supabase Auth Dashboard, lalu update profiles.
-- 3. Atau gunakan email/password di bawah setelah signup.

-- =====================================================
-- 1. WILAYAH TPS (2 Kecamatan, 12 Kelurahan, ~80 TPS)
-- =====================================================

-- Kecamatan A: "Kecamatan Sukamaju" (6 Kelurahan)
-- Kecamatan B: "Kecamatan Mulyorejo" (6 Kelurahan)

DO $$
DECLARE
  kec TEXT;
  kel TEXT;
  rw_num INT;
  rt_num INT;
  tps_num INT;
  tps_id UUID;
  i INT;
BEGIN
  -- ========== KECAMATAN SUKAMAJU ==========
  FOR kel IN SELECT unnest(ARRAY[
    'Kelurahan Mekarjaya',
    'Kelurahan Cijantung',
    'Kelurahan Ciracas',
    'Kelurahan Susukan',
    'Kelurahan Rambutan',
    'Kelurahan Gedong'
  ])
  LOOP
    -- Setiap kelurahan punya 2-3 RW, setiap RW 2 RT, setiap RT 2-3 TPS
    FOR rw_num IN 1..3 LOOP
      FOR rt_num IN 1..2 LOOP
        FOR tps_num IN 1..2 LOOP
          INSERT INTO public.wilayah_tps (kecamatan, kelurahan, rw, rt, tps, nama_tps)
          VALUES (
            'Kecamatan Sukamaju',
            kel,
            'RW ' || LPAD(rw_num::TEXT, 2, '0'),
            'RT ' || LPAD(rt_num::TEXT, 2, '0'),
            'TPS ' || LPAD(tps_num::TEXT, 3, '0'),
            'TPS ' || tps_num || ' ' || kel
          )
          ON CONFLICT DO NOTHING;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;

  -- ========== KECAMATAN MULYOREJO ==========
  FOR kel IN SELECT unnest(ARRAY[
    'Kelurahan Manyar',
    'Kelurahan Kalijudan',
    'Kelurahan Kertajaya',
    'Kelurahan Dukuh Setro',
    'Kelurahan Gubeng',
    'Kelurahan Airlangga'
  ])
  LOOP
    FOR rw_num IN 1..3 LOOP
      FOR rt_num IN 1..2 LOOP
        FOR tps_num IN 1..2 LOOP
          INSERT INTO public.wilayah_tps (kecamatan, kelurahan, rw, rt, tps, nama_tps)
          VALUES (
            'Kecamatan Mulyorejo',
            kel,
            'RW ' || LPAD(rw_num::TEXT, 2, '0'),
            'RT ' || LPAD(rt_num::TEXT, 2, '0'),
            'TPS ' || LPAD(tps_num::TEXT, 3, '0'),
            'TPS ' || tps_num || ' ' || kel
          )
          ON CONFLICT DO NOTHING;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;

-- =====================================================
-- 2. SUARA HISTORIS 2019 & 2024 (acak realistis)
-- =====================================================
DO $$
DECLARE
  rec RECORD;
  s_partai_2019 INT;
  s_caleg_2019 INT;
  s_partai_2024 INT;
  s_caleg_2024 INT;
  total_2019 INT;
  total_2024 INT;
BEGIN
  FOR rec IN SELECT id FROM public.wilayah_tps
  LOOP
    -- 2019
    s_partai_2019 := 80 + floor(random() * 120)::INT;  -- 80-200
    s_caleg_2019 := floor(s_partai_2019 * (0.4 + random() * 0.3))::INT; -- 40-70% dari partai
    total_2019 := 400 + floor(random() * 300)::INT; -- 400-700

    INSERT INTO public.suara_historis (
      tahun, wilayah_tps_id, suara_partai, suara_caleg, total_suara_sah, status_menang
    ) VALUES (
      2019,
      rec.id,
      jsonb_build_object('PKS', s_partai_2019, 'lainnya', total_2019 - s_partai_2019),
      jsonb_build_object('caleg_pks', s_caleg_2019),
      total_2019,
      (s_caleg_2019 > 100)
    ) ON CONFLICT DO NOTHING;

    -- 2024 (sedikit naik/turun dari 2019)
    s_partai_2024 := GREATEST(50, s_partai_2019 + floor(random() * 60 - 20)::INT);
    s_caleg_2024 := floor(s_partai_2024 * (0.45 + random() * 0.25))::INT;
    total_2024 := GREATEST(350, total_2019 + floor(random() * 80 - 30)::INT);

    INSERT INTO public.suara_historis (
      tahun, wilayah_tps_id, suara_partai, suara_caleg, total_suara_sah, status_menang
    ) VALUES (
      2024,
      rec.id,
      jsonb_build_object('PKS', s_partai_2024, 'lainnya', total_2024 - s_partai_2024),
      jsonb_build_object('caleg_pks', s_caleg_2024),
      total_2024,
      (s_caleg_2024 > 110)
    ) ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- =====================================================
-- 3. CONTOH CALON PEMILIH (sekitar 150 data)
-- =====================================================
DO $$
DECLARE
  rec RECORD;
  i INT;
  names TEXT[] := ARRAY[
    'Ahmad Fauzi', 'Siti Aminah', 'Budi Santoso', 'Dewi Lestari', 'Eko Prasetyo',
    'Fitri Handayani', 'Gunawan Wijaya', 'Hani Rahayu', 'Irfan Maulana', 'Joko Widodo',
    'Kartika Sari', 'Lukman Hakim', 'Maya Putri', 'Nurul Hidayah', 'Omar Abdullah',
    'Putri Ayu', 'Rizki Ramadhan', 'Sari Wulandari', 'Taufik Hidayat', 'Umi Kulsum',
    'Vina Melati', 'Wahyu Nugroho', 'Xenia Putri', 'Yusuf Ibrahim', 'Zahra Aulia'
  ];
  status_arr status_pemilih[] := ARRAY['Data Awal', 'Yakin Memilih'];
BEGIN
  FOR rec IN SELECT * FROM public.wilayah_tps ORDER BY random() LIMIT 40
  LOOP
    FOR i IN 1..(2 + floor(random() * 3)::INT) LOOP  -- 2-4 pemilih per TPS sampel
      INSERT INTO public.calon_pemilih (
        nip, nama_lengkap, no_hp, kecamatan, kelurahan, rw, rt, tps,
        alamat, status_pemilih
      ) VALUES (
        '32' || LPAD((floor(random()*9000000000)+1000000000)::TEXT, 10, '0'),
        names[1 + floor(random() * array_length(names, 1))::INT],
        '08' || LPAD((floor(random()*900000000)+100000000)::TEXT, 9, '0'),
        rec.kecamatan,
        rec.kelurahan,
        rec.rw,
        rec.rt,
        rec.tps,
        'Jl. Contoh No. ' || (10 + floor(random()*90)::INT),
        status_arr[1 + floor(random() * 2)::INT]
      ) ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- =====================================================
-- 4. CONTOH KEGIATAN LAPANGAN
-- =====================================================
DO $$
DECLARE
  rec RECORD;
  kegiatan TEXT[] := ARRAY[
    'Sosialisasi Program', 'Door to Door', 'Pengajian Rutin',
    'Kerja Bakti', 'Pembagian Sembako', 'Diskusi Warga',
    'Pendataan Pemilih', 'Rapat Koordinasi RW'
  ];
BEGIN
  FOR rec IN SELECT * FROM public.wilayah_tps ORDER BY random() LIMIT 25
  LOOP
    INSERT INTO public.kegiatan_lapangan (
      kecamatan, kelurahan, rw, rt, tps,
      bentuk_kegiatan, jumlah_peserta, biaya, tanggal
    ) VALUES (
      rec.kecamatan,
      rec.kelurahan,
      rec.rw,
      rec.rt,
      rec.tps,
      kegiatan[1 + floor(random() * array_length(kegiatan, 1))::INT],
      15 + floor(random() * 50)::INT,
      (50000 + floor(random() * 450000)::INT)::NUMERIC,
      CURRENT_DATE - (floor(random() * 60)::INT)
    );
  END LOOP;
END $$;

-- =====================================================
-- 5. CATATAN SETUP AKUN DUMMY
-- =====================================================
-- Setelah menjalankan schema + seed:
--
-- 1. Buka Supabase Dashboard > Authentication > Users > Add user
--
--    a. Admin Dapil:
--       Email   : admin@dapil.test
--       Password: AdminDapil123!
--       Setelah dibuat, jalankan:
--
--       UPDATE public.profiles
--       SET nama = 'Admin Dapil',
--           role = 'admin_dapil',
--           aktif = true
--       WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@dapil.test');
--
--    b. Koordinator Kecamatan Sukamaju:
--       Email   : kordesukamaju@dapil.test
--       Password: Relawan123!
--
--       UPDATE public.profiles
--       SET nama = 'Koordinator Sukamaju',
--           role = 'koordinator_kecamatan',
--           kecamatan = 'Kecamatan Sukamaju',
--           aktif = true
--       WHERE id = (SELECT id FROM auth.users WHERE email = 'kordesukamaju@dapil.test');
--
--    c. Relawan TPS (contoh):
--       Email   : relawan.tps@dapil.test
--       Password: Relawan123!
--
--       UPDATE public.profiles
--       SET nama = 'Relawan TPS Contoh',
--           role = 'relawan_tps',
--           kecamatan = 'Kecamatan Sukamaju',
--           kelurahan = 'Kelurahan Mekarjaya',
--           rw = 'RW 01',
--           rt = 'RT 01',
--           tps = 'TPS 001',
--           aktif = true
--       WHERE id = (SELECT id FROM auth.users WHERE email = 'relawan.tps@dapil.test');
--
-- 2. Atau gunakan fitur Manajemen Relawan di aplikasi setelah login sebagai admin.

SELECT 'Seed selesai. Jumlah TPS: ' || COUNT(*) FROM public.wilayah_tps;
SELECT 'Jumlah calon pemilih: ' || COUNT(*) FROM public.calon_pemilih;
SELECT 'Jumlah kegiatan: ' || COUNT(*) FROM public.kegiatan_lapangan;
