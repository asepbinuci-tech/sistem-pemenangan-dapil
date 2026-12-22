-- =====================================================
-- SISTEM PEMENANGAN DAPIL KOTA - Schema SQL
-- MVP / Tahap Uji Coba
-- Supabase Free Tier Compatible
-- =====================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. ENUM TYPES
-- =====================================================
CREATE TYPE user_role AS ENUM (
  'admin_dapil',
  'koordinator_kecamatan',
  'koordinator_kelurahan',
  'relawan_rw',
  'relawan_rt',
  'relawan_tps'
);

CREATE TYPE status_pemilih AS ENUM (
  'Data Awal',
  'Yakin Memilih'
);

-- =====================================================
-- 2. TABLE: profiles
-- =====================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'relawan_tps',
  kecamatan TEXT,
  kelurahan TEXT,
  rw TEXT,
  rt TEXT,
  tps TEXT,
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_wilayah ON public.profiles(kecamatan, kelurahan, rw, rt, tps);

-- =====================================================
-- 3. TABLE: wilayah_tps
-- Struktur hierarki: Kecamatan > Kelurahan > RW > RT > TPS
-- =====================================================
CREATE TABLE public.wilayah_tps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kecamatan TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  rw TEXT NOT NULL,
  rt TEXT NOT NULL,
  tps TEXT NOT NULL,
  nama_tps TEXT,
  alamat TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(kecamatan, kelurahan, rw, rt, tps)
);

CREATE INDEX idx_wilayah_kecamatan ON public.wilayah_tps(kecamatan);
CREATE INDEX idx_wilayah_kelurahan ON public.wilayah_tps(kecamatan, kelurahan);
CREATE INDEX idx_wilayah_rw ON public.wilayah_tps(kecamatan, kelurahan, rw);
CREATE INDEX idx_wilayah_rt ON public.wilayah_tps(kecamatan, kelurahan, rw, rt);
CREATE INDEX idx_wilayah_tps ON public.wilayah_tps(kecamatan, kelurahan, rw, rt, tps);

-- =====================================================
-- 4. TABLE: suara_historis (2019 & 2024)
-- =====================================================
CREATE TABLE public.suara_historis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tahun INTEGER NOT NULL CHECK (tahun IN (2019, 2024)),
  wilayah_tps_id UUID NOT NULL REFERENCES public.wilayah_tps(id) ON DELETE CASCADE,
  suara_partai JSONB NOT NULL DEFAULT '{}',
  suara_caleg JSONB NOT NULL DEFAULT '{}',
  total_suara_sah INTEGER NOT NULL DEFAULT 0,
  status_menang BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tahun, wilayah_tps_id)
);

CREATE INDEX idx_suara_historis_tahun ON public.suara_historis(tahun);
CREATE INDEX idx_suara_historis_wilayah ON public.suara_historis(wilayah_tps_id);

-- =====================================================
-- 5. TABLE: calon_pemilih
-- =====================================================
CREATE TABLE public.calon_pemilih (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nip TEXT NOT NULL,
  nama_lengkap TEXT NOT NULL,
  no_hp TEXT,
  kecamatan TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  rw TEXT NOT NULL,
  rt TEXT NOT NULL,
  tps TEXT NOT NULL,
  alamat TEXT,
  status_pemilih status_pemilih NOT NULL DEFAULT 'Data Awal',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique NIP per TPS (bisa sama NIP di TPS berbeda)
CREATE UNIQUE INDEX idx_calon_pemilih_nip_tps 
  ON public.calon_pemilih(nip, kecamatan, kelurahan, rw, rt, tps);

CREATE INDEX idx_calon_pemilih_wilayah 
  ON public.calon_pemilih(kecamatan, kelurahan, rw, rt, tps);
CREATE INDEX idx_calon_pemilih_status ON public.calon_pemilih(status_pemilih);
CREATE INDEX idx_calon_pemilih_nama ON public.calon_pemilih(nama_lengkap);
CREATE INDEX idx_calon_pemilih_nip ON public.calon_pemilih(nip);

-- =====================================================
-- 6. TABLE: kegiatan_lapangan
-- =====================================================
CREATE TABLE public.kegiatan_lapangan (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kecamatan TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  rw TEXT NOT NULL,
  rt TEXT NOT NULL,
  tps TEXT,
  bentuk_kegiatan TEXT NOT NULL,
  jumlah_peserta INTEGER NOT NULL DEFAULT 0,
  biaya NUMERIC(15,2) NOT NULL DEFAULT 0,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  catatan TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_kegiatan_wilayah 
  ON public.kegiatan_lapangan(kecamatan, kelurahan, rw, rt, tps);
CREATE INDEX idx_kegiatan_tanggal ON public.kegiatan_lapangan(tanggal);

-- =====================================================
-- 7. TABLE: suara_2029 (Entri Suara)
-- =====================================================
CREATE TABLE public.suara_2029 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wilayah_tps_id UUID NOT NULL REFERENCES public.wilayah_tps(id) ON DELETE CASCADE UNIQUE,
  suara_caleg_pks INTEGER NOT NULL DEFAULT 0,
  suara_partai_pks INTEGER NOT NULL DEFAULT 0,
  total_suara_sah INTEGER NOT NULL DEFAULT 0,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_suara_2029_wilayah ON public.suara_2029(wilayah_tps_id);

-- =====================================================
-- 8. TABLE: pengaturan (bobot proyeksi, dll)
-- =====================================================
CREATE TABLE public.pengaturan (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  deskripsi TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Default bobot proyeksi
INSERT INTO public.pengaturan (key, value, deskripsi) VALUES
  ('bobot_proyeksi', '{"yakin_memilih": 1.0, "data_awal": 0.4}', 'Bobot untuk perhitungan Proyeksi 2029'),
  ('nama_partai', '"PKS"', 'Nama partai yang dilacak'),
  ('nama_caleg', '"Caleg PKS"', 'Nama caleg yang dilacak');

-- =====================================================
-- 9. FUNGSI: Hitung Proyeksi 2029
-- =====================================================
CREATE OR REPLACE FUNCTION public.hitung_proyeksi(
  p_kecamatan TEXT DEFAULT NULL,
  p_kelurahan TEXT DEFAULT NULL,
  p_rw TEXT DEFAULT NULL,
  p_rt TEXT DEFAULT NULL,
  p_tps TEXT DEFAULT NULL
)
RETURNS TABLE (
  total_data_awal BIGINT,
  total_yakin BIGINT,
  proyeksi_suara NUMERIC,
  bobot_data_awal NUMERIC,
  bobot_yakin NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_bobot JSONB;
  v_bobot_yakin NUMERIC;
  v_bobot_awal NUMERIC;
BEGIN
  SELECT value INTO v_bobot FROM public.pengaturan WHERE key = 'bobot_proyeksi';
  v_bobot_yakin := COALESCE((v_bobot->>'yakin_memilih')::NUMERIC, 1.0);
  v_bobot_awal := COALESCE((v_bobot->>'data_awal')::NUMERIC, 0.4);

  RETURN QUERY
  SELECT
    COUNT(*) FILTER (WHERE cp.status_pemilih = 'Data Awal')::BIGINT AS total_data_awal,
    COUNT(*) FILTER (WHERE cp.status_pemilih = 'Yakin Memilih')::BIGINT AS total_yakin,
    (
      COUNT(*) FILTER (WHERE cp.status_pemilih = 'Data Awal') * v_bobot_awal +
      COUNT(*) FILTER (WHERE cp.status_pemilih = 'Yakin Memilih') * v_bobot_yakin
    )::NUMERIC AS proyeksi_suara,
    v_bobot_awal AS bobot_data_awal,
    v_bobot_yakin AS bobot_yakin
  FROM public.calon_pemilih cp
  WHERE
    (p_kecamatan IS NULL OR cp.kecamatan = p_kecamatan) AND
    (p_kelurahan IS NULL OR cp.kelurahan = p_kelurahan) AND
    (p_rw IS NULL OR cp.rw = p_rw) AND
    (p_rt IS NULL OR cp.rt = p_rt) AND
    (p_tps IS NULL OR cp.tps = p_tps);
END;
$$;

-- =====================================================
-- 10. FUNGSI: Trigger updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_calon_pemilih_updated_at
  BEFORE UPDATE ON public.calon_pemilih
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_suara_2029_updated_at
  BEFORE UPDATE ON public.suara_2029
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- 11. FUNGSI: Auto-create profile saat user signup
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'relawan_tps')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 12. HELPER FUNCTION: Cek apakah user adalah admin_dapil
-- =====================================================
CREATE OR REPLACE FUNCTION public.is_admin_dapil()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin_dapil' AND aktif = true
  );
$$;

-- =====================================================
-- 13. HELPER FUNCTION: Cek akses wilayah
-- =====================================================
CREATE OR REPLACE FUNCTION public.boleh_akses_wilayah(
  p_kecamatan TEXT,
  p_kelurahan TEXT DEFAULT NULL,
  p_rw TEXT DEFAULT NULL,
  p_rt TEXT DEFAULT NULL,
  p_tps TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid() AND aktif = true;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Admin dapil bisa akses semua
  IF v_profile.role = 'admin_dapil' THEN
    RETURN true;
  END IF;

  -- Cek kecamatan
  IF v_profile.kecamatan IS NOT NULL AND v_profile.kecamatan != p_kecamatan THEN
    RETURN false;
  END IF;

  -- Cek kelurahan
  IF v_profile.kelurahan IS NOT NULL AND (p_kelurahan IS NULL OR v_profile.kelurahan != p_kelurahan) THEN
    RETURN false;
  END IF;

  -- Cek rw
  IF v_profile.rw IS NOT NULL AND (p_rw IS NULL OR v_profile.rw != p_rw) THEN
    RETURN false;
  END IF;

  -- Cek rt
  IF v_profile.rt IS NOT NULL AND (p_rt IS NULL OR v_profile.rt != p_rt) THEN
    RETURN false;
  END IF;

  -- Cek tps
  IF v_profile.tps IS NOT NULL AND (p_tps IS NULL OR v_profile.tps != p_tps) THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

-- =====================================================
-- 14. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilayah_tps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suara_historis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calon_pemilih ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kegiatan_lapangan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suara_2029 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengaturan ENABLE ROW LEVEL SECURITY;

-- ---------- PROFILES ----------
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin_dapil());

CREATE POLICY "Admin can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.is_admin_dapil());

CREATE POLICY "Admin can update profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin_dapil());

CREATE POLICY "Admin can delete profiles"
  ON public.profiles FOR DELETE
  USING (public.is_admin_dapil());

-- ---------- WILAYAH_TPS ----------
CREATE POLICY "Authenticated users can view wilayah"
  ON public.wilayah_tps FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin can manage wilayah"
  ON public.wilayah_tps FOR ALL
  USING (public.is_admin_dapil());

-- ---------- SUARA_HISTORIS ----------
CREATE POLICY "Authenticated users can view suara historis"
  ON public.suara_historis FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin can manage suara historis"
  ON public.suara_historis FOR ALL
  USING (public.is_admin_dapil());

-- ---------- CALON_PEMILIH ----------
CREATE POLICY "View calon_pemilih sesuai wilayah"
  ON public.calon_pemilih FOR SELECT
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Insert calon_pemilih sesuai wilayah"
  ON public.calon_pemilih FOR INSERT
  WITH CHECK (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Update calon_pemilih sesuai wilayah"
  ON public.calon_pemilih FOR UPDATE
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Delete calon_pemilih sesuai wilayah"
  ON public.calon_pemilih FOR DELETE
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

-- ---------- KEGIATAN_LAPANGAN ----------
CREATE POLICY "View kegiatan sesuai wilayah"
  ON public.kegiatan_lapangan FOR SELECT
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Insert kegiatan sesuai wilayah"
  ON public.kegiatan_lapangan FOR INSERT
  WITH CHECK (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Update kegiatan sesuai wilayah"
  ON public.kegiatan_lapangan FOR UPDATE
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

CREATE POLICY "Delete kegiatan sesuai wilayah"
  ON public.kegiatan_lapangan FOR DELETE
  USING (
    public.is_admin_dapil() OR
    public.boleh_akses_wilayah(kecamatan, kelurahan, rw, rt, tps)
  );

-- ---------- SUARA_2029 ----------
CREATE POLICY "View suara_2029"
  ON public.suara_2029 FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Insert/Update suara_2029 by authorized"
  ON public.suara_2029 FOR INSERT
  WITH CHECK (
    public.is_admin_dapil() OR
    EXISTS (
      SELECT 1 FROM public.wilayah_tps wt
      WHERE wt.id = wilayah_tps_id
      AND public.boleh_akses_wilayah(wt.kecamatan, wt.kelurahan, wt.rw, wt.rt, wt.tps)
    )
  );

CREATE POLICY "Update suara_2029 by authorized"
  ON public.suara_2029 FOR UPDATE
  USING (
    public.is_admin_dapil() OR
    EXISTS (
      SELECT 1 FROM public.wilayah_tps wt
      WHERE wt.id = wilayah_tps_id
      AND public.boleh_akses_wilayah(wt.kecamatan, wt.kelurahan, wt.rw, wt.rt, wt.tps)
    )
  );

-- ---------- PENGATURAN ----------
CREATE POLICY "Anyone authenticated can view pengaturan"
  ON public.pengaturan FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admin can manage pengaturan"
  ON public.pengaturan FOR ALL
  USING (public.is_admin_dapil());

-- =====================================================
-- 15. GRANT PERMISSIONS
-- =====================================================
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- =====================================================
-- SELESAI SCHEMA
-- =====================================================
