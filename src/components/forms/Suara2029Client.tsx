"use client";

import { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Profile, WilayahTPS, Suara2029 } from "@/types";
import { Card } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { formatAngka } from "@/lib/utils";
import { Save } from "lucide-react";

interface Props {
  profile: Profile;
  wilayahList: (WilayahTPS & { id: string })[];
}

export default function Suara2029Client({ profile, wilayahList }: Props) {
  const supabase = createClient();
  const [filterKec, setFilterKec] = useState(profile.kecamatan || "");
  const [filterKel, setFilterKel] = useState(profile.kelurahan || "");
  const [entries, setEntries] = useState<Record<string, { caleg: string; partai: string; total: string }>>({});
  const [existing, setExisting] = useState<Record<string, Suara2029>>({});
  const [proyeksiMap, setProyeksiMap] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const isAdmin = profile.role === "admin_dapil";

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
    if (!filterKec) return [];
    return Array.from(
      new Set(wilayahList.filter((w) => w.kecamatan === filterKec).map((w) => w.kelurahan))
    )
      .sort()
      .map((v) => ({ value: v, label: v }));
  }, [wilayahList, filterKec, profile, isAdmin]);

  const filteredTPS = useMemo(() => {
    return wilayahList.filter((w) => {
      if (filterKec && w.kecamatan !== filterKec) return false;
      if (filterKel && w.kelurahan !== filterKel) return false;
      if (!isAdmin) {
        if (profile.rw && w.rw !== profile.rw) return false;
        if (profile.rt && w.rt !== profile.rt) return false;
        if (profile.tps && w.tps !== profile.tps) return false;
      }
      return true;
    });
  }, [wilayahList, filterKec, filterKel, profile, isAdmin]);

  useEffect(() => {
    async function load() {
      if (filteredTPS.length === 0) return;
      const ids = filteredTPS.map((w) => w.id);

      const { data } = await supabase
        .from("suara_2029")
        .select("*")
        .in("wilayah_tps_id", ids);

      const map: Record<string, Suara2029> = {};
      const entryMap: Record<string, { caleg: string; partai: string; total: string }> = {};

      (data || []).forEach((s) => {
        map[s.wilayah_tps_id] = s as Suara2029;
        entryMap[s.wilayah_tps_id] = {
          caleg: String(s.suara_caleg_pks),
          partai: String(s.suara_partai_pks),
          total: String(s.total_suara_sah),
        };
      });

      // Init empty for TPS without data
      filteredTPS.forEach((w) => {
        if (!entryMap[w.id]) {
          entryMap[w.id] = { caleg: "", partai: "", total: "" };
        }
      });

      setExisting(map);
      setEntries(entryMap);

      // Load proyeksi per TPS
      const proyMap: Record<string, number> = {};
      for (const w of filteredTPS.slice(0, 30)) {
        // Limit RPC calls
        const { data: proy } = await supabase.rpc("hitung_proyeksi", {
          p_kecamatan: w.kecamatan,
          p_kelurahan: w.kelurahan,
          p_rw: w.rw,
          p_rt: w.rt,
          p_tps: w.tps,
        });
        if (proy && proy[0]) {
          proyMap[w.id] = Math.round(proy[0].proyeksi_suara);
        }
      }
      setProyeksiMap(proyMap);
    }
    load();
  }, [filterKec, filterKel]);

  const handleSave = async (wilayahId: string) => {
    setSaving(wilayahId);
    setMessage("");
    const e = entries[wilayahId];
    if (!e) return;

    const payload = {
      wilayah_tps_id: wilayahId,
      suara_caleg_pks: parseInt(e.caleg) || 0,
      suara_partai_pks: parseInt(e.partai) || 0,
      total_suara_sah: parseInt(e.total) || 0,
      updated_by: profile.id,
    };

    const existingRow = existing[wilayahId];
    let error;

    if (existingRow) {
      ({ error } = await supabase
        .from("suara_2029")
        .update(payload)
        .eq("id", existingRow.id));
    } else {
      ({ error } = await supabase.from("suara_2029").insert(payload));
    }

    if (error) {
      setMessage("Gagal: " + error.message);
    } else {
      setMessage("Tersimpan!");
      // Refresh existing
      const { data } = await supabase
        .from("suara_2029")
        .select("*")
        .eq("wilayah_tps_id", wilayahId)
        .single();
      if (data) {
        setExisting((prev) => ({ ...prev, [wilayahId]: data as Suara2029 }));
      }
    }
    setSaving(null);
  };

  const updateEntry = (id: string, field: string, value: string) => {
    setEntries((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Entri Suara 2029</h1>
        <p className="text-sm text-slate-500">Input angka cepat per TPS · Bandingkan dengan proyeksi</p>
      </div>

      <Card title="Filter">
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Kecamatan"
            options={kecamatanOptions}
            value={filterKec}
            onChange={(e) => {
              setFilterKec(e.target.value);
              setFilterKel("");
            }}
            disabled={!isAdmin && !!profile.kecamatan}
            placeholder="Pilih kecamatan"
          />
          <Select
            label="Kelurahan"
            options={kelurahanOptions}
            value={filterKel}
            onChange={(e) => setFilterKel(e.target.value)}
            disabled={!isAdmin && !!profile.kelurahan}
            placeholder="Semua kelurahan"
          />
        </div>
      </Card>

      {message && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}

      {filteredTPS.length === 0 ? (
        <p className="text-center text-slate-400 py-8">Pilih wilayah terlebih dahulu</p>
      ) : (
        <div className="space-y-3">
          {filteredTPS.map((w) => {
            const e = entries[w.id] || { caleg: "", partai: "", total: "" };
            const proy = proyeksiMap[w.id];
            const calegNum = parseInt(e.caleg) || 0;
            const selisih = proy !== undefined ? calegNum - proy : null;

            return (
              <Card key={w.id}>
                <div className="mb-3">
                  <p className="font-medium text-slate-800">
                    {w.tps} · {w.rw}/{w.rt}
                  </p>
                  <p className="text-xs text-slate-500">
                    {w.kelurahan}, {w.kecamatan}
                  </p>
                  {proy !== undefined && (
                    <p className="text-xs text-primary-600 mt-1">
                      Proyeksi: {formatAngka(proy)}
                      {selisih !== null && (
                        <span className={selisih >= 0 ? " text-green-600" : " text-red-600"}>
                          {" "}· Selisih: {selisih >= 0 ? "+" : ""}{formatAngka(selisih)}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <Input
                    label="Suara Caleg"
                    type="number"
                    min="0"
                    value={e.caleg}
                    onChange={(ev) => updateEntry(w.id, "caleg", ev.target.value)}
                    placeholder="0"
                  />
                  <Input
                    label="Suara Partai"
                    type="number"
                    min="0"
                    value={e.partai}
                    onChange={(ev) => updateEntry(w.id, "partai", ev.target.value)}
                    placeholder="0"
                  />
                  <Input
                    label="Total Sah"
                    type="number"
                    min="0"
                    value={e.total}
                    onChange={(ev) => updateEntry(w.id, "total", ev.target.value)}
                    placeholder="0"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => handleSave(w.id)}
                  loading={saving === w.id}
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
