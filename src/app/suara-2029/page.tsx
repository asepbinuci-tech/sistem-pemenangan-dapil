import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import Suara2029Client from "@/components/forms/Suara2029Client";
import { Profile } from "@/types";

export default async function Suara2029Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.aktif) redirect("/login");

  const { data: wilayah } = await supabase
    .from("wilayah_tps")
    .select("id, kecamatan, kelurahan, rw, rt, tps, nama_tps, alamat")
    .order("kecamatan")
    .order("kelurahan")
    .order("rw")
    .order("rt")
    .order("tps");

  return (
    <AppShell profile={profile as Profile}>
      <Suara2029Client profile={profile as Profile} wilayahList={wilayah || []} />
    </AppShell>
  );
}
