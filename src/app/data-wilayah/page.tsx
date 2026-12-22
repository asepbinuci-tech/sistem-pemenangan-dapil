import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import DataWilayahClient from "@/components/forms/DataWilayahClient";
import { Profile, WilayahTPS } from "@/types";

const PAGE_SIZE = 50;

export default async function DataWilayahPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.aktif) redirect("/login");
  if (profile.role !== "admin_dapil") redirect("/dashboard");

  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("wilayah_tps")
    .select("*", { count: "exact" })
    .order("kecamatan")
    .order("kelurahan")
    .order("rw")
    .order("rt")
    .order("tps");

  if (q) {
    // Bersihkan karakter yang punya makna khusus di filter ilike Supabase
    const safe = q.replace(/[\\%_,()"']/g, " ").replace(/\s+/g, " ").trim();
    if (safe) {
      const like = `%${safe}%`;
      query = query.or(
        [
          `kecamatan.ilike.${like}`,
          `kelurahan.ilike.${like}`,
          `rw.ilike.${like}`,
          `rt.ilike.${like}`,
          `tps.ilike.${like}`,
          `nama_tps.ilike.${like}`,
          `alamat.ilike.${like}`,
        ].join(",")
      );
    }
  }

  const { data: wilayah, count } = await query.range(from, to);

  return (
    <AppShell profile={profile as Profile}>
      <DataWilayahClient
        initialRows={(wilayah || []) as WilayahTPS[]}
        total={count ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        initialQuery={q}
      />
    </AppShell>
  );
}
