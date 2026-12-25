// Air yang dilukis di kanvas biasa: pengganti sementara selama mesin air (lib/water.ts) masih disiapkan kartu grafis.

/** Urutan dan warnanya sama dengan tiga sungai di hero. */
export const WARNA = ["#24384a", "#0c7779", "#7fd0c9"];

/** Kilau, bayangan tepi, dan jaring cahaya di atas satu aliran yang baru saja diisi. `tepi`: [x, tengah, setengah tebal]. */
function tekstur(g: CanvasRenderingContext2D, tepi: [number, number, number][], jam: number, i: number) {
  if (tepi.length < 2) return;
  g.save();
  g.clip();
  // Pita sepanjang aliran: `di` letaknya dari tengah (-1 tepi atas, 1 tepi bawah) plus geser px, `t` setengah tebalnya.
  const pita = (warna: string, di: number, geser: (x: number) => number, t: (x: number) => number) => {
    g.fillStyle = warna;
    g.beginPath();
    for (const [x, y, r] of tepi) g.lineTo(x, y + di * r + geser(x) * Math.min(1, r / 26) - t(x) * Math.min(1, r / 14));
    for (const [x, y, r] of tepi.toReversed()) g.lineTo(x, y + di * r + geser(x) * Math.min(1, r / 26) + t(x) * Math.min(1, r / 14));
    g.fill();
  };
  for (const [t, a] of [[20, 0.05], [12, 0.07], [6, 0.09]]) {
    pita(`rgb(255 255 255 / ${a})`, -1, () => 4, () => t);
    pita(`rgb(3 32 40 / ${a * 1.5})`, 1, () => 0, () => t);
  }
  pita("rgb(3 32 40 / 0.22)", -1, () => 0, () => 2);
  // Jaring cahaya halus yang hanyut di badan air.
  for (let k = 0; k < 5; k++)
    pita("rgb(255 255 255 / 0.07)", -0.55 + k * 0.28, (x) => 9 * Math.sin(x / (52 + k * 9) - jam * 1.6 + k * 2.4 + i) + 5 * Math.sin(x / 23 + jam + k), (x) => 0.9 + 0.7 * Math.sin(x / 41 + k * 1.7 - jam));
  // Kilau tajam tepat di bawah tepi atas, menebal dan menipis mengikuti arus.
  pita("rgb(255 255 255 / 0.6)", -1, () => 8, (x) => Math.max(0, 1 + 1.1 * Math.sin(x / 118 - jam * 2.1 + i * 1.9) + 0.4 * Math.sin(x / 47 - jam * 3)));
  g.restore();
}

/** Satu aliran lengkap dengan teksturnya. */
export function lukisAliran(g: CanvasRenderingContext2D, tepi: [number, number, number][], warna: string, jam: number, i: number) {
  g.fillStyle = warna;
  g.beginPath();
  for (const [x, y, r] of tepi) g.lineTo(x, y - r);
  for (const [x, y, r] of tepi.toReversed()) g.lineTo(x, y + r);
  g.fill();
  tekstur(g, tepi, jam, i);
}
