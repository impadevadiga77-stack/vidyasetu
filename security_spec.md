# VidyaSetu AI Firestore Security Specification

## Data Invariants
1. All Firestore access is denied by default via a catch-all deny rule.
2. User account PII (`/users/{userId}`) is strictly readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or a verified admin.
3. Users cannot self-assign `role: "teacher"` or write to `/admins/{adminId}` during creation or update.
4. Every student profile (`/users/{userId}/profiles/{profileId}`) requires an existing parent `/users/{userId}` document, matching `ownerId == request.auth.uid`, strict key allowlists, string length bounds, and bounded array lengths.
5. Every learning session (`/users/{userId}/profiles/{profileId}/sessions/{sessionId}`) requires an existing parent profile document, is strictly immutable after creation (no client update/delete), and binds `createdAt == request.time`.
6. Every teacher policy (`/users/{userId}/teacherPolicies/{policyId}`) validates its referenced profile exists under `/users/{userId}/profiles/{policyId}`, enforces `maxDifficulty` in `1..3`, and enforces `updatedAt == request.time`.
7. All document IDs (`userId`, `profileId`, `sessionId`, `policyId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/user1` with `auth = null`.
2. **Cross-User PII Read**: `GET /users/user2` authenticated as `user1`.
3. **Self-Assigned Teacher Privilege**: `CREATE /users/user1` with `{ role: "teacher", ... }` by non-admin.
4. **Shadow Field Injection**: `CREATE /users/user1/profiles/p1` with extra ghost field `isAdmin: true`.
5. **Owner Spoofing**: `CREATE /users/user1/profiles/p1` with `ownerId: "user2"`.
6. **Unverified Email Spoof**: `CREATE /users/user1` with `email: "vighnesh1701@gmail.com"` and `email_verified: false`.
7. **ID Poisoning**: `CREATE /users/user1/profiles/<200-char-junk-id>` exceeding 128 chars or containing invalid symbols.
8. **Unbounded Array Exhaustion**: `UPDATE /users/user1/profiles/p1` with `misconceptions` list of 35 items (`> 30`).
9. **Client Timestamp Forgery**: `CREATE /users/user1/profiles/p1` with backdated `createdAt != request.time`.
10. **Immutable Field Mutation**: `UPDATE /users/user1/profiles/p1` modifying `ownerId` or `createdAt`.
11. **Session Tampering**: `UPDATE /users/user1/profiles/p1/sessions/s1` attempting to alter recorded assessment `accuracy`.
12. **Blanket Collection Scraping**: `LIST /users` by any non-admin user.
