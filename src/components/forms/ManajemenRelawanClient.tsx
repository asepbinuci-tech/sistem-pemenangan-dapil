"use client";

import { useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Profile, UserRole } from "@/types";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { ROLE_LABELS } from "@/lib/utils";
import { Plus, UserCog } from "lucide-react";

interface Props {
  profile: Profile;
  wilayahList: { kecamatan: string; kelurahan: string; rw: string; rt: string; tps: string }[];
  initialProfiles: Profile[];
}

const ROLES: { value: UserRole; label: string }[] = [
  { value: "admin_dapil", label: "Admin Dapil" },
  { value: "koordinator_kecamatan", label: "Koordinator Kecamatan" },
  { value: "koordinator_kelurahan", label: "Koordinator Kelurahan" },
  { value: "relawan_rw", label: "Relawan RW" },
  { value: "relawan_rt", label: "Relawan RT" },
  { value: "relawan_tps", label: "Relawan TPS" },
];

export default function ManajemenRelawanClient({ wilayahList, initialProfiles }: Props) {
  const supabase = createClient();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
    nama: "",
    role: "relawan_tps" as UserRole,
    kecamatan: "",
    kelurahan: "",
    rw: "",
    rt: "",
    tps: "",
  });

  const kecamatanOptions = useMemo(
    () =>
      Array.from(new Set(wilayahList.map((w) => w.kecamatan)))
        .sort()
        .map((v) => ({ value: v, label: v })),
    [wilayahList]
  );

  const kelurahanOptions = useMemo(() => {
    if (!form.kecamatan) return [];
    return Array.from(
      new Set(wilayahList.filter((w) => w.kecamatan === form.kecamatan).map((w) => w.kelurahan))
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, form.kecamatan]);

  const rwOptions = useMemo(() => {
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
  }, [wilayahList, form]);

  const rtOptions = useMemo(() => {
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
  }, [wilayahList, form]);

  const tpsOptions = useMemo(() => {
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
  }, [wilayahList, form]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    // Signup via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { nama: form.nama, role: form.role },
      },
    });

    if (authError) {
      setError("Gagal membuat akun: " + authError.message);
      setSaving(false);
      return;
    }

    if (authData.user) {
      // Update profile dengan wilayah
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          nama: form.nama,
          role: form.role,
          kecamatan: form.kecamatan || null,
          kelurahan: form.kelurahan || null,
          rw: form.rw || null,
          rt: form.rt || null,
          tps: form.tps || null,
          aktif: true,
        })
        .eq("id", authData.user.id);

      if (updateError) {
        setError("Akun dibuat tapi gagal set wilayah: " + updateError.message);
      } else {
        setMessage(`Akun ${form.nama} berhasil dibuat!`);
        setShowForm(false);
        // Refresh list
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });
        if (data) setProfiles(data as Profile[]);
      }
    }

    setSaving(false);
  };

  const toggleAktif = async (id: string, aktif: boolean) => {
    await supabase.from("profiles").update({ aktif: !aktif }).eq("id", id);
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, aktif: !aktif } : p))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Manajemen Relawan</h1>
          <p className="text-sm text-slate-500">Tambah akun & atur wilayah kerja</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="h-4 w-4" />
          Tambah Relawan
        </Button>
      </div>

      {message && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <Card title="Buat Akun Relawan Baru">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Nama Lengkap" value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })} required />
              <Input label="Email" type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <Input label="Password" type="password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required minLength={6} placeholder="Min. 6 karakter" />
              <Select label="Role" options={ROLES} value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })} />
            </div>

            <p className="text-xs text-slate-500 font-medium">Wilayah Kerja (sesuaikan dengan role)</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Select label="Kecamatan" options={kecamatanOptions} value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value, kelurahan: "", rw: "", rt: "", tps: "" })}
                placeholder="—" />
              <Select label="Kelurahan" options={kelurahanOptions} value={form.kelurahan}
                onChange={(e) => setForm({ ...form, kelurahan: e.target.value, rw: "", rt: "", tps: "" })}
                placeholder="—" />
              <Select label="RW" options={rwOptions} value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value, rt: "", tps: "" })}
                placeholder="—" />
              <Select label="RT" options={rtOptions} value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value, tps: "" })}
                placeholder="—" />
              <Select label="TPS" options={tpsOptions} value={form.tps}
                onChange={(e) => setForm({ ...form, tps: e.target.value })}
                placeholder="—" />
            </div>

            <div className="flex gap-2">
              <Button type="submit" loading={saving}>Buat Akun</Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Daftar Relawan" subtitle={`${profiles.length} akun`}>
        <div className="space-y-2">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <UserCog className="h-4 w-4 text-slate-400 shrink-0" />
                  <p className="font-medium text-slate-800 truncate">{p.nama}</p>
                  {!p.aktif && (
                    <span className="text-xs bg-red-50 text-red-600 px-1.5 py-0.5 rounded">Nonaktif</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ROLE_LABELS[p.role] || p.role}
                </p>
                {(p.kecamatan || p.kelurahan) && (
                  <p className="text-xs text-slate-400 truncate">
                    {[p.kecamatan, p.kelurahan, p.rw, p.rt, p.tps].filter(Boolean).join(" › ")}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant={p.aktif ? "outline" : "primary"}
                onClick={() => toggleAktif(p.id, p.aktif)}
              >
                {p.aktif ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
