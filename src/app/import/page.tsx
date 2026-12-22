import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import ImportClient from "@/components/forms/ImportClient";
import { Profile } from "@/types";

export default async function ImportPage() {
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

  return (
    <AppShell profile={profile as Profile}>
      <ImportClient />
    </AppShell>
  );
}
