import { Alur } from "./_landing/alur";
import { Fitur } from "./_landing/fitur";
import { Hero } from "./_landing/hero";
import { Muara } from "./_landing/muara";
import { Nav } from "./_landing/nav";
import { Peran } from "./_landing/peran";
import { Ringan } from "./_landing/ringan";
import { Umum } from "./_landing/umum";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Alur />
        <Fitur />
        <Ringan />
        <Umum />
        <Peran />
      </main>
      <Muara />
    </>
  );
}
