import { createClient } from "@supabase/supabase-js";

// Түлхүүрүүдийг .env файлаас уншина (кодонд шууд бичихгүй).
// anon түлхүүр нь нийтэд ил байж болно — хамгаалалтыг RLS хийнэ.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("VITE_SUPABASE_URL болон VITE_SUPABASE_ANON_KEY-г .env файлд тохируулна уу.");
}

export const supabase = createClient(url ?? "http://localhost", anonKey ?? "missing-key");
