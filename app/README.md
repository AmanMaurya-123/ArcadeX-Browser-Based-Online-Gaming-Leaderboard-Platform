# ArcadeX — Angular + Firebase
A BCA college project based on the ArcadeX Stitch design and Angular implementation guide in the repository root. Angular 22 standalone components, TypeScript, signals, responsive CSS, Firebase modular web SDK.

## Run on Windows (PowerShell)
```powershell
cd app
npm ci
npm start
```
Open http://localhost:4200. Build: `npm run build`. The provided Firebase web configuration points to the dedicated ArcadeX project. Never put service-account credentials or admin SDK private keys here.

## Features
- Home, catalog, game detail/player, authentication, player profile, and restricted admin dashboard.
- Reusable game cards with hover/focus or explicit preview controls. Muted looping video plays when a real preview URL exists; otherwise a clearly labeled procedural concept animation appears. The included SVGs are concept artwork, not recordings of actual games.
- Search, genre filtering, sorting, responsive navigation, saved games and history.
- Firebase email/password sign-in, password reset, Cloud Firestore catalog, admin game CRUD, read-only top-score display, per-user favorites and history.

Playable HTML5 games and recorded previews still need to be added. Add only games/footage you own or have permission to distribute. The embedded game frame uses a sandbox and requires embeddable HTTPS or same-origin URLs. No simulated player scores or analytics are represented as actual data.

## Firebase
Project: `arcadex-f3db0` (Spark free plan, Firestore Standard Mumbai).

The Angular connection entry point is `src/app/firebase-connection.ts`. It loads the existing public web configuration through `src/app/firebase-config.ts` and returns Firebase Authentication and Firestore instances. `src/app/data.service.ts` uses it for the catalog, accounts, favorites, history and restricted admin operations. No separate database or service-account key is needed.
 Access rules are in `firestore.rules`. Reapply changes via Firebase CLI after signing in to your own account:
```sh
npx firebase-tools deploy --only firestore:rules --project arcadex-f3db0
```
Database paths:
- `games/{gameId}`: title, genre, description, thumbnail, previewVideoUrl, gameUrl, featured, isNew.
- `users/{uid}`: displayName, createdAt.
- `users/{uid}/favorites/{gameId}`: createdAt.
- `users/{uid}/history/{gameId}`: playedAt.
- `admins/{uid}`: owner-created privilege marker; app clients cannot create or alter admin grants.
- `games/{gameId}/scores/{uid}`: public verified display name and score, writes denied to browser clients. Add a trusted score-validation backend before enabling score submissions.

### Make yourself an admin
Register using the app, copy your user UID from Firebase Authentication → Users, and (as the project owner) create a Firestore document at `admins/YOUR_UID` with a field `role` set to `admin`. Sign out then sign in to refresh. The Admin Dashboard link appears. If the catalog is empty, use **Initialize concept catalog** to seed the eight concept entries; later edit the thumbnail, preview and actual game URL for each entry. Do not give normal players admin privileges. Do not put passwords in Firestore.

## Important boundaries
Firebase web configuration is a public client identifier; the database rules and auth enforce access. The project is not deployed or publicly hosted. This is the Angular conversion and database foundation, not a complete production gaming network. Actual games, real preview recordings, server-validated scoring, categories/users administration and advanced analytics are later milestones.
