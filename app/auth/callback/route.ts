import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tujuan tautan email (konfirmasi akun atau reset sandi): tukar kode menjadi
// sesi, lalu arahkan ke halaman tujuan di situs ini saja.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  // Hanya jalur relatif internal; tolak "//host" dan URL penuh.
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/beranda";

  if (code) {
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${dest}`);
    }
  }
  return NextResponse.redirect(`${origin}/masuk?tautan=tidak-valid`);
}
