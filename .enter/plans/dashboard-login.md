# Login Gate for Document Log Dashboard

## Context
Currently the app is fully open — no login screen guards the dashboard. The user wants a login form (shared username/password, configurable from Settings) shown before the Document Logs / Settings pages are reachable, with the credential check hardened so the password isn't readable by inspecting network requests or the database directly (unlike the existing plain-text deletion password).

**Important limitation to communicate to the user:** the rest of the app (documents, departments, employees, settings) will remain fully open at the data layer via `anon` RLS policies — that hasn't changed and is out of scope here. This feature only adds a **client-side gate with a securely-hashed, server-verified password** in front of the UI. It stops casual/link-only access, but a determined technical user could still call the underlying Enter Cloud APIs directly, since there are no real per-request user sessions (JWT auth) — building that would be a much larger change (real Supabase Auth). This is the same tradeoff already accepted for the "delete" password. If true API-level protection is needed later, we'd need to move to Enter Cloud Authentication with RLS tied to `auth.uid()`.

## Approach
1. **New table `dashboard_credentials`** (id smallint pk = 1, `username text`, `password_hash text`, `updated_at`). RLS enabled with **no policies granted to `anon`** — so the row can never be read or written directly by the frontend/anon key. All access goes through an edge function using the service-role key. Seed one row with a default username/password (`admin` / `admin123`) so the app is usable immediately; Settings will let the user change it right away.
2. **Edge function `dashboard-auth`** (new) with two actions:
   - `action: "login"` — takes `{ username, password }`, loads the row via service role, verifies password against the stored bcrypt hash (using `bcryptjs` from esm.sh), returns `{ success: true }` or `{ success: false }`. Never returns the hash.
   - `action: "update"` — takes `{ username, password }`, hashes the new password with bcrypt, upserts the row. (No "old password" check required since this action is already only reachable from inside the authenticated Settings page.)
3. **Frontend session flag**: on successful login, store a simple flag + username in `localStorage` (e.g. `doc-log-auth`) so the user stays logged in on that browser until they log out (per your answer). This is a UI-only gate, not a cryptographic session — consistent with the "shared password, no real accounts" model.
4. **Login page** — `src/pages/login/index.tsx`: simple centered card with Username + Password fields, calls the edge function, shows error on failure, redirects to `/` on success.
5. **Route protection** — new `src/components/layout/RequireAuth.tsx` wrapper component that checks the localStorage flag; if absent, redirects to `/login`. Wrap the existing `AppLayout` route tree with it in `src/router.tsx`. Add `/login` as a public route outside the guard.
6. **Logout** — add a "Log out" button in `AppLayout` header (clears the localStorage flag and redirects to `/login`).
7. **Settings page** — new `DashboardLoginSettings.tsx` card ("Dashboard Login") with Username + New Password fields, calls the `update` action on save. Added alongside the existing Danger Zone/Notification cards in `src/pages/settings/index.tsx`.
8. **New hook** `src/hooks/use-dashboard-auth.ts` wrapping `supabase.functions.invoke("dashboard-auth", ...)` for both login and update actions.

## Files
- `supabase/migrations/...` — create `dashboard_credentials` table + RLS (no anon policies) + seed default row.
- `supabase/functions/dashboard-auth/index.ts` — new edge function (login/update actions, bcrypt hashing).
- `src/hooks/use-dashboard-auth.ts` — new hook for login + update credential mutations.
- `src/pages/login/index.tsx` — new login page.
- `src/components/layout/RequireAuth.tsx` — new route guard.
- `src/router.tsx` — add `/login` route; wrap dashboard routes with `RequireAuth`.
- `src/components/layout/AppLayout.tsx` — add "Log out" button.
- `src/pages/settings/DashboardLoginSettings.tsx` — new settings card to change username/password.
- `src/pages/settings/index.tsx` — include the new card.

## Verification
- Visiting `/` while logged out redirects to `/login`.
- Logging in with wrong credentials shows an error and does not proceed.
- Logging in with correct credentials (default `admin` / `admin123`, or whatever is set in Settings) reaches the Document Logs dashboard, and the session persists after a page refresh.
- Changing username/password in Settings → Dashboard Login, logging out, and logging back in with the new credentials works; old credentials no longer work.
- Confirm the `dashboard_credentials` table cannot be queried directly by the anon client (RLS blocks it) — only the edge function can read/write it.
- "Log out" clears the session and redirects to `/login`.
