import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SfxProvider } from "./_components/sfx";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OrgaFlow — Kelola organisasi dalam satu tempat",
  description:
    "OrgaFlow membantu pengurus organisasi mengelola program kerja, LPJ bertahap, rapat dan pengingat, peminjaman, kepanitiaan, dan partisipasi anggota.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}
        <SfxProvider />
      </body>
    </html>
  );
}
