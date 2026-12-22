import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import DataWilayahClient from "@/components/forms/DataWilayahClient";
import { Profile, WilayahTPS } from "@/types";

export default async function DataWilayahPage() {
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

  const { data: wilayah } = await supabase
    .from("wilayah_tps")
    .select("*")
    .order("kecamatan")
    .order("kelurahan")
    .order("rw")
    .order("rt")
    .order("tps");

  return (
    <AppShell profile={profile as Profile}>
      <DataWilayahClient initialRows={(wilayah || []) as WilayahTPS[]} />
    </AppShell>
  );
}
