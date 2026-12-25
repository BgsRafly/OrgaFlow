import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";

/** Alamat situs dari header request (dipakai untuk isi QR). */
export async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** QR sebagai SVG. Warna gelap mengikuti teal tua agar tetap mudah dipindai. */
export function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0b3d45", light: "#ffffff" } });
}

/** Tautan absen: membuka undangan dengan kode sudah terisi. Anggota diteruskan ke halaman rapatnya. */
export async function checkinLink(agenda: string, code: string) {
  return `${await siteOrigin()}/undangan/${agenda}?kode=${code}`;
}
