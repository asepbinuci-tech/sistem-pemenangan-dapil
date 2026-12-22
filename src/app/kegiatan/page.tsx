import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import KegiatanClient from "@/components/forms/KegiatanClient";
import { Profile } from "@/types";

export default async function KegiatanPage() {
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
    .select("kecamatan, kelurahan, rw, rt, tps")
    .order("kecamatan");

  return (
    <AppShell profile={profile as Profile}>
      <KegiatanClient profile={profile as Profile} wilayahList={wilayah || []} />
    </AppShell>
  );
}
