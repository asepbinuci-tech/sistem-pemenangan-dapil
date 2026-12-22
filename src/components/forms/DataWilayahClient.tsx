"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { WilayahTPS } from "@/types";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import {
  Upload,
  Plus,
  Trash2,
  Search,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import * as XLSX from "xlsx";

interface Props {
  initialRows: WilayahTPS[];
  total: number;
  page: number;
  pageSize: number;
  initialQuery: string;
}

const EMPTY_FORM = {
  kecamatan: "",
  kelurahan: "",
  rw: "",
  rt: "",
  tps: "",
  nama_tps: "",
  alamat: "",
};

export default function DataWilayahClient({
  initialRows,
  total,
  page,
  pageSize,
  initialQuery,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [rows, setRows] = useState<WilayahTPS[]>(initialRows);
  const [totalCount, setTotalCount] = useState(total);
  const [draft, setDraft] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [loadingImport, setLoadingImport] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Sinkronkan hasil dari server (setelah refresh / pencarian / pindah halaman)
  useEffect(() => {
    setRows(initialRows);
    setTotalCount(total);
  }, [initialRows, total]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const buildHref = useCallback(
    (pageNum: number, qVal: string) => {
      const params = new URLSearchParams();
      if (qVal.trim()) params.set("q", qVal.trim());
      params.set("page", String(pageNum));
      return `/data-wilayah?${params.toString()}`;
    },
    []
  );

  // Pencarian: kirim ke server setelah berhenti mengetik (debounce 350ms)
  useEffect(() => {
    if (draft === query) return;
    const t = setTimeout(() => {
      setQuery(draft);
      router.push(buildHref(1, draft));
    }, 350);
    return () => clearTimeout(t);
  }, [draft, query, router, buildHref]);

  const goToPage = (pageNum: number) => {
    if (pageNum < 1 || pageNum > totalPages) return;
    router.push(buildHref(pageNum, query));
  };

  const reload = () => router.refresh();

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingImport(true);
    setResult(null);
    setError("");

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      const payloads: Array<Record<string, unknown>> = [];
      const errors: string[] = [];

      for (const row of records) {
        try {
          const kecamatan = String(row.kecamatan || row.Kecamatan || "").trim();
          const kelurahan = String(row.kelurahan || row.Kelurahan || "").trim();
          const rw = String(row.rw || row.RW || "").trim();
          const rt = String(row.rt || row.RT || "").trim();
          const tps = String(row.tps || row.TPS || "").trim();
          const nama_tps =
            String(row.nama_tps || row["Nama TPS"] || "").trim() || null;
          const alamat = String(row.alamat || row.Alamat || "").trim() || null;

          if (!kecamatan || !kelurahan || !rw || !rt || !tps) {
            errors.push("Baris dilewati: kecamatan, kelurahan, RW, RT, dan TPS wajib diisi");
            continue;
          }
          payloads.push({ kecamatan, kelurahan, rw, rt, tps, nama_tps, alamat });
        } catch {
          errors.push("Sebuah baris tidak terbaca dan dilewati");
        }
      }

      let success = 0;
      // Kirim dalam batch 100 baris supaya tidak lama menggantung / timeout
      for (let i = 0; i < payloads.length; i += 100) {
        const chunk = payloads.slice(i, i + 100);
        const { error: upsertErr } = await supabase
          .from("wilayah_tps")
          .upsert(chunk, { onConflict: "kecamatan,kelurahan,rw,rt,tps" });
        if (upsertErr) {
          errors.push(`Gagal batch ke-${Math.floor(i / 100) + 1}: ${upsertErr.message}`);
        } else {
          success += chunk.length;
        }
      }

      setResult({ success, errors: errors.slice(0, 10) });
      reload();
    } catch (err: any) {
      setError("Gagal membaca file: " + (err.message || "Error tidak diketahui"));
    }

    setLoadingImport(false);
    e.target.value = "";
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    const { error: insertErr } = await supabase.from("wilayah_tps").insert({
      kecamatan: form.kecamatan,
      kelurahan: form.kelurahan,
      rw: form.rw,
      rt: form.rt,
      tps: form.tps,
      nama_tps: form.nama_tps || null,
      alamat: form.alamat || null,
    });

    if (insertErr) {
      setError("Gagal menyimpan: " + insertErr.message);
    } else {
      setMessage("TPS berhasil ditambahkan!");
      setForm(EMPTY_FORM);
      setShowForm(false);
      reload();
    }
    setSaving(false);
  };

  const handleDelete = async (row: WilayahTPS) => {
    if (!confirm(`Hapus TPS ${row.tps} (${row.kelurahan}, ${row.kecamatan})?`)) return;
    const previous = rows;
    setRows(rows.filter((r) => r.id !== row.id));
    setTotalCount((n) => Math.max(0, n - 1));
    const { error: deleteErr } = await supabase
      .from("wilayah_tps")
      .delete()
      .eq("id", row.id);
    if (deleteErr) {
      setRows(previous);
      setTotalCount((n) => n + 1);
      setError("Gagal menghapus: " + deleteErr.message);
    } else {
      reload();
    }
  };

  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, totalCount);
  const subtitle = query
    ? `${totalCount} hasil untuk "${query}"`
    : `Halaman ${page} dari ${totalPages} • ${totalCount} wilayah total`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Data Wilayah (TPS)</h1>
          <p className="text-sm text-slate-500">
            Daftar kecamatan, kelurahan, RW, RT, dan TPS — dipakai di seluruh menu aplikasi
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="h-4 w-4" />
          Tambah Manual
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

      {/* Upload Excel */}
      <Card title="Import Excel Wilayah">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 p-8 cursor-pointer hover:border-green-400 hover:bg-green-50/50 transition-colors">
            <Upload className="h-10 w-10 text-slate-400" />
            <span className="text-sm font-medium text-slate-600">
              {loadingImport ? "Memproses... jangan tutup tab ini" : "Pilih file Excel/CSV wilayah"}
            </span>
            <span className="text-xs text-slate-400">
              Kolom: kecamatan, kelurahan, rw, rt, tps, nama_tps (opsional), alamat (opsional)
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImport}
              disabled={loadingImport}
            />
          </label>
          <div className="text-xs text-slate-500 space-y-2">
            <p className="font-medium text-slate-700">Ketentuan import:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Satu baris = satu TPS (kecamatan, kelurahan, RW, RT, TPS wajib).</li>
              <li>Wilayah yang sama akan diperbarui (tidak menggandakan).</li>
              <li>Nama wilayah harus konsisten dengan data yang sudah dipakai relawan.</li>
              <li>Pastikan baris judul (header) sesuai nama kolom di samping.</li>
            </ul>
          </div>
        </div>

        {result && (
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-green-600" />
              <span className="font-medium">{result.success} TPS berhasil diproses</span>
            </div>
            {result.errors.length > 0 && (
              <div className="mt-2 space-y-1">
                <p className="text-sm text-red-600 font-medium">Catatan:</p>
                {result.errors.map((err, i) => (
                  <p key={i} className="text-xs text-red-500">
                    {err}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Form tambah manual */}
      {showForm && (
        <Card title="Tambah TPS Manual">
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Input label="Kecamatan" value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value })} required />
              <Input label="Kelurahan" value={form.kelurahan}
                onChange={(e) => setForm({ ...form, kelurahan: e.target.value })} required />
              <Input label="RW" value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value })} required placeholder="RW 01" />
              <Input label="RT" value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value })} required placeholder="RT 01" />
              <Input label="TPS" value={form.tps}
                onChange={(e) => setForm({ ...form, tps: e.target.value })} required placeholder="TPS 001" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Nama TPS (opsional)" value={form.nama_tps}
                onChange={(e) => setForm({ ...form, nama_tps: e.target.value })}
                placeholder="mis. Balai RT 01" />
              <Input label="Alamat (opsional)" value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" loading={saving}>Simpan</Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Batal</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Daftar wilayah */}
      <Card title="Daftar TPS" subtitle={subtitle}>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kecamatan / kelurahan / RT / RW / nomor TPS..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
          />
        </div>

        {rows.length === 0 ? (
          <p className="text-center text-slate-400 py-8">
            {query
              ? `Tidak ada TPS yang cocok dengan "${query}". Periksa penulisan di Data Wilayah.`
              : "Belum ada data wilayah"}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-slate-500">
                    <th className="pb-2 pr-3 font-medium">Kecamatan</th>
                    <th className="pb-2 pr-3 font-medium">Kelurahan</th>
                    <th className="pb-2 pr-3 font-medium">RW</th>
                    <th className="pb-2 pr-3 font-medium">RT</th>
                    <th className="pb-2 pr-3 font-medium">TPS</th>
                    <th className="pb-2 pr-3 font-medium">Nama TPS</th>
                    <th className="pb-2 pr-3 font-medium">Alamat</th>
                    <th className="pb-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50">
                      <td className="py-2 pr-3 whitespace-nowrap">{r.kecamatan}</td>
                      <td className="py-2 pr-3">{r.kelurahan}</td>
                      <td className="py-2 pr-3">{r.rw}</td>
                      <td className="py-2 pr-3">{r.rt}</td>
                      <td className="py-2 pr-3 font-medium">{r.tps}</td>
                      <td className="py-2 pr-3 text-xs text-slate-500">{r.nama_tps || "—"}</td>
                      <td className="py-2 pr-3 text-xs text-slate-500 max-w-56 truncate">
                        {r.alamat || "—"}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => handleDelete(r)}
                          className="inline-flex items-center gap-1 text-red-500 hover:text-red-700 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Navigasi halaman */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Menampilkan {startRow}–{endRow} dari {totalCount} TPS
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </Button>
                <span className="text-xs text-slate-500">
                  {page} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
