import { Footer } from "@/components/Footer";
import { Alur } from "./_landing/alur";
import { Fitur } from "./_landing/fitur";
import { Hero } from "./_landing/hero";
import { Muara } from "./_landing/muara";
import { Nav } from "./_landing/nav";
import { Pembuka } from "./_landing/pembuka";
import { Peran } from "./_landing/peran";
import { Ringan } from "./_landing/ringan";
import { Toko } from "./_landing/toko";
import { Umum } from "./_landing/umum";

export default function Home() {
  return (
    <>
      <Pembuka />
      <Nav />
      <main>
        <Hero />
        <Alur />
        <Fitur />
        <Ringan />
        <Toko />
        <Umum />
        <Peran />
        <Muara />
      </main>
      <Footer />
    </>
  );
}
