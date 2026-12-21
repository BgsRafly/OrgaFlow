import type { Metadata } from "next";
import { Familjen_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SfxProvider } from "./_components/sfx";
import { LiquidLens } from "./_components/liquid-lens";
import { ClickRipple } from "./_components/click-ripple";
import { RippleTransition } from "./_components/ripple-transition";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OrgaFlow — Semua urusan, satu arus",
  description:
    "OrgaFlow membantu organisasi mengalirkan program kerja, rapat, kepanitiaan, peminjaman, toko, dan laporannya, sekaligus membuka kepanitiaannya untuk umum.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="light"
      suppressHydrationWarning
      className={`${jakarta.variable} ${familjen.variable} h-full antialiased`}
    >
      <head>
        {/* Terapkan tema tersimpan sebelum halaman digambar (tanpa kedip). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("orgaflow-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}
        <SfxProvider />
        <ClickRipple />
        <LiquidLens />
        <Suspense>
          <RippleTransition />
        </Suspense>
      </body>
    </html>
  );
}
