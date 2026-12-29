# HireFlow shared Supabase setup

Project: HireFlow (zzuxkvsmwzpkdvkhzdnk), Mumbai.
All three SQL migrations have been applied to HireFlow, and the private PDF-only 5 MiB bucket has been verified. Do not reapply the migrations manually. The steps below document how to preview and apply future changes.

## 1. Link the CLI, on your own computer
Open PowerShell in the extracted project source.
```powershell
npm ci
npx supabase login
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
```
If your CLI prompts for your database password, type it privately in that terminal, not in chat.
The CLI is pinned to 3.8.0. Its login may open your browser. The connected MCP connector already has access; the optional plugin repository install was unsuccessful.

## 2. Preview the proposed hosted changes
```powershell
npx supabase db push --dry-run --remote --skip-vault
npx supabase config diff
```
Review the SQL migration listed and the exact config diff. Pause for approval if anything differs.
Never run db pull on this project without approval; the earlier migrations are already tracked.
The migration adds four private Storage policies, not new public data tables or seed records.
Config declares the private PDF-only 5 MiB bucket, email verification, an 8-character minimum password, no anonymous sign-ins, and exact redirect URLs.
After separate approval only:
```powershell
npx supabase db push --yes --remote --skip-vault
npx supabase config push --yes
```
Confirm the bucket is private and the allowed MIME type and size match configuration.
If the CLI's config push does not manage bucket creation, stop and request approval for the alternate bucket setup.
No Edge Functions are defined, so do not deploy functions.

## 3. Run the shared Java full-stack version
Copy .env.example to .env.local if it does not already exist, then edit that file yourself. It is ignored by Git. Put the project URL, its **public** publishable key, and VITE_HIREFLOW_JAVA_API=true in the frontend environment. For example:
```dotenv
VITE_SUPABASE_URL=https://zzuxkvsmwzpkdvkhzdnk.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
VITE_HIREFLOW_JAVA_API=true
VITE_DEMO=false
```
Run these in a separate PowerShell window with Java 21 and Maven installed:
```powershell
$env:SPRING_PROFILES_ACTIVE="supabase-auth"
$env:SUPABASE_URL="https://zzuxkvsmwzpkdvkhzdnk.supabase.co"
$env:SUPABASE_PUBLISHABLE_KEY="YOUR_PUBLIC_PUBLISHABLE_KEY"
$env:SUPABASE_JWKS_URL="https://zzuxkvsmwzpkdvkhzdnk.supabase.co/auth/v1/.well-known/jwks.json"
cd backend
mvn spring-boot:run
```
In another terminal from the root run `npm run dev` and open http://localhost:5173.
No service role key, database password, or separate Java database is needed for this profile.

React signs in with Supabase Auth and sends the user's bearer JWT with requests to Java.
Java verifies issuer, audience, expiry, subject and allowed signature algorithms using the project JWKS, then calls the same Supabase Data API with that user's token. The existing database RLS and guarded RPCs still enforce candidate/recruiter access. Auth, Realtime and file transfers remain browser-to-Supabase. The Vite proxy routes API calls to localhost:8080. A separately deployed Java backend and reverse proxy are required for public Java mode; the current static Site can continue using its existing direct Supabase mode. Do not send tokens to a third-party API host.

Set VITE_HIREFLOW_JAVA_API=false for direct React/Supabase mode. For the original H2 and Java-session demo, remove the live Vite variables, unset the new Spring profile, and use the original setup in README.md.

## 4. Resume workflow (after hosted approval and deployment)
Sign up as a candidate, verify email, sign in and apply to a published job. In My applications, open an application and select a PDF (at most 5 MiB). The file is privately stored at candidate UUID/application ID/resume.pdf. The owning recruiter can download it from the application detail panel until the application is withdrawn. The candidate can remove the file even after terminal stages; uploads and replacements stop at Hired, Rejected or Withdrawn.
No public file URL, passwords, service key or shared recruiter credentials are used. Download is a protected blob, not embedded content. Files are PDF-only by declared MIME and client checks; there is no malware scanner or server-side parsing, so do not use actual applicant data before production review. Administrative file retention and account-deletion cleanup are still needed.

## 5. Verify
```powershell
npm test
npm run build
cd backend
mvn test
```
The local SQL simulator tests authorization and storage policies, not actual object transfers.
Use confirmed candidate and owner-approved recruiter accounts in two different sessions for end-to-end login, publish, apply, Realtime stage changes, upload, download, withdrawal and denial of cross-user access. Never publish real private resumes in a portfolio demonstration.

## Version 5 staged rollout

Pending approval: `supabase/migrations/20261226104310_hireflow_application_questions.sql`.

This migration adds five text columns to the existing applications table and a new restricted RPC for submitting the complete questionnaire. The prior applications, job data, storage policies and auth settings stay in place. Existing applications remain compatible. The prior application RPC is retained so the live V4 frontend can still apply during the database-first rollout.

In the extracted V5 directory, in PowerShell:

```powershell
npm ci
npm test
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
npx supabase db push --dry-run --remote --skip-vault
```

Use your existing Supabase CLI login, or run `npx supabase login` if prompted. Do not paste any secret in chat. The dry run should show only `20261226104310_hireflow_application_questions.sql` if the three earlier migrations are present. Stop if it lists anything unexpected. Share the dry-run output and obtain separate approval before pushing.

After explicit approval, apply the migration first and then deploy the V5 frontend. Do not change the existing auth or storage configuration. A Spring Boot gateway deployment should use the version of the Java controller in this package.

After deployment, validate with authorized test applicant and recruiter accounts: submit answers and a sample PDF; review answers and page/zoom/fullscreen controls from the recruiter panel; verify unrelated users cannot view either; check an older application; test invalid answers and invalid file types; test failed upload retry. Avoid live candidate material during testing.

To run the existing local demo without touching the hosted project:

```powershell
$env:VITE_DEMO="true"
npm run dev
```

To run against your hosted project after migration, configure the public values in the local environment per `.env.example`. To exercise the shared Java/Supabase backend, also enable `VITE_HIREFLOW_JAVA_API=true` and start Spring Boot using the `supabase-auth` profile. Run `mvn test` under backend before use.

## Version 6 staged rollout

The V5 migration has been applied. The next migration is `20261226142934_hireflow_profiles_verification.sql`. It adds extended profile columns, an RLS-protected verification request table, guarded review RPCs and a private reviewer allowlist. Existing candidate and recruiter accounts and applications remain intact. It also adds policies for two new private Storage buckets, declared in config.jsonc:

| Bucket | Maximum size | MIME |
|---|---:|---|
| hireflow-avatars | 2 MiB | image/jpeg |
| hireflow-verification | 5 MiB | image/jpeg |

The existing resume bucket, auth settings and redirect URLs are unchanged. Profile photos are readable by the owner only. Employee ID images are readable by their owner and designated reviewers only while the request is pending. No public proof URL, direct status edit, or self-approval is allowed.

**First preview, then request approval.** From the extracted V6 source folder:

```powershell
npm ci
npm test
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
npx supabase db push --dry-run --remote --skip-vault
npx supabase config diff
```

Expect only the V6 migration in the database dry run and the two new bucket declarations in the config diff, along with pre-existing remote-only settings. Stop if unexpected migrations or setting updates appear. Do not sync unrelated remote-only defaults. Share the outputs before any hosted changes. After separate explicit approval:

```powershell
npx supabase db push --yes --remote --skip-vault
npx supabase config push --yes
```

Then confirm both buckets exist, are private, and have the stated size and MIME restrictions. If config push does not create the buckets, stop and seek approval for an alternative. Verify the schema, grants and RLS before deploying the website. No Edge Functions need deployment.

The reviewer allowlist is empty initially. Choose a separate trusted reviewer who has an existing confirmed HireFlow user account, confirm their user UUID in Supabase Authentication > Users, and obtain approval before running the owner-only SQL example in `supabase/admin-bootstrap.sql.example`. Do not grant a reviewer permission from the frontend or user metadata. Recruiters cannot review their own requests even if allowlisted.

Test with separate fictional applicant, recruiter and reviewer accounts: save profile without company email; upload/replace/remove a fictional profile photo; request review using a mock redacted company ID; ensure the recruiter cannot approve themselves or alter status; inspect the image as reviewer, reject/approve and check the candidate job badge; verify another user cannot access proof or personal profile fields; change verified company information and check badge removal; withdraw pending request; remove proof after review. Test a text-based PDF and a scanned PDF via Resume Match. The candidate's resume matching text stays local. The score is skill coverage only, not a recruitment recommendation.

Proof collection safeguards: collect only redacted company-issued badges, no government IDs or unnecessary personal identifiers; show a privacy notice; do not use real documents in a portfolio demo. The owner can delete proof after review or withdrawal. The reviewer loses file access after the decision. Each recruiter has one current request record, not a complete review history. Superseded proof cleanup is best-effort, and interrupted uploads may leave orphan objects. Before production use, adopt a short retention policy and implement scheduled cleanup (including orphan and account-deletion cleanup), admin audit logging, notice/consent, and an operational security review. No malware scanning or third-party verification is included.

To preview locally without contacting the hosted Supabase project:

```powershell
$env:VITE_DEMO="true"
npm run dev
```

To run the connected Java gateway, follow the shared Java instructions above and use the V6 backend sources; run `mvn test` on your computer. The direct hosted frontend does not use a public Java server.

## Version 7 staged rollout: recruiter portal and advanced interviews

The only new migration is `20261226151437_hireflow_recruiter_onboarding_interviews.sql`. It adds the protected recruiter-request flag, email-confirmed review and promotion, verified job publishing, additional interview scheduling fields and protected RPCs, conflict detection and private recruiter feedback. Existing users/applications/records are preserved. Existing interviews get default duration 30 minutes, UTC, round 1 and unspecified mode. The previous private resume, avatar and verification buckets are reused. No authorization or storage config changes, no Edge Functions, no separate service key.

Before any hosted modification, extract this package and run:

```powershell
npm ci
npm test
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
npx supabase db push --dry-run --remote --skip-vault
npx supabase config diff
```

Expect only the V7 migration. Config diff should have zero declared updates (previous remote-only settings can be left unchanged). Stop if there are unexpected items. Send the dry-run and config outputs for review and obtain separate explicit hosted deployment approval. Then:

```powershell
npx supabase db push --yes --remote --skip-vault
```

Only after successful database migration and verification should the frontend be deployed; no config push is required for this version. For a separate Java gateway, test the updated controller using `mvn test` and deploy it with the existing authenticated Supabase configuration. Do not use secret service keys in the frontend.

The existing owner-managed reviewer allowlist is required. If empty, provision a separate trusted reviewer with a confirmed user account using the example in `supabase/admin-bootstrap.sql.example`, only after authorizing that account. A recruiter cannot approve their own request. Applicants pending verification cannot access the recruitment workspace or post jobs. Review employee badge screenshots manually; no automatic identity verification or government IDs. Updating verified company details requires another review before publishing new jobs. Previously published jobs remain available, but their verified badge is removed when verification is invalidated.

After deployment test with fictional approved test accounts and mock employee badges: verify confirmation, company email optional, rejection/resubmission and approved role, recruiter/candidate portal separation, access to only authorized resumes and proof; schedule a future interview and confirm candidate display; try overlapping intervals across jobs and recruiters; reschedule and cancel; check status/feedback ownership and that candidates cannot read private feedback. Check portrait and landscape phone widths, tablet and desktop. The simulator tests run in an embedded PostgreSQL-compatible database, not the hosted Supabase services; separately verify actual Auth, Storage, Realtime and concurrent scheduling under staging/authorized test accounts. External calendar, video hosting and email/SMS reminders are not included.

Local preview (no real data or hosted writes):

```powershell
$env:VITE_DEMO="true"
npm run dev
```
