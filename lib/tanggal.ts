// Ubah tanggal tulisan Indonesia ("28 Des 2026", "24 Jan") jadi angka untuk diurutkan.
// Tanpa tahun dianggap tahun berjalan contoh (2026), kecuali Jan–Feb yang jatuh ke 2027.
const BULAN = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];

export function angkaTanggal(s: string): number {
  const m = s.toLowerCase().match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?(?:\s+(\d{4}))?/);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const b = BULAN.indexOf(m[2]);
  if (b < 0) return Number.MAX_SAFE_INTEGER;
  const th = m[3] ? Number(m[3]) : b < 2 ? 2027 : 2026;
  return th * 10000 + (b + 1) * 100 + Number(m[1]);
}
