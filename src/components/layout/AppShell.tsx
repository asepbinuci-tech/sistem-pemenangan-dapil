import { ReactNode } from "react";
import Sidebar from "./Sidebar";
import { Profile } from "@/types";

interface AppShellProps {
  children: ReactNode;
  profile?: Profile | null;
}

export default function AppShell({ children, profile }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      {profile && <Sidebar profile={profile} />}
      <main className={profile ? "lg:pl-64" : ""}>
        <div className="px-4 py-8 max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
