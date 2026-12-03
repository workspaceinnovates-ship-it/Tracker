# Satya Roadmap — Study & Editing Tracker

A shared personal workspace for the requested March 2027 software-engineering roadmap, gym/editing/study routine, C++/DSA and project progress, company preparation, application checklist and editing ledger. Default reels earn ₹500 each; reporting dates are 14 October–14 November 2026 inclusive.

## Project structure

| Folder | Contents |
| --- | --- |
| `app/` | Application pages and server API routes |
| `public/` | Dashboard JavaScript, styles, logos and other assets |
| `shared/` | Authentication, sync, earnings and report logic |
| `db/`, `drizzle/` | Database schema and migrations |
| `components/`, `hooks/`, `lib/` | Shared UI components and utilities |
| `tests/` | Automated checks |
| `scripts/`, `build/` | Development and hosting support |

## Development

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run dev
```

Run automated checks with `node --test tests/*.test.mjs` and build with `npm run build`.
The full application requires a Cloudflare D1 database bound as `DB`, schema migrations, and the runtime secrets described below. Login and cloud sync need that backend configuration; GitHub Pages alone cannot run these server APIs. This repository contains source code, not production user records or runtime secrets.

## PIN login and access

The owner explicitly requested replacing ChatGPT sign-in with their chosen four-digit PIN. The login portal is reachable without a ChatGPT account. The dashboard, assets and data APIs require a server-verified PIN session. The PIN is never embedded in source, browser bundles, the APK or this document. It is stored as a salted PBKDF2 verifier in a runtime secret. Runtime RAIKO_WORKSPACE_ID maps PIN sessions to the owner's existing synced workspace without changing its data.

The Worker runs before static assets, including direct index and JavaScript URLs. Session cookies are random 256-bit opaque values with Secure, HttpOnly and SameSite=Lax. Only token hashes are stored in D1. Sessions expire after twelve hours; logout revokes them. Login has bounded bodies, same-origin checks, per-IP and global attempt windows. PIN entry uses a responsive keypad and keyboard input with error/lockout feedback. Pages use no-store and noindex headers. Anyone who knows the shared PIN can access the workspace.

Cloud runtime secrets: RAIKO_PIN_VERIFIER (salt/hash/iteration JSON) and RAIKO_WORKSPACE_ID. Values are deliberately absent from the repository and .openai/hosting.json. Sites platform access allows the PIN portal to be reached; application-level sessions protect the actual data.

## Sync and existing records

The existing D1 workspace row and its key are preserved. The original browser cache merges into that same state automatically when opened after the update. Records, income, payments, delivery links, study progress and settings sync automatically while online. Video blobs remain device-local in IndexedDB. Use delivery links for access on both devices. Backups contain metadata, not video files.

Sync uses revision compare-and-swap and three-way merges. It preserves unrelated edits from two devices, retries conflicts, retains offline changes and avoids resurrecting records deleted on another device. API routes ignore caller-supplied ChatGPT identity headers; only a valid PIN session grants workspace access.

Internet is required to unlock. Existing authenticated HTML caches are removed by a replacement service worker; it unregisters itself and never caches pages. Personal localStorage and IndexedDB records are retained. JSON export/restore remains available, with a warning before replacing state and syncing those changes.

## Android

APK 1.2 opens the PIN portal directly inside an Android WebView restricted to this fixed HTTPS site; external links open in the browser. The site also works in APK 1.1's browser tab. Native file selection, exports and reminders are supported in APK 1.2. The existing package, launcher, signing key and native reminder preferences are retained. Existing APK data directories remain in place, while the old unlocked offline screen is no longer exposed by APK 1.2. No Play Store or GitHub Pages publication is involved.

## Build and validation

Source assets are in public/, framework API routes in app/api/, shared validation and PIN logic in shared/, and schema/migrations in db/ and drizzle/. Run node --test tests/*.test.mjs. Build and publish with the Sites skill workflow. D1 migrations are schema-only; existing applied migration history is unchanged.

The managed environment did not provide browser QA or an Android device/emulator. Verification includes database-backed auth/sync tests, live access checks, and APK signing/package checks.
