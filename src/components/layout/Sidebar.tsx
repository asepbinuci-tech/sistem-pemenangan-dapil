"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  MapPin,
  ClipboardList,
  Vote,
  UserCog,
  Upload,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Profile } from "@/types";
import { ROLE_LABELS } from "@/lib/utils";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calon-pemilih", label: "Calon Pemilih", icon: Users },
  { href: "/kegiatan", label: "Kegiatan Lapangan", icon: ClipboardList },
  { href: "/suara-2029", label: "Entri Suara 2029", icon: Vote },
  { href: "/import", label: "Import Data", icon: Upload, adminOnly: true },
  { href: "/manajemen-relawan", label: "Manajemen Relawan", icon: UserCog, adminOnly: true },
  { href: "/manajemen-pengguna", label: "Manajemen Pengguna", icon: ShieldCheck, adminOnly: true },
  { href: "/data-wilayah", label: "Data Wilayah", icon: MapPin, adminOnly: true },
];

export default function Sidebar({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const filteredNav = navItems.filter(
    (item) => !item.adminOnly || profile.role === "admin_dapil"
  );

  const NavContent = () => (
    <>
      <div className="px-4 py-5 border-b border-slate-200">
        <h1 className="text-lg font-bold text-primary-700 leading-tight">
          Sistem Pemenangan
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Dapil Kota · MVP</p>
      </div>

      <div className="px-3 py-3 border-b border-slate-100">
        <p className="text-sm font-medium text-slate-800 truncate">{profile.nama}</p>
        <p className="text-xs text-slate-500">{ROLE_LABELS[profile.role] || profile.role}</p>
        {profile.kecamatan && (
          <p className="text-xs text-slate-400 mt-0.5 truncate">
            {[profile.kecamatan, profile.kelurahan, profile.rw, profile.rt, profile.tps]
              .filter(Boolean)
              .join(" › ")}
          </p>
        )}
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary-50 text-primary-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-2 py-3 border-t border-slate-200">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-5 w-5" />
          Keluar
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between bg-white border-b border-slate-200 px-4 h-14">
        <h1 className="font-bold text-primary-700 text-sm">Sistem Pemenangan</h1>
        <button onClick={() => setOpen(!open)} className="p-2 -mr-2">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          "lg:hidden fixed top-0 left-0 z-50 h-full w-72 bg-white shadow-xl flex flex-col transition-transform duration-300",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <NavContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <NavContent />
      </aside>
    </>
  );
}
