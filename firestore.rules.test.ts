/**
 * Phase 0 Payload-First Security Test Specification
 * Verifies that all "Dirty Dozen" adversarial payloads return PERMISSION_DENIED
 * when evaluated against firestore.rules using @firebase/rules-unit-testing.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    name: '01. Unauthenticated read on user save is denied',
    auth: null,
    op: 'get',
    path: 'users/userA/saves/main',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Cross-user PII read on /users/userA by userB is denied',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    op: 'get',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Cross-user write on /users/userA/saves/main by userB is denied',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    op: 'set',
    path: 'users/userA/saves/main',
    payload: { ownerId: 'userB', coins: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Unverified email account cannot write profile',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: false },
    op: 'set',
    path: 'users/userA',
    payload: { uid: 'userA', email: 'a@example.com', displayName: 'Hero', photoURL: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Listing /users collection is strictly denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'list',
    path: 'users',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Shadow ghost field (isAdmin: true) on UserProfile create is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'set',
    path: 'users/userA',
    payload: { uid: 'userA', email: 'a@example.com', displayName: 'Hero', photoURL: '', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Identity spoofing (ownerId != auth.uid) on PlayerSave create is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'set',
    path: 'users/userA/saves/main',
    payload: { ownerId: 'userB', coins: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Orphaned save creation without existing /users/userA parent is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'set',
    path: 'users/userA/saves/main',
    payload: { ownerId: 'userA', coins: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Document ID poisoning (invalid characters / >128 chars) is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'set',
    path: 'users/userA/saves/bad$id!',
    payload: { ownerId: 'userA', coins: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Mutating immutable createdAt or ownerId on update is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'update',
    path: 'users/userA/saves/main',
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Forged client timestamp (updatedAt != request.time) is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'update',
    path: 'users/userA/saves/main',
    payload: { coins: 100, updatedAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Negative coins or oversized darkCosmetics array is denied',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    op: 'update',
    path: 'users/userA/saves/main',
    payload: { coins: -500 },
    expected: 'PERMISSION_DENIED',
  },
] as const;
