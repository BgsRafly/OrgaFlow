import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseConfig } from "./config";

// Klien Supabase untuk Server Component dan Server Action.
// Membaca cookies() sehingga harus dipanggil di dalam <Suspense> atau Server Action
// (aturan Cache Components).
export async function createClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  // Klien Supabase membaca jam (masa berlaku token). Dengan partial prefetching,
  // cookie sudah tersedia saat prefetch, jadi tandai dulu bahwa ini butuh request sungguhan.
  await connection();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component (cookie read-only). Aman diabaikan:
          // proxy.ts yang menyegarkan sesi.
        }
      },
    },
  });
}
