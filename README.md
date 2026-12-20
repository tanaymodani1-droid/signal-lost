# Signal Lost

A sci-fi crime-thriller investigation game for one laptop per team. Static site: no build step.

- Game: `/`
- Organiser panel: `/control` (PIN in `js/config.js` → `gmPin`, default 2087)

Live sync between laptops uses Supabase Realtime broadcast (settings in `js/config.js`).
Add `?demo` to any URL to run on one device without Supabase.

## Run the event
1. Open `/control` on the organiser laptop and unlock it.
2. Each team opens `/` and logs in with a code ending in their station number (e.g. `KES-07`).
3. Start Act 1 from the panel. Start each next act when its time is up.
