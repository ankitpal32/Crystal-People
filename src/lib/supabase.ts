import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return !trimmed || trimmed.startsWith("your-");
}

function resolveSupabaseConfig(): { url?: string; key?: string } {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim();

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = resolveSupabaseConfig();
  if (isPlaceholder(url) || isPlaceholder(key)) return false;
  return Boolean(url?.startsWith("http"));
}

export function formatSupabaseError(message: string): string {
  if (message.toLowerCase().includes("invalid api key")) {
    return "Supabase rejected the API key (Invalid API key). Copy the anon/publishable or service_role/secret key from Supabase Project Settings -> API Keys into .env.";
  }
  return message;
}

// Server-only Supabase client. Uses the secret/service-role key when available so
// server routes bypass RLS while enforcing role checks via the session cookie.
export function getSupabaseClient(): SupabaseClient {
  const { url, key } = resolveSupabaseConfig();

  if (isPlaceholder(url) || isPlaceholder(key) || !url || !key) {
    throw new Error(
      "Missing Supabase URL or API key in environment variables."
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
