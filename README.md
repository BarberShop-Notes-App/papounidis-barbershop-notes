# Papounidis-Barbershop Notes

An installable, mobile-first PWA for the barbershop. The existing calendar, appointment-slot generator, booking modal, English/Greek toggle, visual theme, IndexedDB store, and JSON backup workflow are retained.

## Shared-account model

- **Owner:** signs in with the existing Supabase password account and can switch between the Papounidis and New Barber schedules.
- **Employee:** starts an anonymous Supabase session and enters a one-time activation code supplied by the developer on that device. The device session is remembered by the browser.
- **Authorization:** Supabase Row Level Security enforces which barber records each authenticated account can access.
- **Shared data:** appointment rows are stored in Supabase and updates are broadcast with Realtime.
- **Offline data:** each browser keeps barber-specific appointment caches and an IndexedDB outbox. New/edit/delete operations are saved locally first and sent when connectivity returns.

Anonymous employee accounts are device/browser identities. Clearing site data or moving to a different device loses that anonymous identity; the replacement device needs a new activation code. The owner signs in with the permanent account on a replacement device.

## Before deploying this version

1. Export a backup from the currently deployed app before updating it. The first owner login on the same origin also attempts a one-time migration of the old IndexedDB `all` record into Supabase.
2. In Supabase SQL Editor, run `supabase-integration-prep.sql` once. It grants insert permission for client-generated appointment IDs and soft-delete tombstones, and aligns the database time constraint with the existing UI's final `24:00` slot.
3. Keep the Supabase project URL and **publishable** key in `app.js`. Never place a Supabase `service_role` or secret key in frontend code.
4. Deploy the site over HTTPS. Open it online once so the app shell and pinned Supabase JavaScript SDK can be cached by the Service Worker.
5. Sign in as the owner. Verify both schedules appear. The owner device's legacy local appointments are queued for migration on first sign-in.
6. Generate a fresh employee activation code from the developer-only SQL function in the Supabase SQL Editor, then activate the employee's device.

## Developer-only activation code

Run in the Supabase SQL Editor (replace the barber UUID when adding another employee):

```sql
SELECT app_private.dev_create_activation_code(
  '194ac898-9268-4988-97d9-6e678cf42e29'::uuid,
  15
) AS activation_code;
```

The returned code is single-use and expires after the requested number of minutes. The function is in the non-exposed `app_private` schema; application roles do not have permission to execute it. Keep Supabase dashboard/SQL access private.

## Local development

Use a local HTTP server rather than opening `index.html` with `file://`. For example:

```bash
python -m http.server 5500
```

Then open `http://127.0.0.1:5500` in a browser. Supabase authentication redirects are not needed for the normal owner/employee login flow.

## Offline and conflict behaviour

- The calendar reads from IndexedDB immediately.
- When online, queued changes are synchronized and the latest server schedule is pulled.
- Realtime updates refresh the local cache on connected devices.
- The database's unique active-slot index prevents two active appointments for the same barber/time.
- If two offline devices book the same barber/time, the first accepted server insert wins. The conflicting local draft is preserved in the version-2 JSON backup conflict list rather than silently overwriting the accepted booking.
- An offline first-time login/activation is not possible; a device must authenticate and activate once while online.

## Backups

The Export button creates a version-2 backup containing the schedules visible to that account, local queued changes, and locally detected conflicts. Owner exports both barber schedules; employee exports only the employee schedule. Import accepts the original version-1 date/time JSON format and the version-2 format. Import adds records without overwriting an occupied local slot.

Store backup files securely because they contain customer names and phone numbers.

## Files

- `index.html` — login gate and existing app UI
- `app.js` — auth, existing calendar/booking UI, IndexedDB cache/outbox, synchronization, backup handling
- `style.css` — existing visual system plus login/selector/status styles
- `service-worker.js` — PWA shell cache and pinned SDK caching
- `photos/background.JPG` — supplied barbershop background
- `supabase-integration-prep.sql` — one-time database grant/time-constraint adjustment

After the first deployment, leave the app online and reload it once after the new Service Worker has activated. This lets the Service Worker cache the pinned Supabase SDK before you rely on offline startup.
