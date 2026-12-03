# Security Specification — Test Anxiety Questionnaire

## 1. Data Invariants
1. A `Submission` document MUST contain exact keys `['studentName', 'gender', 'answers', 'openFeedback', 'createdAt']` — no extra ghost fields.
2. `studentName` MUST be a non-empty string with length `1..120`.
3. `gender` MUST be strictly `'ذكر'` or `'أنثى'`.
4. `answers` MUST be a map containing exact keys `'1'` through `'10'`, each equal to `'دائماً'`, `'أحياناً'`, or `'نادراً'`.
5. `openFeedback` MUST be a string with length `<= 1500`.
6. `createdAt` MUST equal `request.time` on creation (`serverTimestamp()`).
7. Students may `create` submissions without signing in, but may NEVER `read`, `list`, `update`, or `delete` submissions (PII protection).
8. Only the verified admin (`manalnoeman22@gmail.com` with `email_verified == true`) may `get`, `list`, or `delete` submissions.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `list` on `/submissions` -> PERMISSION_DENIED
2. Unauthenticated `get` on `/submissions/sub1` -> PERMISSION_DENIED
3. Signed-in non-admin (`other@example.com`) `list` on `/submissions` -> PERMISSION_DENIED
4. Admin with unverified email (`email_verified: false`) `list` on `/submissions` -> PERMISSION_DENIED
5. Shadow field on create (`{ ..., isAdmin: true }`) -> PERMISSION_DENIED
6. Missing answer key (`answers` missing `'10'`) -> PERMISSION_DENIED
7. Invalid answer value (`answers['1'] = 'كثيراً'`) -> PERMISSION_DENIED
8. Oversized `studentName` (> 120 chars) -> PERMISSION_DENIED
9. Oversized `openFeedback` (> 1500 chars) -> PERMISSION_DENIED
10. Spoofed client timestamp (`createdAt` != `request.time`) -> PERMISSION_DENIED
11. Invalid document ID (`id` containing invalid chars or > 128 chars) -> PERMISSION_DENIED
12. Unauthorized `update` on an existing `/submissions/{id}` -> PERMISSION_DENIED
