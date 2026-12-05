import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules starts with rules_version 2 and default deny catch-all', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has an explicit match block', () => {
  const expectedMatches = [
    'match /admins/{adminId}',
    'match /users/{userId}',
    'match /profiles/{profileId}',
    'match /sessions/{sessionId}',
    'match /teacherPolicies/{policyId}',
  ];
  for (const m of expectedMatches) {
    assert.ok(rulesText.includes(m), `Missing rule block for ${m}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, 5);
});

test('Dirty Dozen security invariants are enforced in firestore.rules', () => {
  // 1 & 6. Verified email check prevents spoofing and unauthenticated access
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  // 2. PII isolation on /users/{userId}
  assert.ok(rulesText.includes('allow get: if isValidId(userId) && (isOwner(userId) || isAdmin());'));
  // 3. Prevents self-assigned teacher role
  assert.ok(rulesText.includes("incoming().role == 'student' || isAdmin()"));
  // 4. Shadow field prevention via hasOnly + hasAll
  assert.ok(rulesText.includes('data.keys().hasAll(') && rulesText.includes('data.keys().hasOnly('));
  // 5. Owner spoofing guard
  assert.ok(rulesText.includes('incoming().ownerId == request.auth.uid'));
  // 7. ID poisoning regex & length guard
  assert.ok(rulesText.includes("id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  // 8. Bounded array checks
  assert.ok(rulesText.includes('isBoundedStringList(data.misconceptions, 30)'));
  // 9. Server timestamp enforcement
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  // 10. Immutable owner/createdAt on update
  assert.ok(rulesText.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rulesText.includes('incoming().createdAt == existing().createdAt'));
  // 11. Immutable session logs
  assert.ok(rulesText.includes('allow update: if false;'));
  // 12. No blanket allow list: if isSignedIn()
  assert.doesNotMatch(rulesText, /allow list:\s*if\s+isSignedIn\(\);/);
});
