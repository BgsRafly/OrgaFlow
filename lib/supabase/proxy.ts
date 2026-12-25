import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

const AUTH_PAGES = ["/masuk", "/daftar"];
const PROTECTED_PREFIX = ["/beranda", "/admin", "/org", "/panitia", "/gabung", "/pinjam", "/toko", "/notifikasi", "/tugas", "/absen", "/undangan", "/profil"];

const startsWithAny = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(`${p}/`));

// Menyegarkan sesi Supabase di setiap request dan mengarahkan sesuai status login.
export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = startsWithAny(pathname, PROTECTED_PREFIX);
  const isAuthPage = startsWithAny(pathname, AUTH_PAGES);

  const config = getSupabaseConfig();
  if (!config) {
    // Supabase belum dikonfigurasi: halaman publik tetap jalan, halaman privat tidak.
    if (needsAuth) {
      const url = request.nextUrl.clone();
      url.pathname = "/masuk";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getClaims memverifikasi JWT dan menyegarkan token bila perlu.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);

  if (needsAuth && !loggedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }

  if (isAuthPage && loggedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/beranda";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }

  return response;
}
