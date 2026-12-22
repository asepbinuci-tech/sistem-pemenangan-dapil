import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import ManajemenPenggunaClient from "@/components/forms/ManajemenPenggunaClient";
import { Profile } from "@/types";

export default async function ManajemenPenggunaPage() {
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
    .select("kecamatan, kelurahan, rw, rt, tps")
    .order("kecamatan");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <AppShell profile={profile as Profile}>
      <ManajemenPenggunaClient
        profile={profile as Profile}
        wilayahList={wilayah || []}
        initialProfiles={(profiles as Profile[]) || []}
      />
    </AppShell>
  );
}
