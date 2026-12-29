# Connect HireFlow to Supabase

There are **two independent persistence modes**, not a shared data model. In the hosted site, React connects via Supabase Auth, PostgREST and Realtime to the six prefixed `hf_*` tables. In Java API mode, Spring Boot connects via JDBC to its own private `hireflow_java` schema in Supabase PostgreSQL. They intentionally do not share accounts or records yet: unifying Supabase Auth/JWT with the Java API is a future step.

## Hosted site: realtime mode

1. The hosted Site is already configured with the dedicated HireFlow project in Mumbai. The following steps describe setting up a different project from scratch.
2. Open **SQL Editor**, create a query, paste the full contents of `migrations/20261226092824_hireflow_realtime.sql` and run it once. Use a project where the six `hf_*` names and functions are unused. Review the SQL first. This transaction creates the tables, indexes, Auth signup trigger, RLS policies, guarded stage change and interview RPCs, and adds tables to the Realtime publication. Also apply the second migration, 20261226092924_hireflow_foreign_key_indexes.sql. No seed records are added to the dedicated new project.
3. In Project Settings, locate the project URL and public **publishable** (or legacy **anon**) API key. Never use a service-role/secret key in browser code.
4. Under Authentication, URL Configuration, allow your HireFlow origin and local development origin as redirect URLs for email confirmation. Signups may require confirmation depending on project settings.
5. The hosted Site already includes public configuration. To target a different project, set these public Vite variables before building:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_PUBLIC_KEY
   VITE_DEMO=true
   ```
   The valid Supabase config takes precedence over demo mode. The hosted build has a browser-safe public publishable key in src/hosted-config.js; no secret or service-role key is stored.
6. Register a candidate and confirm their email. The trigger creates a profile with CANDIDATE role. Sign in with their credentials.
7. To create a recruiter account, register and confirm a second user. Verify the user is authorized to recruit for the required company, then in SQL Editor run the following **with the correct user UUID obtained from Authentication → Users**. This is an administrator-only step.
   ```sql
   update public.hf_profiles
   set role = 'RECRUITER', company = 'Your Organization'
   where id = 'REPLACE_WITH_CONFIRMED_AUTH_USER_UUID';
   ```
   Do not allow users to self-promote; signup metadata is deliberately ignored for role changes.
8. Sign in as recruiter and publish a job. Sign in as a candidate in a separate browser/session, apply to the job, and check that the recruiter's applications refresh when the Realtime subscription is live. Move the application to Under Review and verify the candidate's application state changes. The header says Live sync only after subscription confirms. On reconnect or focus, manually refresh the workspace if missed updates remain.
9. New records are real project data. Test only with fictional profiles and do not enter real applicants until you have reviewed security, privacy, retention and authorization.

### Security boundaries

- All live tables have RLS. Recruiters can read applications for jobs they own, candidates can read their own applications, and profiles are visible only to their owner.
- Public API keys are expected to be exposed on a browser. The secret/service-role key bypasses RLS and must stay server-side.
- Candidate applications and stage changes use checked RPCs. Interview creation is also a transaction: recruiter authorization, transition and same-time conflict are enforced inside Postgres.
- Recruiter onboarding is administrative; identity/company ownership verification is outside this MVP.
- Supabase Realtime Postgres Changes enforce the readable-row policies; clients refresh only their own authorized board. No entire-table anonymous access or service tokens are used.
- There is no automatic background sync of the fictional browser demo into Supabase.

## Java backend: using Supabase PostgreSQL

In Supabase, use the database connection info for **session pooler** (or direct database connection if IPv6 and your network support it). The private schema avoids exposing the Spring Boot app's user/password-hash tables through the default public Data API. Do not add `hireflow_java` to the project's exposed schemas. In SQL Editor provision the private schema:

```sql
create schema if not exists hireflow_java;
revoke all on schema hireflow_java from public, anon, authenticated;
```

Use a dedicated database role with privileges on this schema where possible. In PowerShell, set your actual host, database user and password privately in your shell:

```powershell
$env:SPRING_PROFILES_ACTIVE="supabase"
$env:DB_URL="jdbc:postgresql://YOUR_POOLER_HOST:5432/postgres?sslmode=require&currentSchema=hireflow_java"
$env:DB_USER="YOUR_POOLER_USERNAME"
$env:DB_PASSWORD="YOUR_DATABASE_PASSWORD"
$env:DEMO_DATA="false"
cd backend
mvn spring-boot:run
```

Run `npm ci` and `npm run dev` from a separate terminal without any VITE_SUPABASE_* variables or VITE_DEMO=true. The frontend uses the Spring Boot REST API, and Flyway migrates the private schema. Local seed and independent Java accounts are covered in the root README; only enable demo seeding for a non-production database. The Java adapter does not subscribe to the browser's hf_* Realtime publication and does not implement Supabase Auth JWT validation.

## Official documentation

- https://supabase.com/docs/guides/realtime/postgres-changes
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/connecting-to-postgres
- https://supabase.com/docs/reference/javascript/auth-signup

## Verification and limitations

Both React bundles compile successfully. The SQL migration also passes the included local PostgreSQL integration test: safe signup role, blocked role escalation, recruiter permissions, candidate application submission, duplicate prevention, isolated application/interview rows, guarded stage transitions, scheduling and saved jobs. Run npm test from the repository root. This uses PGlite with a simulated Supabase Auth context (not a live Supabase service). A hosted Supabase project must be connected and the SQL applied before Realtime WebSocket delivery can be exercised end-to-end. The included SQL is intended for Supabase PostgreSQL (not the Java H2 database). Review policies and validate with two separate accounts before accepting real data. The initial Java backend has not been compiled/tested here because Maven dependencies were inaccessible.
