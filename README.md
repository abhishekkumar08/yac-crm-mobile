# YAC CRM — iOS app

Native iOS app (Expo SDK 58 / React Native 0.88, Expo Router) for the local YAC CRM
(`../yac-crm`). Working name until YAC HQ picks the product name. It talks to the CRM's own REST
API with the same cookie session the web app uses; there is no separate mobile backend.

## Run it

1. Start the CRM API (from `../yac-crm`): `npm start` (API on `127.0.0.1:4400`).
2. In this folder:

```bash
npm install
npm run ios          # Expo dev server + iOS Simulator (opens Expo Go)
```

Sign in with a demo login from the CRM README, for example `admin@yac.local` / `demo1234`.

The iOS Simulator reaches the Mac's `127.0.0.1`, so the default API URL works. For a real phone on the
same Wi-Fi, point the app at the Mac's LAN IP (the CRM API only listens on 127.0.0.1 today, so it
would need to bind to the LAN too):

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:4400/api npm run ios
```

### Needs a full Xcode

The Simulator needs Xcode, not just the Command Line Tools. One-time setup:

1. Install Xcode from the Mac App Store.
2. `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`
3. Xcode → Settings → Components → install an iOS Simulator runtime.

Every native module used here ships inside Expo Go, so no custom dev build is needed.

### Web preview (no Xcode)

The same screens render in a browser through react-native-web. The CRM API has no CORS, so
`scripts/web-proxy.mjs` serves the app and `/api` from one origin:

```bash
npx expo start --web --port 8081
API_TARGET=http://127.0.0.1:4400 npm run web-proxy   # then open http://127.0.0.1:8090
```

## What's in it

| Area | Screen | API |
|---|---|---|
| Sign in / out | `src/app/login.tsx`, Menu | `POST /auth/login`, `POST /auth/logout`, `GET /me` |
| Home | Quarter totals, assistant, today's tasks and events, key deals, recent, approvals waiting | `GET /home`, `GET /approvals/pending` |
| Object tabs | Opportunities and Accounts tabs; every other object from Menu | `GET /meta/objects`, `GET /meta/objects/:name` |
| List views | Saved views as chips, search, sort toggle, infinite scroll, pull to refresh | `GET /records/:object?view=&q=&sort=&limit=&offset=` |
| Record page | Highlights, Details (layout sections, tappable lookups), Related, Chatter, Activity | `GET /records/:o/:id`, `/related`, `/feed`, `/timeline` |
| Create / edit | Modal form built from the page layout: text, number, currency, %, date, datetime, picklist, checkbox, lookup search; field errors from 400 `{error, fields}` | `POST`/`PATCH /records/:object[/:id]`, `GET /lookup` |
| Log a call / new task | Prefilled task form linked to the record (Name for contacts and leads, Related To otherwise) | `POST /records/task` |
| Chatter | Post, comment, like; type `@` to mention, sent as `@[Name](userId)` | `POST /records/:o/:id/feed`, `/feed/:id/comments`, `/feed/:id/like`, `GET /users` |
| Notifications | Alerts tab with unread badge (60 s poll), tap opens the record, mark all read | `GET /notifications`, `POST /notifications/read` |
| Approvals | Submit for approval (only when a process applies), approve or reject with a comment | `GET /records/:o/:id/approvals`, `POST /records/:o/:id/approvals`, `POST /approvals/:id/decide` |

Layout: `src/app` holds routes only. `src/api.ts` is the API client (JSON content-type on every
mutation, `credentials: "include"` for the session cookie). `src/format.ts` holds the pure helpers (field
formatting, form↔API conversion, mention encoding). User-visible strings live in `src/copy.ts`.

## Checks

```bash
npm test             # node:test over src/format.ts (formatting, mentions, form → patch, datetime)
npm run typecheck
npx expo-doctor
```

## Verified (2026-10-22)

Run against a throwaway CRM database (`CRM_DB=… PORT=4402`), driven through the web build at phone size
(390×844). The iOS Simulator wasn't available (no Xcode on the machine); the iOS JS bundle builds
(`npx expo export --platform ios`).

| Flow | Result |
|---|---|
| Sign in (admin, rep1, manager) and sign out | ✅ |
| Home, list views, record page tabs | ✅ live data |
| Edit opportunity: Next Step (text) + Stage (picklist) | ✅ saved; server stage automation set probability 10 → 20; Chatter tracked the change |
| Blank required fields on create | ✅ inline field errors from the 400 response |
| Log a Call from an opportunity | ✅ completed Call task created and linked |
| Chatter post with @mention | ✅ stored as `@[Max Mehta](005…)`; Max got a mention notification |
| Submit for approval (rep1) → approve with comment (manager) | ✅ approval history recorded; approve action set Next Step to "Approved for proposal"; rep1 notified |

## Not done yet

- Run in the iOS Simulator (blocked on installing Xcode, see above).
- Product name, icon and palette — pending YAC HQ (the icons are still Expo's template images).
- Push notifications (alerts poll every 60 s), offline cache, files, email, reports and dashboards, kanban.
- Android was not set up or tested.
