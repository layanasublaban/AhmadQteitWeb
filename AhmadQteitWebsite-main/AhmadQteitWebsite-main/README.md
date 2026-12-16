# Ahmad Qteit: personal brand site, CRM and content panel

React 19 + Vite + TypeScript site (English and Arabic), a Neon database, one Neon Function as the API, and an admin panel.

```
index.html, src/                public site
admin.html, src/admin/          admin panel (leads CRM, site text, client feedback, settings)
backend/index.mjs               the API (Neon Function "bookings"), no dependencies
backend/schema.sql              database tables
scripts/extract-text.mjs        lists every sentence on the site for the panel (run after editing copy)
scripts/build-panel.mjs         builds AhmadQteit-Admin.html, one file you can open by double-click
AhmadQteit-Admin.html           ready-built admin panel
```

## Run the site
```
npm install
npm run dev        # site at /, admin at /admin.html
npm run build      # outputs index.html and admin.html into dist/
```

## How the pieces connect
- The booking form (2 steps) posts to `POST /apply` on the Neon Function and lands in the `leads` table.
- The site reads `GET /public` on load: edited text, links, and client feedback from the database. If the API is unreachable, the built-in text is used.
- The admin panel talks to `/admin/*` with a password login (signed 7 day session, wrong-password brake).
- The endpoint URL lives in `src/app/lib/crm.ts` (`CRM_CONFIG.endpoint`).

## Admin panel
Open `AhmadQteit-Admin.html` (or `/admin.html` after you deploy) and log in.
- **Leads (CRM):** filter by status, tier, experience, current situation, hours, language, country, score range, date range, tags, notes, follow-up due, and free-text search. Sort any column, open a lead to change status/tier, add notes and tags, set a follow-up date, message on WhatsApp or email, export the filtered list to CSV.
- **Site text:** every sentence on the site in English and Arabic. Edit and save, or reset to the original.
- **Client feedback:** add real quotes. A card shows a "Sample" tag until it is marked Verified real client.
- **Settings:** story video link, community invite link, Instagram link.

Change the admin password or session secret: Neon console, project `ahmad-qteit-website`, function `bookings`, secrets `ADMIN_PASSWORD` and `SESSION_SECRET`, then redeploy.

## Deploy the API again
`backend/index.mjs` + `backend/package.json` zipped, deployed as function `bookings` on the `main` branch (Neon console, CLI `neon functions deploy bookings --src backend`, or the Neon MCP). `DATABASE_URL` is injected by Neon.

## Notes
- Form answers are stored as codes (for example `1_3y`, `demo`, `5_10`) so filters stay stable in both languages.
- Score is out of 11. Tier A is 8 or more, tier B is 5 to 7, tier C is below 5 (`CRM_CONFIG.tiers`).
- Footer logo image still contains the text "Dr.Ahmad Qteit": replace `src/assets/logo-full.png`.


## Security notes

- Admin password and session secret live only in the function's environment (never in the repo). Change them by redeploying with new `ADMIN_PASSWORD` (22+ characters) and `SESSION_SECRET`. Sessions last 12 hours; five wrong logins from one address trigger a lockout and every wrong login is delayed.
- The booking endpoint validates every answer on the server, recomputes the score and tier itself, caps body size (20 KB), limits requests per address, ignores repeat submissions from the same email within 10 minutes and caps total submissions per hour.
- All SQL is parameterised. Errors never return database details. Responses are `no-store`.
- Only YouTube and Vimeo links can be embedded in the story section, inside a sandboxed frame. Links set in the admin must be http(s).
- Built pages ship with a Content-Security-Policy; `public/_headers` adds framing, HSTS and referrer rules on hosts that read it (Netlify, Cloudflare Pages).
- `AhmadQteit-Admin.html` holds no secrets. Keep it private anyway, and do not share the password in chat.
- The old `applications` table (one test row) is still in the database and is not used.


## Admin on the same host (Figma Make style)

The site bundle also contains the admin panel. Open `https://your-site/#/admin` and the same host serves the panel instead of the public page. Only the needed part is loaded, so the admin styles never touch the site, and the admin page is marked noindex. `admin.html` and `AhmadQteit-Admin.html` still work if you prefer a separate page or a file on your computer. Set the CRM endpoint once in `src/app/lib/crm.ts`; the site form and the admin use the same one.


## CRM (separate from the site editor)

The CRM is its own app for the mentorship requests. On the same host open `/#/crm`, or use the standalone file `AhmadQteit-CRM.html` (double-click). Tabs: **Today** (follow-ups due, then new leads not yet contacted, best first), **Dashboard** (totals, leads per day, funnel, tier, countries), **Pipeline** (drag cards between New, Contacted, Booked, Done, Won, Lost), **All leads** (search and every filter, CSV export) and **Messages** (ready WhatsApp/email texts in English and Arabic, saved in the browser). Opening a lead shows a Contact box: pick a message, press WhatsApp or Email, and the contact is added to the lead's notes and a new lead becomes "contacted". The site editor (`/#/admin` or `AhmadQteit-Admin.html`) now only holds site text, client feedback, settings and the login change.
