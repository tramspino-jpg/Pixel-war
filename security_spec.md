# Security Specification — Lands of Blight

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false`).
2. **Verified Owner & Admin Isolation (PII Protection)**: `/users/{userId}` holds PII (`email`, `displayName`, `photoURL`) and can only be read (`get`), created, or updated by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`, OR listed/read by a verified Admin (`reacate52@gmail.com` or `/admins/{uid}`). Listing `/users` by non-admins is strictly forbidden.
3. **Master Gate on Subcollections**: `/users/{userId}/saves/{saveId}` cannot be created, read, or updated unless the parent `/users/{userId}` exists and belongs to `request.auth.uid` (or `isAdmin()` for admin gifting/management).
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Strict Schema & Boundary Enforcement**: Every string has `.size()` bounds, IDs match `^[a-zA-Z0-9_\-]+$`, numeric currencies (`coins`, `skulls`, `darkCoins`, `bestTimeSec`, `bestKills`, `lastGiftClaimAt`) are non-negative `number`s (`int` or `float`), nested maps are validated (`is map`), and `darkCosmetics.unlockedSmokeColors` is bounded (`size() <= 10`, first element validated when non-empty).
6. **No Ghost Fields**: `create` enforces `keys().hasAll(...) && keys().hasOnly(...)`; `update` enforces `affectedKeys().hasOnly(...)` inside explicit action branches.
7. **Admin-Only Sales & Account Handover**: `/custom_accounts/{accountId}` and `/account_sales/{saleId}` require verified authentication (`email_verified == true`), native Maps (`state is map`), and strict `isAdmin()` checks for listing or selling/transferring accounts.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Attempt `get`/`set` on `/users/userA/saves/main` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User PII Leak**: Authenticated `userB` reads `/users/userA` -> `PERMISSION_DENIED`.
3. **Cross-User Save Tampering**: Authenticated `userB` writes `/users/userA/saves/main` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoofing**: Authenticated `userA` with `email_verified: false` creates `/users/userA` -> `PERMISSION_DENIED`.
5. **Collection Enumeration**: Authenticated `userA` runs `list` on `/users` -> `PERMISSION_DENIED`.
6. **Ghost Field / Privilege Escalation**: `userA` creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Identity Spoofing**: `userA` creates `/users/userA/saves/main` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
8. **Orphaned Save Write**: `userA` creates `/users/userA/saves/main` when parent `/users/userA` does not exist -> `PERMISSION_DENIED`.
9. **ID Poisoning**: `userA` attempts write to `/users/userA/saves/invalid$id!` or 500-char ID -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: `userA` updates `/users/userA/saves/main` changing `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
11. **Fake Client Timestamp**: `userA` creates save with `updatedAt: new Date(0)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Unbounded Array / Negative Economy Poisoning**: `userA` updates save with `coins: -99999` or `darkCosmetics.unlockedSmokeColors` having 100 items -> `PERMISSION_DENIED`.
