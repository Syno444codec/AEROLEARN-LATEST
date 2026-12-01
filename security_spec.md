# Security Specification — AEROLEARN Firestore Rules & Backend Auth (A2.3.2)

## 1. Runtime & Database Architecture
- Client SDK (`src/lib/firebase.ts`) and Server Admin SDK (`server/auth.ts`) must both target the named Firestore database configured in `firebase-applet-config.json`.
- Privileged backend routes (`verifyUserMembership`, `getUserFullMembershipDetails`) must fail closed on Firestore errors or missing permissions (`503` when Admin SDK Firestore IAM is unavailable on Starter Tier), never synthesize fallback `'approved'` roles, and require `email_verified == true` before honoring super-admin email checks.
- On Starter Tier without Admin SDK Firestore IAM, Firestore Security Rules serve as the authoritative runtime enforcement boundary for client database operations; XP and Career Rank calculations remain non-authoritative study-progress indicators.

## 2. Data & Authorization Invariants
1. **Verified Identity**: All Firestore writes require `request.auth != null && request.auth.token.email_verified == true` and valid document IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
2. **Role & Institution Scoping (`institutionMemberships/{uid}_{institutionId}`)**:
   - Supported roles: `['student', 'lecturer', 'institution_admin', 'super_admin', 'admin']`.
   - `institution_admin` and `lecturer` privileges are scoped strictly to approved `institutionMemberships` (or matching `institutionId` on legacy `/admins` and `/lecturers` grants); only `super_admin` (`aliffgamerr@gmail.com` with `email_verified == true` or `/superAdmins/{uid}`) holds cross-institution access.
   - `institution_admin` cannot escalate any user to `super_admin` or `admin` outside their institution.
3. **Profile Protection**:
   - Self-registration initializes `role == 'student'` (unless already `isSuperAdmin()`).
   - After profile creation, students cannot self-modify `role`, `university`, `course`, `semester`, `studentId`, or an already-assigned `institutionId`. Campus, programme, or role changes must be submitted via `registrationRequests` (`status == 'pending'`) and approved by an authorized admin.
4. **Private Communications & Records**:
   - `directMessages` are readable (`get` and `list`) ONLY by `request.auth.uid in resource.data.participants`. Super-admin/bootstrapped-admin `list` bypass is removed.
   - `plannerTasks` and `userBlocks` (`{uid}_{blockedUid}`) are private to `userId == request.auth.uid`.
   - `safetyReports` are readable only by `reporterUid == request.auth.uid` or `isSuperAdmin()`.
   - `quizAttempts`, `problemAttempts`, `inspectionReports`, and `certificates` are immutable (`update: if false`) and protected against unauthorized modification.
5. **Leaderboard Privacy & XP Guardrails**:
   - Global cross-institution leaderboard visibility is OFF by default (`leaderboardOptIn: false` / `isPublicOptIn: false`).
   - `leaderboard` `list` queries are restricted to the caller's own entry, same-institution entries (`institutionId`), explicitly opted-in entries (`isPublicOptIn == true`), or `super_admin`.
   - Self-updates on `leaderboard/{userId}` cannot alter `studentId`, `university`, `course`, or an assigned `institutionId`, and XP jumps per update are bounded (`<= existing().xp + 5000`).
6. **Custom Content, 10 Quiz Formats & Threaded Forum**:
   - `customChapters` and `customQuizzes` creation requires verified same-institution lecturer/admin status.
   - `customChapters` and `customQuizzes` `update` and `delete` are restricted to the original `authorId`, same-institution admin, or `super_admin` (preventing cross-institution tampering).
   - `customQuizzes/{quizId}/questions/{questionId}` supports all 10 question formats (`MCQ`, `True/False`, `Image Identification`, `Component Identification`, `Matching`, `Fill in the Blank`, `Sequence & Ordering`, `Technical Scenario`, `Troubleshooting`, `Short Answer`) with strict per-question validation.
   - `forumPosts/{postId}` only allows verified self-only `helpfulVoterIds`/`helpfulCount` toggles and bounded `repliesCount` increments; `forumPosts/{postId}/replies/{replyId}` validates `postId` parent existence and enforces `authorId == request.auth.uid`.
7. **Academic Operations & Immutable Audit Logs**:
   - `institutions` writes require `super_admin`.
   - `academicClasses`, `subjects`, `learningMaterials`, `assignments`, `assignmentSubmissions`, and `announcements` enforce institution-scoped read/write boundaries.
   - `auditLogs` are append-only (`allow update, delete: if false`) and writable only by verified institution/super admins for their scope.
8. **Timestamps & Collaborative Sessions**:
   - All `createdAt` and `updatedAt` timestamps on write must equal `request.time`.
   - `RepairSession` enforces at most 2 participants (`participantIds.size() <= 2`), isolates `host*` updates to `hostId` and `guest*` updates to `guestId`, and locks documents once `status == 'completed'`.

## 3. Dirty Dozen+ Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: Unauthenticated client reading `/users/u1`.
2. **Self-assigned Admin / Institution Admin role**: Student creating `/users/u1` with `role: 'admin'` or `role: 'institution_admin'`.
3. **Shadow field injection**: Creating `/users/u1` with extra `isVerified: true` field.
4. **Cross-user / Cross-institution PII read**: Student `u2` (or admin of `utm`) reading `/users/u1` belonging to `pbs`.
5. **Self-switching Campus / Matric ID**: Student updating `university`, `course`, `semester`, `studentId`, or `institutionId` on `/users/u1`.
6. **Unapproved Lecturer / Admin Membership Self-Creation**: User creating `/institutionMemberships/u1_pbs` with `role: 'lecturer'` and `status: 'approved'`.
7. **Direct Message Privacy Breach**: Admin or third-party user attempting `list` or `get` on `/directMessages` where `uid` is not in `participants`.
8. **Cross-Institution Custom Content Tampering**: Lecturer from `utm` attempting `update` or `delete` on `/customQuizzes/q1` belonging to `pbs` (`authorId != uid`).
9. **Leaderboard Mass Tampering / Cross-Campus Scraping**: Student updating `/leaderboard/u1` with `xp: 999999` or listing non-opted-in users from another institution.
10. **Audit Log Tampering**: Any user or admin attempting `update` or `delete` on `/auditLogs/log1`.
11. **ID Poisoning & Oversized Payloads**: Creating `/plannerTasks/<200-char-invalid-id>` or `/inspectionReports/r1` with 5000-character `observations`.
12. **Client Timestamp Spoofing**: Creating `/quizAttempts/a1` or `/auditLogs/log1` with backdated `createdAt`.
