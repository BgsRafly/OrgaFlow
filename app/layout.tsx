import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SfxProvider } from "./_components/sfx";
import { ClickRipple } from "./_components/click-ripple";
import { RippleTransition } from "./_components/ripple-transition";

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
    <html
      lang="id"
      data-theme="light"
      suppressHydrationWarning
      className={`${jakarta.variable} h-full antialiased`}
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
        <Suspense>
          <RippleTransition />
        </Suspense>
      </body>
    </html>
  );
}
