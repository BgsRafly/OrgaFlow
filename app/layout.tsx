import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SfxProvider } from "./_components/sfx";
import { LiquidLens } from "./_components/liquid-lens";
import { ClickRipple } from "./_components/click-ripple";
import { RippleTransition } from "./_components/ripple-transition";
import { AuthTransition } from "./_components/auth-transition";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "OrgaFlow", template: "%s | OrgaFlow" },
  description:
    "OrgaFlow membantu organisasi mengalirkan program kerja, rapat, kepanitiaan, peminjaman, toko, dan laporannya, sekaligus membuka kepanitiaannya untuk umum.",
};

// viewport-fit=cover membuat env(safe-area-inset-*) bernilai, dipakai nav bawah dan header.
// Warna bilah status mengikuti tema yang dipilih (lihat skrip di <head> dan ThemeToggle).
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f5f7f8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="light"
      // Gulir halus hanya untuk tautan di dalam halaman; pindah halaman langsung mulai dari atas.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${jakarta.variable} ${familjen.variable} h-full antialiased`}
    >
      <head>
        {/* Terapkan tema tersimpan sebelum halaman digambar (tanpa kedip). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("orgaflow-theme");if(t)document.documentElement.setAttribute("data-theme",t);if(t==="dark"){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#0f1621")}}catch(e){}})()`,
          }}
        />
        {/* Pembuka landing: sekali per tab, diputuskan sebelum halaman digambar. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k="orgaflow-pembuka";if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem(k)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem(k,"1");document.documentElement.setAttribute("data-pembuka","")}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}
        <SfxProvider />
        <ClickRipple />
        <LiquidLens />
        <Suspense>
          <RippleTransition />
          <AuthTransition />
        </Suspense>
      </body>
    </html>
  );
}
