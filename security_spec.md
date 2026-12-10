# Security Specification — BazaarGrid Online Directory

## Data Invariants
1. **Role & Privilege Isolation**: No customer can self-assign `super_owner`, `owner`, `admin`, or `sub_admin` during profile creation or update. Only the bootstrapped Super Owner (`nikhilnagpure203@gmail.com`, verified email) or an existing elevated role document in `/users/{uid}` may elevate roles or write to admin-only collections (`license_keys`, `white_labels`, `platform_config`).
2. **PII Isolation**: `/users/{userId}`, `/kyc_requests/{kycId}`, and `/reminders/{reminderId}` are strictly restricted to the owning user (`uid == request.auth.uid`) or verified Admin+ roles. No blanket `isSignedIn()` reads on PII collections.
3. **Owner Integrity & Immutability**: On `/businesses/{id}`, `/jobs/{id}`, `/properties/{id}`, `/reminders/{id}`, and `/kyc_requests/{id}`, `ownerId` must match `request.auth.uid` on create and remain immutable on update.
4. **Tier & Verification Protection**: Customers cannot self-verify (`verified: true`) or self-upgrade `tier` to `Super Premium` on `/businesses` or `/properties` without Admin approval.
5. **Strict Key Allowlists & Size Bounds**: Every document write validates `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, bounded string lengths, bounded array lengths (`<= 12`), valid ID regex (`^[a-zA-Z0-9_\-]+$`), and server timestamp equality (`request.time`).
6. **Admin-Only Search & Audit Logs**: Search logs (`/search_logs`) allow bounded keyword creation, while `read`/`list` is strictly restricted to Admin+ roles.
7. **Booking & Quote PII Isolation**: `/service_bookings/{bookingId}` and `/quote_requests/{quoteId}` contain customer phone numbers and addresses, so `get`/`list` are strictly restricted to the owning user (`ownerId == request.auth.uid`) or verified SubAdmin+ roles. Customers may only cancel their own bookings/quotes; technician assignment and fulfillment transitions require SubAdmin+.

## Dirty Dozen Adversarial Payloads
1. Self-Admin Escalation on `/users/{uid}` (`role: "super_owner"`).
2. Shadow Field Injection on `/businesses/{id}` (`isFeaturedHack: true`).
3. Self-Verification Fraud on `/businesses/{id}` (`verified: true`, `tier: "Super Premium"`).
4. Owner Hijack (`ownerId: "other_user"`).
5. Email Spoofing (`email_verified: false` with admin email).
6. PII Blanket Read on `/users/other_uid`, `/service_bookings/other_id`, or `/quote_requests/other_id`.
7. ID Poisoning (`../admin` or 200-char ID).
8. Oversized string/array Denial-of-Wallet (`details.length > 2000`, `services.length > 12`).
9. Client Timestamp Forgery (`createdAt != request.time`).
10. License Key Forgery by non-owner in `/license_keys/{id}`.
11. Terminal KYC Tampering (`status` mutated by customer).
12. Unauthorized Search Log Scraping (`list /search_logs` by customer).
