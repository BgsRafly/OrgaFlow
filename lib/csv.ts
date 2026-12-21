import "server-only";

type Cell = string | number | boolean | null | undefined;

// Pemisah titik koma: Excel berbahasa Indonesia memakai koma sebagai tanda desimal,
// jadi titik koma membuat kolom langsung terpisah saat file dibuka.
const SEP = ";";

const cell = (v: Cell) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Berkas CSV siap unduh, dengan BOM agar huruf non-ASCII terbaca benar di Excel. */
export function csvResponse(name: string, header: string[], rows: Cell[][]) {
  const body = [header, ...rows].map((r) => r.map(cell).join(SEP)).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
