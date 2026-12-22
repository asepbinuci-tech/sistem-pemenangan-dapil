export type UserRole =
  | "admin_dapil"
  | "koordinator_kecamatan"
  | "koordinator_kelurahan"
  | "relawan_rw"
  | "relawan_rt"
  | "relawan_tps";

export type StatusPemilih = "Data Awal" | "Yakin Memilih";

export interface Profile {
  id: string;
  nama: string;
  role: UserRole;
  kecamatan: string | null;
  kelurahan: string | null;
  rw: string | null;
  rt: string | null;
  tps: string | null;
  aktif: boolean;
  created_at: string;
  updated_at: string;
}

export interface WilayahTPS {
  id: string;
  kecamatan: string;
  kelurahan: string;
  rw: string;
  rt: string;
  tps: string;
  nama_tps: string | null;
  alamat: string | null;
}

export interface SuaraHistoris {
  id: string;
  tahun: 2019 | 2024;
  wilayah_tps_id: string;
  suara_partai: Record<string, number>;
  suara_caleg: Record<string, number>;
  total_suara_sah: number;
  status_menang: boolean;
}

export interface CalonPemilih {
  id: string;
  nip: string;
  nama_lengkap: string;
  no_hp: string | null;
  kecamatan: string;
  kelurahan: string;
  rw: string;
  rt: string;
  tps: string;
  alamat: string | null;
  status_pemilih: StatusPemilih;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface KegiatanLapangan {
  id: string;
  kecamatan: string;
  kelurahan: string;
  rw: string;
  rt: string;
  tps: string | null;
  bentuk_kegiatan: string;
  jumlah_peserta: number;
  biaya: number;
  tanggal: string;
  catatan: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Suara2029 {
  id: string;
  wilayah_tps_id: string;
  suara_caleg_pks: number;
  suara_partai_pks: number;
  total_suara_sah: number;
  updated_by: string | null;
  updated_at: string;
}

export interface Pengaturan {
  id: string;
  key: string;
  value: Record<string, unknown>;
  deskripsi: string | null;
}

export interface ProyeksiResult {
  total_data_awal: number;
  total_yakin: number;
  proyeksi_suara: number;
  bobot_data_awal: number;
  bobot_yakin: number;
}

export interface FilterWilayah {
  kecamatan?: string;
  kelurahan?: string;
  rw?: string;
  rt?: string;
  tps?: string;
}
