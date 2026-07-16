# Document Log Web App

## Context
Build a link-shareable, no-login Document Log app for tracking Incoming/Outgoing documents through a review chain (Secretary → GM → Dept Manager → Division Chief → Secretary remarks → Endorsed employee), with email reminders once a document is endorsed. Requires persistent shared data (Enter Cloud/Supabase) and an Edge Function to send email via Resend. This is the first backend feature in this project, so Enter Cloud will be enabled and a fresh schema + edge function created.

## Data Model (Enter Cloud / Postgres)
New tables (migration in `supabase/migrations/`):

- **departments**: `id uuid pk`, `name text unique not null`, `created_at`
- **employees**: `id uuid pk`, `name text not null`, `email text not null`, `created_at`
- **app_settings**: single row, `id smallint pk default 1`, `notification_source_email text`
- **documents**:
  - `id uuid pk`, `doc_type text check ('incoming','outgoing')`
  - `document_name text not null`
  - `department_id uuid references departments(id)`
  - `logged_at timestamptz not null` (date+time picker)
  - `gm_note text`, `dept_manager_note text`, `division_chief_note text`, `secretary_remarks text`
  - `endorsed_employee_id uuid references employees(id)`
  - `has_compliance_date boolean not null default false`
  - `compliance_date date` (only meaningful when `has_compliance_date` is true)
  - `notification_sent boolean not null default false`
  - `notification_sent_at timestamptz`
  - `created_at`, `updated_at`

RLS enabled on all 4 tables with permissive policies for the `anon` role (select/insert/update/delete) since the app is intentionally open, no-login, link-shared, per your requirement.

## Backend Steps
1. Call `supabase_enable` to turn on Enter Cloud (scaffolds `src/integrations/supabase/client.ts`).
2. Write migration creating the 4 tables + RLS policies + seed one `app_settings` row.
3. Create Edge Function `supabase/functions/send-document-notification/index.ts`:
   - Input: `{ documentId }`
   - Uses service-role client to load the document, its endorsed employee (email), department, and `app_settings.notification_source_email`.
   - Sends email via Resend REST API (`from`: source email, `to`: employee email; subject/body include Document Name, Department Secretary Remarks, and Compliance Date if set).
   - On success, updates the document row: `notification_sent = true`, `notification_sent_at = now()`.
4. After Enter Cloud is enabled, use `supabase_add_secret` to collect `RESEND_API_KEY` from you for the edge function to call Resend.

## Frontend Structure
- `src/pages/documents/index.tsx` — main Document Log page (default route `/`):
  - Tabs/filter: All / Incoming / Outgoing
  - Search bar (Document Name)
  - Filter controls: Department, Date, Endorsed Employee
  - "Add Document" button opening a form dialog
  - Table listing records with a Notification badge ("Sent" / "Pending" / "—" when no employee endorsed yet)
  - Row action to open the same dialog in edit mode
- `src/pages/documents/DocumentFormDialog.tsx` — Add/Edit dialog:
  - Radio: Incoming / Outgoing (editable anytime, per your answer)
  - Document Name (text)
  - Department dropdown (label switches "Department Origin" / "Department Receiving" based on type)
  - Date & time picker for Date Logged
  - **Create step for Incoming**: only Document Name, Date Logged, General Manager's Note are enterable
  - **Create step for Outgoing**: only Document Name, Department, Date Logged are enterable
  - **Edit mode (Incoming only)** additionally exposes: Department Manager's Note, Division Chief's Note, Department Secretary Remarks, Endorsed to Employee dropdown
  - "Has Compliance Date" switch — toggles the Compliance Date picker between enabled/disabled (disabled + cleared when off)
  - On save: upserts the record; if an employee is endorsed and notification hasn't been sent yet (or the endorsed employee changed), it resets `notification_sent=false`, saves, then invokes the edge function automatically and refreshes the badge.
- `src/pages/settings/index.tsx` — Settings page (`/settings`), three sections:
  - `DepartmentsManager.tsx` — add/list/delete departments
  - `EmployeesManager.tsx` — add/list/delete employees (name + email)
  - `NotificationSettings.tsx` — set the source/from email used for notifications (`app_settings.notification_source_email`)
- Simple top nav (Logs / Settings) added to a shared layout.
- Data hooks via `@tanstack/react-query` + the generated Supabase client:
  - `src/hooks/use-documents.ts`, `use-departments.ts`, `use-employees.ts`, `use-app-settings.ts`
- `src/router.tsx` updated: `/` → documents page, `/settings` → settings page (existing `Index.tsx`/hero content removed).

## Verification
- Add an Incoming document with only Document Name, Date Logged, GM Note → confirm it saves and Outgoing-only fields are hidden.
- Edit that record: fill Department Manager's/Division Chief's/Secretary's notes, pick an Endorsed Employee → confirm email is sent (check Resend + `notification_sent` flag/badge flips to "Sent").
- Toggle "Has Compliance Date" off/on → confirm the date picker disables/enables and clears when off.
- Add an Outgoing document → confirm only Document Name, Department, Date Logged are available.
- Use search bar and each filter (Department, Date, Endorsed Employee, Incoming/Outgoing) → confirm list narrows correctly.
- Add a Department and an Employee from Settings → confirm they appear in the respective dropdowns immediately.
- Set the source email in Settings → confirm it's used as the `from` address on the next notification.
