"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Profile, CalonPemilih, StatusPemilih } from "@/types";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { Plus, Search, CheckCircle, AlertTriangle } from "lucide-react";

interface Props {
  profile: Profile;
  wilayahList: { kecamatan: string; kelurahan: string; rw: string; rt: string; tps: string }[];
}

export default function CalonPemilihClient({ profile, wilayahList }: Props) {
  const supabase = createClient();
  const [list, setList] = useState<CalonPemilih[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dupWarning, setDupWarning] = useState("");
  const [message, setMessage] = useState("");

  // Form state — dikunci sesuai profil relawan
  const [form, setForm] = useState({
    nip: "",
    nama_lengkap: "",
    no_hp: "",
    kecamatan: profile.kecamatan || "",
    kelurahan: profile.kelurahan || "",
    rw: profile.rw || "",
    rt: profile.rt || "",
    tps: profile.tps || "",
    alamat: "",
    status_pemilih: "Data Awal" as StatusPemilih,
  });

  const isAdmin = profile.role === "admin_dapil";

  // Opsi wilayah (terkunci jika bukan admin)
  const kecamatanOptions = useMemo(() => {
    if (!isAdmin && profile.kecamatan) {
      return [{ value: profile.kecamatan, label: profile.kecamatan }];
    }
    return Array.from(new Set(wilayahList.map((w) => w.kecamatan)))
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, profile, isAdmin]);

  const kelurahanOptions = useMemo(() => {
    if (!isAdmin && profile.kelurahan) {
      return [{ value: profile.kelurahan, label: profile.kelurahan }];
    }
    if (!form.kecamatan) return [];
    return Array.from(
      new Set(
        wilayahList.filter((w) => w.kecamatan === form.kecamatan).map((w) => w.kelurahan)
      )
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form.kecamatan, profile, isAdmin]);

  const rwOptions = useMemo(() => {
    if (!isAdmin && profile.rw) {
      return [{ value: profile.rw, label: profile.rw }];
    }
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
    if (!isAdmin && profile.rt) {
      return [{ value: profile.rt, label: profile.rt }];
    }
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
    if (!isAdmin && profile.tps) {
      return [{ value: profile.tps, label: profile.tps }];
    }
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
    let query = supabase
      .from("calon_pemilih")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (search) {
      query = query.or(
        `nama_lengkap.ilike.%${search}%,nip.ilike.%${search}%,no_hp.ilike.%${search}%`
      );
    }

    const { data } = await query;
    setList((data as CalonPemilih[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    loadList();
  }, []);

  // Cek duplikasi NIP
  const checkDup = async (nip: string) => {
    if (!nip || !form.tps) {
      setDupWarning("");
      return;
    }
    const { data } = await supabase
      .from("calon_pemilih")
      .select("id, nama_lengkap")
      .eq("nip", nip)
      .eq("kecamatan", form.kecamatan)
      .eq("kelurahan", form.kelurahan)
      .eq("rw", form.rw)
      .eq("rt", form.rt)
      .eq("tps", form.tps)
      .limit(1);

    if (data && data.length > 0) {
      setDupWarning(`NIP sudah terdaftar atas nama: ${data[0].nama_lengkap}`);
    } else {
      setDupWarning("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dupWarning) return;
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("calon_pemilih").insert({
      ...form,
      created_by: profile.id,
    });

    if (error) {
      setMessage("Gagal menyimpan: " + error.message);
    } else {
      setMessage("Calon pemilih berhasil ditambahkan!");
      setForm({
        ...form,
        nip: "",
        nama_lengkap: "",
        no_hp: "",
        alamat: "",
        status_pemilih: "Data Awal",
      });
      setShowForm(false);
      loadList();
    }
    setSaving(false);
  };

  const updateStatus = async (id: string, status: StatusPemilih) => {
    await supabase
      .from("calon_pemilih")
      .update({ status_pemilih: status })
      .eq("id", id);
    loadList();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Calon Pemilih</h1>
          <p className="text-sm text-slate-500">Input & kelola data pemilih potensial</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>

      {message && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}

      {showForm && (
        <Card title="Form Input Calon Pemilih">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="NIP / NIK"
                value={form.nip}
                onChange={(e) => {
                  setForm({ ...form, nip: e.target.value });
                  checkDup(e.target.value);
                }}
                required
                placeholder="Nomor identitas"
              />
              <Input
                label="Nama Lengkap"
                value={form.nama_lengkap}
                onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                required
              />
              <Input
                label="No. HP"
                value={form.no_hp}
                onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                placeholder="08xxxxxxxxxx"
              />
              <Select
                label="Status"
                options={[
                  { value: "Data Awal", label: "Data Awal" },
                  { value: "Yakin Memilih", label: "Yakin Memilih" },
                ]}
                value={form.status_pemilih}
                onChange={(e) =>
                  setForm({ ...form, status_pemilih: e.target.value as StatusPemilih })
                }
              />
            </div>

            {dupWarning && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {dupWarning}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Select
                label="Kecamatan"
                options={kecamatanOptions}
                value={form.kecamatan}
                onChange={(e) =>
                  setForm({
                    ...form,
                    kecamatan: e.target.value,
                    kelurahan: "",
                    rw: "",
                    rt: "",
                    tps: "",
                  })
                }
                disabled={!isAdmin && !!profile.kecamatan}
                required
              />
              <Select
                label="Kelurahan"
                options={kelurahanOptions}
                value={form.kelurahan}
                onChange={(e) =>
                  setForm({ ...form, kelurahan: e.target.value, rw: "", rt: "", tps: "" })
                }
                disabled={!isAdmin && !!profile.kelurahan}
                required
              />
              <Select
                label="RW"
                options={rwOptions}
                value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value, rt: "", tps: "" })}
                disabled={!isAdmin && !!profile.rw}
                required
              />
              <Select
                label="RT"
                options={rtOptions}
                value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value, tps: "" })}
                disabled={!isAdmin && !!profile.rt}
                required
              />
              <Select
                label="TPS"
                options={tpsOptions}
                value={form.tps}
                onChange={(e) => {
                  setForm({ ...form, tps: e.target.value });
                  checkDup(form.nip);
                }}
                disabled={!isAdmin && !!profile.tps}
                required
              />
            </div>

            <Input
              label="Alamat (opsional)"
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              placeholder="Bisa dilengkapi nanti"
            />

            <div className="flex gap-2">
              <Button type="submit" loading={saving} disabled={!!dupWarning}>
                Simpan
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Batal
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & List */}
      <Card>
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama / NIP / No. HP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>
          <Button variant="secondary" onClick={loadList} size="sm">
            Cari
          </Button>
        </div>

        {loading ? (
          <p className="text-center text-slate-400 py-8">Memuat...</p>
        ) : list.length === 0 ? (
          <p className="text-center text-slate-400 py-8">Belum ada data calon pemilih</p>
        ) : (
          <div className="space-y-2">
            {list.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-800 truncate">{p.nama_lengkap}</p>
                  <p className="text-xs text-slate-500">
                    NIP: {p.nip}
                    {p.no_hp && ` · ${p.no_hp}`}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {[p.kelurahan, p.rw, p.rt, p.tps].join(" › ")}
                  </p>
                </div>
                <div className="shrink-0">
                  {p.status_pemilih === "Yakin Memilih" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 text-green-700 px-2.5 py-1 text-xs font-medium">
                      <CheckCircle className="h-3 w-3" />
                      Yakin
                    </span>
                  ) : (
                    <button
                      onClick={() => updateStatus(p.id, "Yakin Memilih")}
                      className="rounded-full bg-slate-100 text-slate-600 px-2.5 py-1 text-xs font-medium hover:bg-green-50 hover:text-green-700 transition-colors"
                    >
                      Data Awal →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
