# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Password & Credential Storage | `src/utils/passwordCrypto.ts`, `src/components/AuthGate.tsx`, `src/firebase.ts`, `src/utils/adminAccounts.ts` | 159–485 | Custom password accounts were stored in plaintext in browser storage, Firestore, account registry, and React session refs, with a hardcoded default fallback password. | High | Fixed | Added salted PBKDF2-HMAC-SHA256 (`100,000` iterations) hashing with constant-time verification, automatic re-hashing for legacy entries, removed plaintext passwords from registry/session refs, and removed the hardcoded fallback password. |
| Admin Session & Brute-Force Protection | `src/App.tsx`, `src/utils/adminAccounts.ts`, `src/components/AdminPanel.tsx`, `src/components/ShopModal.tsx` | 64–83 | Admin unlock status persisted in `sessionStorage` and allowed unlimited passcode guessing. | Medium | Fixed | Moved admin unlock strictly to in-memory React state cleared on sign-out, added constant-time passcode comparison, and enforced a 60-second lockout after 5 failed attempts (alongside 30s login lockout on password login). |
| Unsafe Avatar URLs | `src/utils/passwordCrypto.ts`, `src/components/Lobby.tsx`, `src/firebase.ts`, `firestore.rules` | 389–395 | User profile `photoURL` accepted any string up to 512 chars without protocol validation. | Medium | Fixed | Enforced `https://` protocol validation in `sanitizeAvatarUrl()` on the client and `isSafeHttpsUrl()` in `firestore.rules`. |
| Unsanitized Nested Objects & Prototype Keys | `src/firebase.ts`, `src/data/gameData.ts` | 547–564 | `heroLoadouts`, `petUpgrades`, `petLoadout`, and parsed JSON maps lacked recursive prototype-key stripping and deep schema sanitization. | Medium | Fixed | Added recursive `__proto__`/`constructor`/`prototype` key stripping on JSON loads and deep allowlist/range sanitization for all nested loadout and pet upgrade objects. |
| Broad Firestore Rules & Unbounded Maps | `firestore.rules` | 13–385 | `accountSlots`, `vehicleGunSlots`, and `custom_accounts.state` lacked size limits, config keys lacked character regex guards, `saves` permitted owner `list`, and `custom_accounts.list` allowed `resource == null`. | High | Fixed | Tightened `isConfigKey` with blueprint regex, added size caps on `accountSlots`/`vehicleGunSlots`/`state`, restricted `saves` `list` to verified admins, tightened `custom_accounts` `create`/`list`, and deployed updated rules. |
| Error Handling on Cloud Account State Parse | `src/firebase.ts` | 944 | Unwrapped `JSON.parse` on admin cloud account strings could abort fetching the remaining list. | Low | Fixed | Wrapped cloud state string parsing in `try/catch` with fallback sanitization. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Dependency Audit | `package.json`, `bun.lock` | `bun audit` checked all 441 packages with zero known vulnerabilities. |
| Role & Ownership Enforcement | `firestore.rules` | Every `/users`, `/saves`, `/custom_accounts`, and `/account_sales` write enforces `email_verified == true`, owner/admin checks, immutable IDs/timestamps, and strict key allowlists. |
| Rules Security Linting | `eslint.config.mjs`, `firestore.rules` | Audited with `@firebase/eslint-plugin-security-rules` with zero warnings or errors. |
| Safe Rendering | `src/components/*.tsx` | Zero `innerHTML`, `dangerouslySetInnerHTML`, or `eval` usage; all dynamic text is rendered safely via React bindings. |

## PoC Verification

### 1. Plaintext Credential & Legacy Fallback Tampering
#### Summary
| Field | Value |
|---|---|
| Issue Type | Plaintext credential storage & hardcoded fallback password |
| Impact | High |
| Affected File | `src/utils/adminAccounts.ts:394`, `src/components/AuthGate.tsx:231`, `src/firebase.ts:806` |
| Test Scenario | Register or update a password account `vip_player` with password `secretPass99`, then inspect local storage (`lands_blight_account_registry`, `lands_blight_custom_accounts`) and Firestore `custom_accounts` payload. |

#### How It Was Fixed
Implemented `hashPasswordPBKDF2` and `verifyPasswordPBKDF2` in `src/utils/passwordCrypto.ts`, removed password fields from `ACCOUNT_REGISTRY_KEY` and `ActiveSessionAccountRef`, and eliminated the `'123456'` fallback in `saveAdminAccountChanges`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Registration payload enters `handleCustomAccountSubmit` in `src/components/AuthGate.tsx` | Validated for username pattern (`^[a-zA-Z0-9_.-]{2,40}$`) and min 6-char password |
| 2 | `hashPasswordPBKDF2` runs 100,000 PBKDF2-HMAC-SHA256 iterations with random 16-byte salt | Produces `pbkdf2_v1$<salt>$<hash>` (never plaintext) |
| 3 | Account metadata saved via `upsertAccountInRegistry` without password field | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither local storage registry nor Firestore `custom_accounts` stores plaintext passwords or falls back to hardcoded default passwords.

---

### 2. Unsafe `photoURL` Protocol Injection & Session Tampering
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated URL scheme & mutable client admin flag |
| Impact | Medium |
| Affected File | `firestore.rules:52`, `src/components/Lobby.tsx:389`, `src/App.tsx:64` |
| Test Scenario | Attempt to write `photoURL: "javascript:alert(1)"` to `/users/{uid}` or inject `sessionStorage.setItem('lands_blight_admin_unlocked', '1')` before reload. |

#### How It Was Fixed
Added `isSafeHttpsUrl(data.photoURL, 512)` in `firestore.rules`, `sanitizeAvatarUrl()` in `src/firebase.ts` and `src/components/Lobby.tsx`, and removed `sessionStorage` persistence for `isAdminUnlocked` in `src/App.tsx`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Write with `photoURL: "javascript:alert(1)"` hits `/users/{userId}` | Evaluated by `isValidUserProfile` -> `isSafeHttpsUrl` |
| 2 | `val.matches('^https://.*')` fails (`val != ''`) | Firestore returns `PERMISSION_DENIED` |
| 3 | Page reload after setting `sessionStorage` admin key | `App.tsx` initializes `isAdminUnlocked` to `false` in memory |

#### Conclusion
**Fix Verified** - Non-HTTPS avatar URLs are blocked at both Firestore and React layers, and admin unlock state cannot be forged across reloads via `sessionStorage`.
