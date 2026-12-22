"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Profile, FilterWilayah, ProyeksiResult } from "@/types";
import { StatCard, Card } from "@/components/ui/Card";
import Select from "@/components/ui/Select";
import { formatAngka, formatRupiah } from "@/lib/utils";
import {
  Users,
  TrendingUp,
  Vote,
  Activity,
  DollarSign,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface Props {
  profile: Profile;
  wilayahList: { kecamatan: string; kelurahan: string; rw: string; rt: string; tps: string }[];
}

const PAGE_SIZE = 1000;

// Ambil semua baris secara per-halaman (Supabase membatasi 1.000 baris per query),
// sehingga tidak ada permintaan berukuran besar yang berakhir error 500.
async function collectRows(builder: () => any) {
  const all: any[] = [];
  let from = 0;
  for (;;) {
    const { data, error } = await builder().range(from, from + PAGE_SIZE - 1);
    if (error || !data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return all;
}

// Terapkan filter wilayah langsung pada relasi wilayah_tps (tanpa mengirim
// ribuan id di URL query).
function applyWilayahFilter(q: any, prefix: string, filter: FilterWilayah) {
  if (filter.kecamatan) q = q.eq(`${prefix}.kecamatan`, filter.kecamatan);
  if (filter.kelurahan) q = q.eq(`${prefix}.kelurahan`, filter.kelurahan);
  if (filter.rw) q = q.eq(`${prefix}.rw`, filter.rw);
  if (filter.rt) q = q.eq(`${prefix}.rt`, filter.rt);
  if (filter.tps) q = q.eq(`${prefix}.tps`, filter.tps);
  return q;
}

export default function DashboardClient({ profile, wilayahList }: Props) {
  const supabase = createClient();
  const [filter, setFilter] = useState<FilterWilayah>({});
  const [proyeksi, setProyeksi] = useState<ProyeksiResult | null>(null);
  const [suara2019, setSuara2019] = useState({ partai: 0, caleg: 0, total: 0 });
  const [suara2024, setSuara2024] = useState({ partai: 0, caleg: 0, total: 0 });
  const [suara2029Entri, setSuara2029Entri] = useState({ caleg: 0, partai: 0, total: 0 });
  const [resumeKegiatan, setResumeKegiatan] = useState({ total: 0, peserta: 0, biaya: 0 });
  const [kegiatanList, setKegiatanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Opsi filter berjenjang
  const kecamatanOptions = useMemo(() => {
    const set = new Set(wilayahList.map((w) => w.kecamatan));
    return Array.from(set).sort().map((v) => ({ value: v, label: v }));
  }, [wilayahList]);

  const kelurahanOptions = useMemo(() => {
    if (!filter.kecamatan) return [];
    const set = new Set(
      wilayahList.filter((w) => w.kecamatan === filter.kecamatan).map((w) => w.kelurahan)
    );
    return Array.from(set).sort().map((v) => ({ value: v, label: v }));
  }, [wilayahList, filter.kecamatan]);

  const rwOptions = useMemo(() => {
    if (!filter.kelurahan) return [];
    const set = new Set(
      wilayahList
        .filter((w) => w.kecamatan === filter.kecamatan && w.kelurahan === filter.kelurahan)
        .map((w) => w.rw)
    );
    return Array.from(set).sort().map((v) => ({ value: v, label: v }));
  }, [wilayahList, filter]);

  const rtOptions = useMemo(() => {
    if (!filter.rw) return [];
    const set = new Set(
      wilayahList
        .filter(
          (w) =>
            w.kecamatan === filter.kecamatan &&
            w.kelurahan === filter.kelurahan &&
            w.rw === filter.rw
        )
        .map((w) => w.rt)
    );
    return Array.from(set).sort().map((v) => ({ value: v, label: v }));
  }, [wilayahList, filter]);

  const tpsOptions = useMemo(() => {
    if (!filter.rt) return [];
    const set = new Set(
      wilayahList
        .filter(
          (w) =>
            w.kecamatan === filter.kecamatan &&
            w.kelurahan === filter.kelurahan &&
            w.rw === filter.rw &&
            w.rt === filter.rt
        )
        .map((w) => w.tps)
    );
    return Array.from(set).sort().map((v) => ({ value: v, label: v }));
  }, [wilayahList, filter]);

  // Load data saat filter berubah
  useEffect(() => {
    async function load() {
      setLoading(true);

      // Proyeksi
      const { data: proy } = await supabase.rpc("hitung_proyeksi", {
        p_kecamatan: filter.kecamatan || null,
        p_kelurahan: filter.kelurahan || null,
        p_rw: filter.rw || null,
        p_rt: filter.rt || null,
        p_tps: filter.tps || null,
      });
      if (proy && proy[0]) setProyeksi(proy[0]);

      // 2019 — filter wilayah diterapkan langsung di relasi, ambil per halaman
      const h2019 = await collectRows(() =>
        applyWilayahFilter(
          supabase
            .from("suara_historis")
            .select(
              "suara_partai, suara_caleg, total_suara_sah, wilayah_tps!inner(kecamatan, kelurahan, rw, rt, tps)"
            )
            .eq("tahun", 2019),
          "wilayah_tps",
          filter
        )
      );
      setSuara2019({
        partai: h2019.reduce((s, r) => s + (r.suara_partai?.PKS || 0), 0),
        caleg: h2019.reduce((s, r) => s + (r.suara_caleg?.caleg_pks || 0), 0),
        total: h2019.reduce((s, r) => s + (r.total_suara_sah || 0), 0),
      });

      // 2024
      const h2024 = await collectRows(() =>
        applyWilayahFilter(
          supabase
            .from("suara_historis")
            .select(
              "suara_partai, suara_caleg, total_suara_sah, wilayah_tps!inner(kecamatan, kelurahan, rw, rt, tps)"
            )
            .eq("tahun", 2024),
          "wilayah_tps",
          filter
        )
      );
      setSuara2024({
        partai: h2024.reduce((s, r) => s + (r.suara_partai?.PKS || 0), 0),
        caleg: h2024.reduce((s, r) => s + (r.suara_caleg?.caleg_pks || 0), 0),
        total: h2024.reduce((s, r) => s + (r.total_suara_sah || 0), 0),
      });

      // Entri 2029
      const s2029 = await collectRows(() =>
        applyWilayahFilter(
          supabase
            .from("suara_2029")
            .select(
              "suara_caleg_pks, suara_partai_pks, total_suara_sah, wilayah_tps!inner(kecamatan, kelurahan, rw, rt, tps)"
            ),
          "wilayah_tps",
          filter
        )
      );
      setSuara2029Entri({
        caleg: s2029.reduce((s, r) => s + (r.suara_caleg_pks || 0), 0),
        partai: s2029.reduce((s, r) => s + (r.suara_partai_pks || 0), 0),
        total: s2029.reduce((s, r) => s + (r.total_suara_sah || 0), 0),
      });

      // Kegiatan — tabel ini menyimpan kolom wilayah sendiri, dibatasi 20 baris terbaru
      let kegQuery = supabase
        .from("kegiatan_lapangan")
        .select("*")
        .order("tanggal", { ascending: false });
      if (filter.kecamatan) kegQuery = kegQuery.eq("kecamatan", filter.kecamatan);
      if (filter.kelurahan) kegQuery = kegQuery.eq("kelurahan", filter.kelurahan);
      if (filter.rw) kegQuery = kegQuery.eq("rw", filter.rw);
      if (filter.rt) kegQuery = kegQuery.eq("rt", filter.rt);
      if (filter.tps) kegQuery = kegQuery.eq("tps", filter.tps);

      const { data: kegiatan } = await kegQuery.limit(20);
      if (kegiatan) {
        setKegiatanList(kegiatan);
        setResumeKegiatan({
          total: kegiatan.length,
          peserta: kegiatan.reduce((s, k) => s + (k.jumlah_peserta || 0), 0),
          biaya: kegiatan.reduce((s, k) => s + Number(k.biaya || 0), 0),
        });
      }

      setLoading(false);
    }
    load();
  }, [filter]);

  const chartData = [
    {
      name: "2019",
      "Suara Partai": suara2019.partai,
      "Suara Caleg": suara2019.caleg,
    },
    {
      name: "2024",
      "Suara Partai": suara2024.partai,
      "Suara Caleg": suara2024.caleg,
    },
    {
      name: "Proyeksi 2029",
      "Suara Partai": Math.round(proyeksi?.proyeksi_suara || 0),
      "Suara Caleg": Math.round(proyeksi?.proyeksi_suara || 0),
    },
    {
      name: "Entri 2029",
      "Suara Partai": suara2029Entri.partai,
      "Suara Caleg": suara2029Entri.caleg,
    },
  ];

  const updateFilter = (key: keyof FilterWilayah, value: string) => {
    setFilter((prev) => {
      const next = { ...prev, [key]: value || undefined };
      // Reset child filters
      if (key === "kecamatan") {
        delete next.kelurahan;
        delete next.rw;
        delete next.rt;
        delete next.tps;
      } else if (key === "kelurahan") {
        delete next.rw;
        delete next.rt;
        delete next.tps;
      } else if (key === "rw") {
        delete next.rt;
        delete next.tps;
      } else if (key === "rt") {
        delete next.tps;
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Dashboard Bedah TPS</h1>
        <p className="text-sm text-slate-500">Perbandingan suara historis & proyeksi 2029</p>
      </div>

      {/* Filter berjenjang */}
      <Card title="Filter Wilayah">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Select
            label="Kecamatan"
            placeholder="Semua"
            options={kecamatanOptions}
            value={filter.kecamatan || ""}
            onChange={(e) => updateFilter("kecamatan", e.target.value)}
          />
          <Select
            label="Kelurahan"
            placeholder="Semua"
            options={kelurahanOptions}
            value={filter.kelurahan || ""}
            onChange={(e) => updateFilter("kelurahan", e.target.value)}
            disabled={!filter.kecamatan}
          />
          <Select
            label="RW"
            placeholder="Semua"
            options={rwOptions}
            value={filter.rw || ""}
            onChange={(e) => updateFilter("rw", e.target.value)}
            disabled={!filter.kelurahan}
          />
          <Select
            label="RT"
            placeholder="Semua"
            options={rtOptions}
            value={filter.rt || ""}
            onChange={(e) => updateFilter("rt", e.target.value)}
            disabled={!filter.rw}
          />
          <Select
            label="TPS"
            placeholder="Semua"
            options={tpsOptions}
            value={filter.tps || ""}
            onChange={(e) => updateFilter("tps", e.target.value)}
            disabled={!filter.rt}
          />
        </div>
      </Card>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Memuat data...</div>
      ) : (
        <>
          {/* Kartu statistik */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              title="Suara Caleg 2019"
              value={formatAngka(suara2019.caleg)}
              subtitle={`Partai: ${formatAngka(suara2019.partai)}`}
              icon={<Vote className="h-5 w-5" />}
              color="blue"
            />
            <StatCard
              title="Suara Caleg 2024"
              value={formatAngka(suara2024.caleg)}
              subtitle={`Partai: ${formatAngka(suara2024.partai)}`}
              icon={<Vote className="h-5 w-5" />}
              color="purple"
            />
            <StatCard
              title="Proyeksi 2029"
              value={formatAngka(Math.round(proyeksi?.proyeksi_suara || 0))}
              subtitle={`Yakin: ${proyeksi?.total_yakin || 0} · Awal: ${proyeksi?.total_data_awal || 0}`}
              icon={<TrendingUp className="h-5 w-5" />}
              color="green"
            />
            <StatCard
              title="Entri Suara 2029"
              value={formatAngka(suara2029Entri.caleg)}
              subtitle={
                proyeksi
                  ? `Selisih: ${formatAngka(suara2029Entri.caleg - Math.round(proyeksi.proyeksi_suara))}`
                  : undefined
              }
              icon={<Users className="h-5 w-5" />}
              color="orange"
            />
          </div>

          {/* Grafik */}
          <Card title="Perbandingan Suara 2019 · 2024 · Proyeksi 2029 · Entri">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Bar dataKey="Suara Partai" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Suara Caleg" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Resume Kegiatan */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <StatCard
              title="Total Kegiatan"
              value={resumeKegiatan.total}
              icon={<Activity className="h-5 w-5" />}
              color="blue"
            />
            <StatCard
              title="Total Peserta"
              value={formatAngka(resumeKegiatan.peserta)}
              icon={<Users className="h-5 w-5" />}
              color="green"
            />
            <StatCard
              title="Total Biaya"
              value={formatRupiah(resumeKegiatan.biaya)}
              icon={<DollarSign className="h-5 w-5" />}
              color="orange"
            />
          </div>

          {kegiatanList.length > 0 && (
            <Card title="Riwayat Kegiatan Lapangan" subtitle="20 kegiatan terbaru sesuai filter">
              <div className="overflow-x-auto -mx-4 px-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-slate-500">
                      <th className="pb-2 pr-3 font-medium">Tanggal</th>
                      <th className="pb-2 pr-3 font-medium">Kegiatan</th>
                      <th className="pb-2 pr-3 font-medium">Wilayah</th>
                      <th className="pb-2 pr-3 font-medium text-right">Peserta</th>
                      <th className="pb-2 font-medium text-right">Biaya</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kegiatanList.map((k) => (
                      <tr key={k.id} className="border-b border-slate-50">
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          {new Date(k.tanggal).toLocaleDateString("id-ID")}
                        </td>
                        <td className="py-2.5 pr-3">{k.bentuk_kegiatan}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">
                          {[k.kelurahan, k.rw, k.rt, k.tps].filter(Boolean).join(" › ")}
                        </td>
                        <td className="py-2.5 pr-3 text-right">{k.jumlah_peserta}</td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          {formatRupiah(Number(k.biaya))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
