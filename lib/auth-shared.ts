// Tipe dan konstanta yang dipakai server action dan komponen form.
// (Berkas "use server" hanya boleh mengekspor fungsi async, jadi ini dipisah.)

export type FormState = {
  error?: string;
  success?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const ORG_TYPES = [
  { value: "hima", label: "Himpunan mahasiswa (HIMA)" },
  { value: "bem", label: "BEM / dewan mahasiswa" },
  { value: "ukm", label: "UKM / klub" },
  { value: "osis", label: "OSIS / organisasi sekolah" },
  { value: "komunitas", label: "Komunitas" },
  { value: "karang_taruna", label: "Karang taruna" },
  { value: "yayasan", label: "Yayasan" },
  { value: "profesi", label: "Organisasi profesi" },
  { value: "lainnya", label: "Lainnya" },
] as const;
