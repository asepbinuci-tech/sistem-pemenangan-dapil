import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nilai);
}

export function formatAngka(nilai: number): string {
  return new Intl.NumberFormat("id-ID").format(nilai);
}

export const ROLE_LABELS: Record<string, string> = {
  admin_dapil: "Admin Dapil",
  koordinator_kecamatan: "Koordinator Kecamatan",
  koordinator_kelurahan: "Koordinator Kelurahan",
  relawan_rw: "Relawan RW",
  relawan_rt: "Relawan RT",
  relawan_tps: "Relawan TPS",
};
