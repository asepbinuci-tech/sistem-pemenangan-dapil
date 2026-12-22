import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import DashboardClient from "@/components/dashboard/DashboardClient";
import { Profile } from "@/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.aktif) redirect("/login");

  // Ambil daftar wilayah unik untuk filter
  const { data: wilayah } = await supabase
    .from("wilayah_tps")
    .select("kecamatan, kelurahan, rw, rt, tps")
    .order("kecamatan")
    .order("kelurahan")
    .order("rw")
    .order("rt")
    .order("tps");

  return (
    <AppShell profile={profile as Profile}>
      <DashboardClient profile={profile as Profile} wilayahList={wilayah || []} />
    </AppShell>
  );
}
