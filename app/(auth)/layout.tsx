import { AuthFrame } from "@/app/_components/auth-frame";

// Satu bingkai untuk semua halaman akun. Karena layout ini tetap terpasang saat
// berpindah antara /masuk dan /daftar, panel airnya bisa dianimasikan pindah sisi.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
