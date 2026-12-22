"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from "lucide-react";
import * as XLSX from "xlsx";

export default function ImportClient() {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, tahun: 2019 | 2024) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setResult(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      let success = 0;
      const errors: string[] = [];

      for (const row of rows) {
        try {
          const kecamatan = String(row.kecamatan || row.Kecamatan || "").trim();
          const kelurahan = String(row.kelurahan || row.Kelurahan || "").trim();
          const rw = String(row.rw || row.RW || "").trim();
          const rt = String(row.rt || row.RT || "").trim();
          const tps = String(row.tps || row.TPS || "").trim();
          const suaraPartai = Number(row.suara_partai || row.suara_partai_pks || row["Suara Partai"] || 0);
          const suaraCaleg = Number(row.suara_caleg || row.suara_caleg_pks || row["Suara Caleg"] || 0);
          const totalSah = Number(row.total_suara_sah || row["Total Suara Sah"] || 0);

          if (!kecamatan || !kelurahan || !rw || !rt || !tps) {
            errors.push(`Baris dilewati: wilayah tidak lengkap`);
            continue;
          }

          // Cari atau buat wilayah_tps
          let { data: wilayah } = await supabase
            .from("wilayah_tps")
            .select("id")
            .eq("kecamatan", kecamatan)
            .eq("kelurahan", kelurahan)
            .eq("rw", rw)
            .eq("rt", rt)
            .eq("tps", tps)
            .maybeSingle();

          if (!wilayah) {
            const { data: newWilayah, error: insertErr } = await supabase
              .from("wilayah_tps")
              .insert({ kecamatan, kelurahan, rw, rt, tps })
              .select("id")
              .single();
            if (insertErr) {
              errors.push(`Gagal buat wilayah ${tps}: ${insertErr.message}`);
              continue;
            }
            wilayah = newWilayah;
          }

          // Upsert suara_historis
          const { error: suaraErr } = await supabase.from("suara_historis").upsert(
            {
              tahun,
              wilayah_tps_id: wilayah!.id,
              suara_partai: { PKS: suaraPartai },
              suara_caleg: { caleg_pks: suaraCaleg },
              total_suara_sah: totalSah,
              status_menang: suaraCaleg > 100,
            },
            { onConflict: "tahun,wilayah_tps_id" }
          );

          if (suaraErr) {
            errors.push(`Gagal simpan suara ${tps}: ${suaraErr.message}`);
          } else {
            success++;
          }
        } catch (err: any) {
          errors.push(err.message || "Error tidak diketahui");
        }
      }

      setResult({ success, errors: errors.slice(0, 10) });
    } catch (err: any) {
      setResult({ success: 0, errors: [err.message] });
    }

    setLoading(false);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Import Data Suara</h1>
        <p className="text-sm text-slate-500">Import Excel/CSV data suara 2019 & 2024</p>
      </div>

      <Card title="Format File">
        <p className="text-sm text-slate-600 mb-3">
          File Excel/CSV harus memiliki kolom berikut (header di baris pertama):
        </p>
        <div className="rounded-lg bg-slate-50 p-3 text-xs font-mono text-slate-700 overflow-x-auto">
          kecamatan | kelurahan | rw | rt | tps | suara_partai | suara_caleg | total_suara_sah
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Contoh: Kecamatan Sukamaju | Kelurahan Mekarjaya | RW 01 | RT 01 | TPS 001 | 150 | 90 | 500
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card title="Import Data 2019">
          <label className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 p-8 cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-colors">
            <FileSpreadsheet className="h-10 w-10 text-slate-400" />
            <span className="text-sm font-medium text-slate-600">
              {loading ? "Memproses..." : "Pilih file Excel/CSV"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFile(e, 2019)}
              disabled={loading}
            />
          </label>
        </Card>

        <Card title="Import Data 2024">
          <label className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 p-8 cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-colors">
            <Upload className="h-10 w-10 text-slate-400" />
            <span className="text-sm font-medium text-slate-600">
              {loading ? "Memproses..." : "Pilih file Excel/CSV"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFile(e, 2024)}
              disabled={loading}
            />
          </label>
        </Card>
      </div>

      {result && (
        <Card title="Hasil Import">
          <div className="flex items-center gap-2 mb-3">
            {result.success > 0 ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600" />
            )}
            <span className="font-medium">
              {result.success} baris berhasil diimpor
            </span>
          </div>
          {result.errors.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm text-red-600 font-medium">Error:</p>
              {result.errors.map((err, i) => (
                <p key={i} className="text-xs text-red-500">{err}</p>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
