import type { Menu, MenuItem } from "@/app/_app/menu";
import type { OrgCtx } from "@/lib/org";

/** Semua modul yang bisa dibuka peran ini. Dipakai juga halaman "Menu lainnya". */
export function orgModules(c: OrgCtx) {
  const base = `/org/${c.org.slug}`;
  const all: (MenuItem & { show: boolean; desc: string })[] = [
    {
      href: `${base}/proker`,
      label: "Proker",
      icon: "flag",
      show: c.on("proker"),
      desc: "Program kerja, progres, dan tugas.",
    },
    {
      href: `${base}/rapat`,
      label: "Rapat dan acara",
      short: "Rapat",
      icon: "calendar",
      show: c.on("rapat"),
      desc: "Undangan, kehadiran, dan notulen.",
    },
    {
      href: `${base}/lpj`,
      label: "LPJ",
      icon: "lpj",
      show: c.on("lpj") && c.canManageSome,
      desc: "Pengajuan dan pemeriksaan bertahap.",
    },
    {
      href: `${base}/peminjaman`,
      label: "Peminjaman",
      short: "Pinjam",
      icon: "package",
      show: c.on("peminjaman"),
      desc: "Barang dan ruangan organisasi.",
    },
    {
      href: `${base}/kepanitiaan`,
      label: "Kepanitiaan",
      short: "Panitia",
      icon: "users",
      show: c.on("kepanitiaan"),
      desc: "Pendaftaran dan seleksi panitia.",
    },
    {
      href: `${base}/partisipasi`,
      label: "Partisipasi",
      icon: "fileCheck",
      show: c.on("partisipasi"),
      desc: "Isi dan rekap kehadiran anggota.",
    },
    {
      href: `${base}/template`,
      label: "Template",
      icon: "file",
      show: c.on("template"),
      desc: "Format dokumen resmi.",
    },
    {
      href: `${base}/anggota`,
      label: "Anggota",
      icon: "user",
      show: true,
      desc: "Daftar anggota dan peran.",
    },
    {
      href: `${base}/unit`,
      label: "Bidang",
      icon: "layers",
      show: c.isCore,
      desc: "Bidang organisasi, ketua, dan wakilnya.",
    },
    {
      href: `${base}/audit`,
      label: "Audit",
      icon: "history",
      show: c.isCore,
      desc: "Catatan tindakan penting.",
    },
    {
      href: `${base}/pengaturan`,
      label: "Pengaturan",
      icon: "settings",
      show: c.isCore,
      desc: "Profil, modul, dan alur LPJ.",
    },
  ];
  return all.filter((i) => i.show);
}

const MAIN_KEYS = ["proker", "rapat", "lpj", "peminjaman", "kepanitiaan"];

export function orgMenu(c: OrgCtx): Menu {
  const base = `/org/${c.org.slug}`;
  const mods = orgModules(c);
  const main: MenuItem[] = [
    {
      href: base,
      label: "Beranda",
      icon: "home",
      exact: true,
    },
    { href: "/tugas", label: "Tugasku", short: "Tugas", icon: "check" },
    ...mods.filter((m) => MAIN_KEYS.some((k) => m.href === `${base}/${k}`)),
    { href: "/toko", label: "Toko", icon: "bag" },
  ];
  const more: MenuItem = {
    href: `${base}/lainnya`,
    label: "Menu lainnya",
    icon: "grid",
  };
  const active = c.org.status === "active";
  const create: MenuItem[] = [];
  if (active) {
    if (c.isCore && c.on("proker"))
      create.push({
        href: `${base}/proker?buat=1`,
        label: "Proker",
        icon: "flag",
      });
    if (c.canManageSome && c.on("rapat"))
      create.push({
        href: `${base}/rapat?buat=1`,
        label: "Rapat",
        icon: "calendar",
      });
    if (c.canManageSome && c.on("lpj"))
      create.push({ href: `${base}/lpj`, label: "LPJ", icon: "lpj" });
    if (c.on("peminjaman"))
      create.push({
        href: `${base}/peminjaman?buat=1`,
        label: "Peminjaman",
        icon: "package",
      });
  }
  // Dok ponsel: empat tempat. Sisanya lewat tombol menu di kepala halaman,
  // atau "Lainnya" bila modul yang aktif kurang dari empat.
  const dock = [
    main[0],
    main[1],
    ...main
      .slice(2, -1)
      .filter((m) => !m.href.endsWith("/peminjaman"))
      .slice(0, 2),
  ];
  if (dock.length < 4) dock.push(more);
  return { main, more, create, dock, proker: c.on("proker") ? { base: `${base}/proker`, list: c.proker, buka: c.prokerBuka, urus: c.isCore ? c.prokerBuka.map((p) => p.id) : [...c.leadIds], modul: c.org.modules } : undefined };
}
