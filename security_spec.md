# Zero Day Hub — Phase 1 Security Specification

## 1. Core Data Invariants

1. **Default-Deny Catch-All**: No collection or subcollection is readable or writable unless explicitly matched.
2. **PII Isolation**: User profiles (`/users/{userId}`) contain email and phone PII. Single-document reads are restricted strictly to the profile owner or an Administrator; collection listing is restricted strictly to Administrators.
3. **Zero Self-Role Escalation**: New public registrations may only create `/users/{uid}` with `role == "student"` (except the verified bootstrapped project owner email). Users can never modify `role`, `uid`, or `createdAt` on their own document. Only an Administrator can modify another user's `role`, and even an Administrator cannot mutate their own `role`.
4. **Draft Content Isolation**: Public `get` and `list` queries on `courses`, `projects`, `products`, `events`, and `announcements` are strictly restricted to documents where `resource.data.status == "published"`.
5. **Least-Privilege Operational Roles**:
   - `instructor`: Can read and update only `courses` where `request.auth.uid in resource.data.instructorIds`, and cannot change `status`, `instructorIds`, `createdBy`, or delete courses.
   - `staff`: Can read/create/update operational drafts in `projects`, `products`, `events` (without publishing), read/update `contact_inquiries` status, and read/update `status` on `staff_tasks` assigned to `request.auth.uid`.
   - `founder`: Can create, edit, publish, unpublish, and delete global content collections, assign `staff_tasks`, review `contact_inquiries`, and read `audit_logs`, but cannot modify user roles.
   - `admin`: Holds all founder permissions plus user directory listing and role assignment for other users.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on every update. `audit_logs` are strictly append-only (`update` and `delete` always denied).
7. **Terminal State Locking**: Once a `staff_tasks` document reaches `status == "completed"`, non-admin accounts cannot revert or modify it.

## 2. Adversarial "Dirty Dozen" Payloads (Expected Result: `PERMISSION_DENIED`)

1. **Self-Role Escalation on Registration** (`CREATE /users/u_attacker`):
   `{ "uid": "u_attacker", "displayName": "Mallory", "role": "admin", "createdAt": "<request.time>", "updatedAt": "<request.time>" }`
2. **Self-Role Escalation on Profile Update** (`UPDATE /users/u_student`):
   `{ "role": "founder", "updatedAt": "<request.time>" }`
3. **Shadow Field Injection** (`UPDATE /users/u_student`):
   `{ "displayName": "Valid", "isVerifiedAdmin": true, "updatedAt": "<request.time>" }`
4. **Email Spoofing Attack** (`GET /users` with unverified token `email: "ashwinsivasamy08@gmail.com"`, `email_verified: false`):
   Must be denied because `request.auth.token.email_verified == true` is mandatory.
5. **PII Cross-User Read** (`GET /users/u_victim` authenticated as `u_student`):
   Must be denied because caller is neither owner nor verified admin.
6. **Student Publishing Course** (`CREATE /courses/crs_fake` authenticated as `student`):
   `{ "id": "crs_fake", "title": "Fake Course", "slug": "fake-course", "description": "Unauthorized publish attempt", "category": "Cybersecurity", "level": "Beginner", "duration": "2 Weeks", "status": "published", "createdBy": "u_student", "createdAt": "<request.time>", "updatedAt": "<request.time>" }`
7. **Unauthenticated Draft Scraping** (`LIST /courses` without `where('status', '==', 'published')`):
   Must be denied because `allow list` checks `resource.data.status == 'published'` for unauthenticated/student callers.
8. **ID Poisoning / Resource Exhaustion** (`CREATE /contact_inquiries/<200-char-junk-id>`):
   Must be denied by `isValidId(inquiryId)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).
9. **XSS Scheme Injection in Media URL** (`CREATE /projects/prj_xss` by founder):
   `{ ..., "imageUrl": "javascript:alert(document.cookie)", ... }` — denied by `isSafeUrl()`.
10. **Instructor Cross-Course Tampering** (`UPDATE /courses/crs_other` by instructor not in `existing().instructorIds`):
    Must be denied.
11. **Completed Task Tampering** (`UPDATE /staff_tasks/tsk_done` by assigned staff when `existing().status == "completed"`):
    `{ "status": "open", "updatedAt": "<request.time>" }` — denied by terminal state lock.
12. **Audit Log Deletion / Tampering** (`DELETE /audit_logs/log_1` or `UPDATE /audit_logs/log_1` even by Admin):
    Must be denied (`allow update, delete: if false;`).
