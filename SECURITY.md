# Security notes

## Nothing secret is in this repository

- `.env.local` (Supabase URL + **anon** key) is git-ignored. Only `.env.example` ships.
  The anon key is public by design in Supabase, but it is still not committed.
- The Android signing keystore and its passwords are **not** here and must never be.
  Build the release APK with your own keystore (see `APK-GUIDE.md`).
- `supabase/functions/notify-partner` reads its service-role key from the platform's
  environment, never from a file.

## If a key leaks

1. Supabase → Settings → API → rotate the anon key (or the JWT secret for the
   service role) and update the host's environment variables.
2. Android → generate a new keystore; Google Play will not accept a different key for
   an existing listing, so keep the original somewhere safe and offline.
3. GitHub → Settings → Developer settings → Personal access tokens → revoke.

## Reporting

Found something? Open an issue without the sensitive detail, or mail the address in
`desktop/package.json`.
