"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Profile, KegiatanLapangan } from "@/types";
import { Card, StatCard } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { Plus, Activity, Users, DollarSign } from "lucide-react";
import { formatRupiah, formatAngka } from "@/lib/utils";

interface Props {
  profile: Profile;
  wilayahList: { kecamatan: string; kelurahan: string; rw: string; rt: string; tps: string }[];
}

const BENTUK_KEGIATAN = [
  "Sosialisasi Program",
  "Door to Door",
  "Pengajian Rutin",
  "Kerja Bakti",
  "Pembagian Sembako",
  "Diskusi Warga",
  "Pendataan Pemilih",
  "Rapat Koordinasi RW",
  "Lainnya",
];

export default function KegiatanClient({ profile, wilayahList }: Props) {
  const supabase = createClient();
  const [list, setList] = useState<KegiatanLapangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const isAdmin = profile.role === "admin_dapil";

  const [form, setForm] = useState({
    kecamatan: profile.kecamatan || "",
    kelurahan: profile.kelurahan || "",
    rw: profile.rw || "",
    rt: profile.rt || "",
    tps: profile.tps || "",
    bentuk_kegiatan: "",
    jumlah_peserta: "",
    biaya: "",
    tanggal: new Date().toISOString().slice(0, 10),
    catatan: "",
  });

  const kecamatanOptions = useMemo(() => {
    if (!isAdmin && profile.kecamatan)
      return [{ value: profile.kecamatan, label: profile.kecamatan }];
    return Array.from(new Set(wilayahList.map((w) => w.kecamatan)))
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, profile, isAdmin]);

  const kelurahanOptions = useMemo(() => {
    if (!isAdmin && profile.kelurahan)
      return [{ value: profile.kelurahan, label: profile.kelurahan }];
    if (!form.kecamatan) return [];
    return Array.from(
      new Set(wilayahList.filter((w) => w.kecamatan === form.kecamatan).map((w) => w.kelurahan))
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form.kecamatan, profile, isAdmin]);

  const rwOptions = useMemo(() => {
    if (!isAdmin && profile.rw) return [{ value: profile.rw, label: profile.rw }];
    if (!form.kelurahan) return [];
    return Array.from(
      new Set(
        wilayahList
          .filter((w) => w.kecamatan === form.kecamatan && w.kelurahan === form.kelurahan)
          .map((w) => w.rw)
      )
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form, profile, isAdmin]);

  const rtOptions = useMemo(() => {
    if (!isAdmin && profile.rt) return [{ value: profile.rt, label: profile.rt }];
    if (!form.rw) return [];
    return Array.from(
      new Set(
        wilayahList
          .filter(
            (w) =>
              w.kecamatan === form.kecamatan &&
              w.kelurahan === form.kelurahan &&
              w.rw === form.rw
          )
          .map((w) => w.rt)
      )
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form, profile, isAdmin]);

  const tpsOptions = useMemo(() => {
    if (!isAdmin && profile.tps) return [{ value: profile.tps, label: profile.tps }];
    if (!form.rt) return [];
    return Array.from(
      new Set(
        wilayahList
          .filter(
            (w) =>
              w.kecamatan === form.kecamatan &&
              w.kelurahan === form.kelurahan &&
              w.rw === form.rw &&
              w.rt === form.rt
          )
          .map((w) => w.tps)
      )
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form, profile, isAdmin]);

  const loadList = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("kegiatan_lapangan")
      .select("*")
      .order("tanggal", { ascending: false })
      .limit(50);
    setList((data as KegiatanLapangan[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    loadList();
  }, []);

  const resume = useMemo(() => {
    return {
      total: list.length,
      peserta: list.reduce((s, k) => s + (k.jumlah_peserta || 0), 0),
      biaya: list.reduce((s, k) => s + Number(k.biaya || 0), 0),
    };
  }, [list]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("kegiatan_lapangan").insert({
      kecamatan: form.kecamatan,
      kelurahan: form.kelurahan,
      rw: form.rw,
      rt: form.rt,
      tps: form.tps || null,
      bentuk_kegiatan: form.bentuk_kegiatan,
      jumlah_peserta: parseInt(form.jumlah_peserta) || 0,
      biaya: parseFloat(form.biaya) || 0,
      tanggal: form.tanggal,
      catatan: form.catatan || null,
      created_by: profile.id,
    });

    if (error) {
      setMessage("Gagal: " + error.message);
    } else {
      setMessage("Kegiatan berhasil dicatat!");
      setShowForm(false);
      setForm({ ...form, bentuk_kegiatan: "", jumlah_peserta: "", biaya: "", catatan: "" });
      loadList();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Kegiatan Lapangan</h1>
          <p className="text-sm text-slate-500">Log aktivitas & resume wilayah</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="h-4 w-4" />
          Catat Kegiatan
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard title="Total Kegiatan" value={resume.total} icon={<Activity className="h-5 w-5" />} color="blue" />
        <StatCard title="Total Peserta" value={formatAngka(resume.peserta)} icon={<Users className="h-5 w-5" />} color="green" />
        <StatCard title="Total Biaya" value={formatRupiah(resume.biaya)} icon={<DollarSign className="h-5 w-5" />} color="orange" />
      </div>

      {message && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}

      {showForm && (
        <Card title="Form Kegiatan Lapangan">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Select label="Kecamatan" options={kecamatanOptions} value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value, kelurahan: "", rw: "", rt: "", tps: "" })}
                disabled={!isAdmin && !!profile.kecamatan} required />
              <Select label="Kelurahan" options={kelurahanOptions} value={form.kelurahan}
                onChange={(e) => setForm({ ...form, kelurahan: e.target.value, rw: "", rt: "", tps: "" })}
                disabled={!isAdmin && !!profile.kelurahan} required />
              <Select label="RW" options={rwOptions} value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value, rt: "", tps: "" })}
                disabled={!isAdmin && !!profile.rw} required />
              <Select label="RT" options={rtOptions} value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value, tps: "" })}
                disabled={!isAdmin && !!profile.rt} required />
              <Select label="TPS (opsional)" options={tpsOptions} value={form.tps}
                onChange={(e) => setForm({ ...form, tps: e.target.value })}
                disabled={!isAdmin && !!profile.tps} placeholder="Semua TPS" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Bentuk Kegiatan"
                options={BENTUK_KEGIATAN.map((b) => ({ value: b, label: b }))}
                value={form.bentuk_kegiatan}
                onChange={(e) => setForm({ ...form, bentuk_kegiatan: e.target.value })}
                placeholder="Pilih kegiatan"
                required
              />
              <Input label="Tanggal" type="date" value={form.tanggal}
                onChange={(e) => setForm({ ...form, tanggal: e.target.value })} required />
              <Input label="Jumlah Peserta" type="number" min="0" value={form.jumlah_peserta}
                onChange={(e) => setForm({ ...form, jumlah_peserta: e.target.value })} required />
              <Input label="Biaya (Rp)" type="number" min="0" value={form.biaya}
                onChange={(e) => setForm({ ...form, biaya: e.target.value })} placeholder="0" />
            </div>

            <Input label="Catatan (opsional)" value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })} />

            <div className="flex gap-2">
              <Button type="submit" loading={saving}>Simpan</Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Riwayat Kegiatan" subtitle="50 kegiatan terbaru">
        {loading ? (
          <p className="text-center text-slate-400 py-8">Memuat...</p>
        ) : list.length === 0 ? (
          <p className="text-center text-slate-400 py-8">Belum ada kegiatan</p>
        ) : (
          <div className="space-y-2">
            {list.map((k) => (
              <div key={k.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800">{k.bentuk_kegiatan}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(k.tanggal).toLocaleDateString("id-ID", {
                        weekday: "short", day: "numeric", month: "short", year: "numeric",
                      })}
                      {" · "}
                      {[k.kelurahan, k.rw, k.rt, k.tps].filter(Boolean).join(" › ")}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium">{k.jumlah_peserta} orang</p>
                    <p className="text-xs text-slate-500">{formatRupiah(Number(k.biaya))}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
