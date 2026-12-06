/**
 * backendStatus.ts — a zero-dependency check for whether a backend exists.
 *
 * Kept separate from supabase.ts so that reading "is there an account layer?"
 * does not drag the 55KB Supabase client into the initial bundle. The client
 * itself is imported lazily, only where it is actually used.
 */
export const isBackendConfigured = Boolean(
  import.meta.env['VITE_SUPABASE_URL'] && import.meta.env['VITE_SUPABASE_ANON_KEY'],
);
