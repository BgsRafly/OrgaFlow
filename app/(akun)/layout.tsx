import { Shell } from "@/app/_app/shell";

// Satu kerangka untuk semua halaman akun. Karena berada di layout, menu dan daftar organisasi
// tetap terpasang saat berpindah halaman; yang dimuat ulang hanya isinya.
export default function AkunLayout({ children }: LayoutProps<"/">) {
  return <Shell>{children}</Shell>;
}
