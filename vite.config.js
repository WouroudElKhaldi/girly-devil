import { defineConfig, loadEnv } from 'vite';

// .env uses SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY. Only these two (both public by design) reach the browser;
// SUPABASE_SECRET_KEY, RESEND_API_KEY etc. are never exposed.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL || '';
  const key = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '';
  return {
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(url),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(key),
    },
  };
});
