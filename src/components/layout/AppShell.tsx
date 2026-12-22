import { Profile } from "@/types";
import Sidebar from "./Sidebar";

export default function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar profile={profile} />
      <main className="lg:pl-64 pt-14 lg:pt-0">
        <div className="px-4 py-6 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
