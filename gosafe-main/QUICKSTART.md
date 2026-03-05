# GoSafe — Quickstart Guide

Get the project running locally in under 5 minutes.

---

## Prerequisites

| Tool    | Minimum version               |
| ------- | ----------------------------- |
| Node.js | 18.x or later                 |
| npm     | 9.x or later _(or use `bun`)_ |
| Git     | any recent version            |

You will also need accounts on:

- [Supabase](https://supabase.com) — backend, auth, and database
- [Mapbox](https://www.mapbox.com) — interactive maps

---

## 1. Clone the repository

```sh
git clone <YOUR_GIT_URL>
cd gosafe-main
```

---

## 2. Install dependencies

```sh
npm install
# or, if you prefer bun:
bun install
```

---

## 3. Configure environment variables

Copy the example file and fill in your credentials:

```sh
cp .env.example .env
```

Open `.env` and set the following values:

```env
VITE_SUPABASE_URL="https://<YOUR_PROJECT_REF>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<YOUR_SUPABASE_ANON_KEY>"
VITE_SUPABASE_PROJECT_ID="<YOUR_PROJECT_REF>"
VITE_MAPBOX_ACCESS_TOKEN="<YOUR_MAPBOX_PUBLIC_TOKEN>"

# Development — leave as-is locally
VITE_APP_URL="http://localhost:8080"
```

> **Where do I find these values?**
>
> - Supabase: _Project Settings → API_
> - Mapbox: _Account → Access tokens_

---

## 4. Set up the Supabase database

In your Supabase project, open the **SQL Editor** and run the schema found in:

```
db/schema.sql
```

This creates the core tables: `profiles`, `sos_alerts`, `tourist_locations`, and `digital_tourist_ids`.

Optionally, enable **Realtime** for live alert updates:

1. Go to _Database → Replication_
2. Toggle on `sos_alerts`, `tourist_locations`, and `profiles`

---

## 5. Start the development server

```sh
npm run dev
```

The app will be available at **http://localhost:8080**

---

## Available scripts

| Script            | Description                           |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start local dev server (hot-reload)   |
| `npm run build`   | Production build → outputs to `dist/` |
| `npm run preview` | Preview the production build locally  |
| `npm run lint`    | Run ESLint                            |
| `npm test`        | Run Jest unit tests                   |

---

## User roles

GoSafe has three roles. Select the appropriate role during sign-up:

| Role          | Dashboard route | Description                                                   |
| ------------- | --------------- | ------------------------------------------------------------- |
| **Tourist**   | `/tourist`      | Default role — track location, send SOS, manage digital ID    |
| **Authority** | `/authority`    | Police / emergency responders — view alerts, manage incidents |
| **Admin**     | `/admin`        | Full system access and user management                        |

---

## Authentication flow

1. Navigate to `/auth` and sign up with your email, password, and role.
2. Check your inbox and click the verification link.
3. Sign in — you will be redirected to the dashboard for your role.

For password resets, use the _Forgot Password_ link on the sign-in page.

---

## Project structure (key directories)

```
src/
├── components/        # Shared UI components
├── contexts/          # React context providers (Auth, etc.)
├── hooks/             # Custom React hooks
├── i18n/              # Internationalisation (i18next)
├── integrations/      # Supabase client setup
├── layouts/           # Role-specific layout wrappers
├── lib/               # Utilities (geofencing, blockchain hash, etc.)
├── pages/             # Route-level page components
└── services/          # API / service layer
supabase/
├── functions/         # Supabase Edge Functions
└── migrations/        # Database migration files
```

---

## Production deployment

1. Set all environment variables on your hosting platform (do **not** commit `.env`).
2. Run quality gates:
   ```sh
   npm run lint
   npm test -- --runInBand
   npm run build
   ```
3. Deploy the `dist/` folder to any static host (Netlify, Vercel, S3 + CloudFront, Nginx, etc.).

---

## Troubleshooting

| Symptom                               | Fix                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------ |
| _"relation does not exist"_           | Run `db/schema.sql` in the Supabase SQL Editor                           |
| Map is blank / API error              | Check `VITE_MAPBOX_ACCESS_TOKEN` in `.env`                               |
| Auth redirect loops                   | Confirm `VITE_APP_URL` matches your actual origin                        |
| Supabase connection fails             | Verify the URL and anon key; restart the dev server after editing `.env` |
| TypeScript errors about missing types | Run `npx supabase gen types typescript --project-id=<PROJECT_REF>`       |

---

## Further reading

- [AUTH_WORKFLOW.md](AUTH_WORKFLOW.md) — detailed authentication flow
- [SUPABASE_SETUP.md](SUPABASE_SETUP.md) — full Supabase configuration guide
- [LANGUAGE_SUPPORT.md](LANGUAGE_SUPPORT.md) — adding / updating translations
- [POLICE_DASHBOARD_INTEGRATION.md](POLICE_DASHBOARD_INTEGRATION.md) — authority dashboard details
