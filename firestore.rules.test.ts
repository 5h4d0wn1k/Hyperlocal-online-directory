import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8')) as {
  firestore: Record<string, { schema: { $ref: string } }>;
};

test('firestore.rules enforces global default-deny catch-all and rules_version 2', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has an explicit match block in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 13);
  for (const path of paths) {
    const collectionName = path.split('/')[1];
    assert.ok(
      rules.includes(`match /${collectionName}/`),
      `Missing match block for collection /${collectionName}/`,
    );
  }
});

test('Dirty Dozen security gates exist in firestore.rules', () => {
  // 1. Email verified check prevents spoofing
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  // 2. Bootstrapped super owner email
  assert.match(rules, /nikhilnagpure203@gmail\.com/);
  // 3. ID poisoning regex guard
  assert.match(rules, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  // 4. Temporal integrity check
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  // 5. PII isolation on users (no blanket isSignedIn read)
  assert.doesNotMatch(rules, /allow read:\s*if isSignedIn\(\);/);
  // 6. Strict key allowlist hasOnly on validation blueprints
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  // 7. Action-based update key gating
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  // 8. Admin-only search logs read/list
  assert.match(rules, /match \/search_logs\/\{logId\}[\s\S]*allow list: if isSubAdmin\(\);/);
  // 9. Owner-only license keys
  assert.match(rules, /match \/license_keys\/\{keyId\}[\s\S]*allow create: if isValidId\(keyId\)\s*&& isOwnerRole\(\)/);
  // 10. PII isolation for home service bookings and Sulekha quote requests
  assert.match(
    rules,
    /match \/service_bookings\/\{bookingId\}[\s\S]*allow get: if isValidId\(bookingId\) && \(isOwner\(existing\(\)\.ownerId\) \|\| isSubAdmin\(\)\);/,
  );
  assert.match(
    rules,
    /match \/quote_requests\/\{quoteId\}[\s\S]*allow get: if isValidId\(quoteId\) && \(isOwner\(existing\(\)\.ownerId\) \|\| isSubAdmin\(\)\);/,
  );
});
