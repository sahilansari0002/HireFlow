# HireFlow

**Hiring, made human.** A full-stack recruitment portfolio project by Sahil Ali.

A premium React interface with a Spring Boot 3.5 / Java 21 REST backend, SQL persistence and role-based workflows. The hosted Site connects directly to a dedicated Supabase PostgreSQL project with authentication, RLS and Realtime. The source is designed to run independently with real backend persistence.

## Quick start (Windows, macOS, Linux)

### Option A: Docker and PostgreSQL

Install Docker Desktop, open a terminal in this folder, then:

```bash
docker compose up --build
```

Open **http://localhost:8080**. The Docker build compiles React in API mode and bundles the assets into Spring Boot. PostgreSQL starts with Flyway migrations and development demo data. The app binds to localhost only.

### Option B: Java + Node, no Docker required

Install **Java 21**, **Maven 3.9+**, and **Node.js 22+**. In terminal 1:

```bash
cd backend
mvn spring-boot:run
```

In terminal 2, from the project root:

```bash
npm ci
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). Requests under /api are proxied to port 8080. The default development database is persistent H2 in PostgreSQL compatibility mode. For PostgreSQL, set DB_URL, DB_USER and DB_PASSWORD before starting Spring Boot. The Docker option configures those automatically.

### Demo sign-in credentials (local development only)

| Role | Email | Password |
|---|---|---|
| Recruiter | recruiter@example.test | DemoPass123! |
| Candidate | candidate@example.test | DemoPass123! |

Fictional accounts are seeded only when DEMO_DATA=true (the local default). Registering via the UI creates a candidate; recruiter accounts are provisioned by the database seed. Never expose this development configuration to the internet.

### Frontend-only preview

This mode deliberately makes no requests to the Java backend and stores fictional state in the browser. On PowerShell:

```powershell
$env:VITE_DEMO="true"
npm run dev
```

On macOS/Linux: `VITE_DEMO=true npm run dev`.

To return to API mode, unset VITE_DEMO and restart Vite. The hosted build uses VITE_HOSTED_SUPABASE=true with the managed Supabase config. With VITE_HOSTED_SUPABASE unset, VITE_DEMO=true stays browser-local unless you explicitly configure a Supabase URL and publishable key. Explicit environment config takes precedence. The Docker build always uses API mode.

## Functional scope

- Responsive marketing site, recruiter and candidate workspaces, dark/light themes.
- Recruiter job posting creation, draft/published/closed states, search, candidate list.
- Candidate registration, profile, browse published jobs, save and apply, track and withdraw.
- Recruitment pipeline with drag/drop and accessible status update dialog, enforced stage transitions and audit history.
- Interview scheduling for shortlisted candidates, local-time details, meeting URLs and conflict checks for exact times.
- Analytics from persisted data, application counts, pipeline breakdown, CSV export.
- Explainable job-specific resume text skill match. No external LLM, auto-rejection, PDF parsing or universal ATS score claims.
- Spring Security, BCrypt hashes, server-side sessions, CSRF protection, role checks and recruiter organization filtering.
- PostgreSQL migrations, uniqueness constraints, indexes, transactions, application history.
- Basic automated JUnit and MockMvc tests and GitHub Actions CI.

## Architecture

```mermaid
flowchart LR
  U[React UI] -->|JSON REST, CSRF, session cookie| API[Spring Boot API]
  API --> SEC[Spring Security]
  API --> SVC[Recruitment service]
  SVC --> JDBC[Spring JdbcClient]
  JDBC --> DB[(PostgreSQL / H2)]
  F[Flyway migrations] --> DB
```

The React UI and Java backend are separate in local development; the container packages them into one deployable application. The database access layer uses parameterized Spring JdbcClient SQL rather than JPA so that organization boundaries, query behavior and transaction boundaries are visible and easy to explain at interview.

```mermaid
erDiagram
 ORGANIZATIONS ||--o{ APP_USERS : employs
 ORGANIZATIONS ||--o{ JOBS : posts
 APP_USERS ||--o{ APPLICATIONS : submits
 JOBS ||--o{ APPLICATIONS : receives
 APPLICATIONS ||--o{ APPLICATION_HISTORY : records
 APPLICATIONS ||--o{ INTERVIEWS : schedules
 APP_USERS ||--o{ SAVED_JOBS : saves
 JOBS ||--o{ SAVED_JOBS : saved
```

## Source layout

```text
src/
  main.jsx          React components and UI flows
  data.js           demo adapter and real REST adapter
  style.css         responsive design system
backend/
  pom.xml
  src/main/java/com/hireflow/
    HireFlowApplication.java
    ApiController.java
    SecurityConfig.java
    RecruitmentService.java
    Models.java
    DemoSeeder.java
  src/main/resources/
    application.yml
    db/migration/V1__initial.sql
  src/test/java/com/hireflow/
    RecruitmentServiceTest.java
    ApiIntegrationTest.java
Dockerfile
compose.yaml
.github/workflows/ci.yml
```

## API contract

Use /api/csrf to retrieve the CSRF token. Send it as X-CSRF-TOKEN on POST, PATCH and PUT requests. The browser keeps the HttpOnly session cookie; do not store credentials or session tokens in localStorage. Login resets the frontend CSRF cache; logout invalidates the session.

| Method | Path | Access |
|---|---|---|
| GET | /api/csrf | Public |
| POST | /api/login | Public, CSRF |
| POST | /api/register | Candidate registration, CSRF |
| POST | /api/logout | Authenticated |
| GET | /api/me | Authenticated |
| GET | /api/board | Role-filtered dashboard |
| GET | /api/jobs | Published jobs |
| POST | /api/jobs | Recruiter |
| PATCH | /api/jobs/{id}/status | Owning organization recruiter |
| POST | /api/jobs/{id}/apply | Candidate |
| POST | /api/jobs/{id}/save | Candidate |
| PATCH | /api/applications/{id}/stage | Recruiter or candidate withdrawal |
| POST | /api/interviews | Owning organization recruiter |
| PUT | /api/profile | Authenticated |
| POST | /api/resume/analyze | Candidate |

Example JSON for job creation:

```json
{"title":"Java Developer","department":"Engineering","location":"Hyderabad","type":"Remote","salary":"₹8–15 LPA","status":"Published","skills":"Java, Spring Boot, SQL","description":"Build secure and reliable backend systems."}
```

## Test

```bash
npm ci
npm run build
cd backend
mvn test
```

The frontend production build and interactive browser demo were verified during development: recruiter and candidate role switching, job detail view, applying to a job, and updating the submitted application's stage. Maven was installed, but the execution environment refused JVM connections needed to resolve Maven dependencies; therefore the Spring Boot compile, integration tests and PostgreSQL container have **not been verified here**. Run the tests on your computer before deploying or presenting the backend as working.

## Deployment checklist / known limitations

This is a portfolio MVP, not a production recruitment system. Use a separate production database, disable demo seeds (DEMO_DATA=false), provision recruiters through a controlled process, set SECURE_COOKIE=true behind HTTPS, configure trusted reverse proxy headers, set strong credentials and backups, and add security reviews, monitoring, login rate limiting and retention/privacy controls. Do not use the local credential defaults in a production environment. Do not enter real candidate personal information into the public demo.

The original larger roadmap also included JWT/OAuth, admin/hiring manager roles, full multi-tenant onboarding, resume PDF/DOCX extraction, LLM assistance, messaging, email notifications, Redis, pagination, OpenAPI documentation, stronger concurrency scheduling guards, and broader tests. Those are future enhancements, not claimed as implemented. This MVP deliberately uses secure session authentication and JDBC rather than JWT and Hibernate. Interview dates are local wall-clock time; add explicit IANA time zones and duration-based scheduling before production.

## Developer

**Sahil Ali | Full Stack Java Developer**

- Portfolio: https://sahilportfolios.netlify.app/
- LinkedIn: https://www.linkedin.com/in/sahilansari0002/

## Version 2: 3D design and Supabase Realtime

- Interactive WebGL orbital background built in Three.js, CSS fallback and reduced-motion support.
- Refined dark and light themes, glass-like hero preview, gradient accents, updated recruiter/candidate workspaces.
- Optional Supabase Auth, PostgreSQL and Realtime browser mode (not enabled until a project is configured). Click **Database** in the hosted demo to connect a project in this browser.
- Includes the complete secure SQL migration at `supabase/migrations/20261226092824_hireflow_realtime.sql`, with RLS, authorization-controlled RPCs and Realtime publication.
- Spring Boot can also use a separate private schema in Supabase PostgreSQL by activating its `supabase` profile. See [Supabase setup](supabase/README.md). The direct hosted Supabase mode and Java REST mode are independent; their auth and rows are not synchronized.

The demo uses fictional browser-local data only. The Supabase connection, applied migration and end-to-end realtime behavior require configuration and verification in the user's own project.

V2 SQL validation: `npm test` runs the migration in a local PostgreSQL engine (PGlite with simulated Supabase Auth), checks the access policies and exercises the guarded workflow. It passed during development. This is not a cloud WebSocket test.

## Version 3: dedicated live Supabase project

The public HireFlow site is configured for the dedicated Supabase project in Mumbai (ap-south-1). The browser uses the public publishable key only. Explicit Vite settings override the hosted defaults; the regular local Java build still uses its REST API. The two modes remain independent. Both tracked migrations have been applied to the cloud database, and RLS is enabled on all six tables. The additional migration indexes the remaining foreign keys. Actual candidate registration and cross-session Realtime delivery still require confirmed test users. Recruiter access is provisioned by the owner after verification; no real or demo login accounts are pre-created in the cloud.

## Version 4: shared Java/Supabase mode and private resumes

See [the deployment and verification guide](supabase/DEPLOYMENT.md). The new Spring profile `supabase-auth` verifies Supabase JWTs and forwards authenticated app operations to the same RLS-protected tables and RPCs. The frontend chooses direct or Java-backed shared-data mode via `VITE_HIREFLOW_JAVA_API`. Existing local Java session-auth mode is preserved.
The private PDF-only bucket and its four storage policies have been applied to the dedicated HireFlow project, and the migration version matches the source. The hosted build uses direct Supabase mode; the shared Java API profile is available when the Java server is run separately.

## Version 5: screening questions and inline resume preview (prepared, not deployed)

Candidates now submit a required explanation of their fit, a summary of relevant skills/projects/experience and their availability. Salary expectation, portfolio/GitHub URL and PDF upload are optional. The candidate and the owning recruiter can see the answers in the application details. Existing applications remain unchanged and display a notice if no answers were recorded.

The PDF.js viewer reads the private Storage object with the signed-in user's access token and renders it on a canvas, with page navigation, zoom, and fullscreen. PDF links, annotations and download/print controls are not exposed. This is **not** DRM: a user who is already allowed to view a file may still save its bytes or take a screenshot. No new public storage access or signed URL is introduced.

A new application and its answers are saved atomically in PostgreSQL. An optional PDF is uploaded separately once the application exists. If the upload fails, the application remains saved and the candidate can retry under My applications. The hosted mode and the shared Spring Boot/Supabase mode use the same database RPC; the standalone legacy Java/H2 mode retains its original workflow.

See [V5 deployment preparation](supabase/DEPLOYMENT.md#version-5-staged-rollout) for the migration preview and rollout order. No hosted database or Site changes have been applied by the V5 development work.

V5 requires Node.js 22.13+ (or Node.js 24 LTS). The V5 unit and PGlite integration checks passed. Browser QA in local demo mode confirmed form submission and recruiter review; a separate PDF viewer smoke test rendered both pages of a fictional two-page document and verified navigation, zoom, and fullscreen. Real hosted Auth, Realtime, Storage upload and the Spring Boot gateway need end-to-end verification after approval; Maven is not installed in this execution environment.

## Version 6: resume match, profile photos and recruiter verification

Prepared for a database-first rollout, not deployed. See [V6 deployment instructions](supabase/DEPLOYMENT.md#version-6-staged-rollout).

- Candidate resume match runs locally in the browser: PDF extraction (up to 5 MiB and 30 pages) or pasted text, a selected published role, deduplicated skill matching with aliases, matched evidence, missing skills and tailored improvement guidance. Scanned/password-protected documents need manual text entry. It is a keyword coverage measure, not an AI ATS prediction or hiring decision; it does not verify skill proficiency. Extracted text is not sent to a matching service or stored in the database.
- Candidate profile adds education, experience, certifications, achievements and professional links. Both roles can set a private profile photo, visible in their own workspace. Images are resized and re-encoded in the browser.
- Recruiters add company name, designation and company description; company email, company website and LinkedIn are optional. Company email is self-reported, not automatically verified.
- Recruiters can submit a redacted company-issued employee ID image (no Aadhaar, passport, driver license, government IDs or unredacted personal identifiers) for manual review. Private Storage and RLS limit access to the uploader and designated reviewers while pending. The restricted admin review page lets reviewers inspect submissions and approve or reject them; no self-review. Verified badges are displayed on matching-company job listings only. Profile changes invalidate prior verification. A badge means the submitted evidence was manually reviewed, not a guarantee of identity or job legitimacy.
- The shared Spring Boot/Supabase gateway includes V6 profile and verification RPC operations. The original standalone Java/H2 demo does not support persistent V6 profile extensions or verification; the browser demo stores profile changes in memory and disables proof uploads. The hosted site uses the existing direct Supabase mode.

Security: no reviewer account is granted by default. Provision a separate, explicitly authorized reviewer. Follow the private proof retention and deletion instructions, and do not collect actual identity documents in a portfolio demo. V6 local automated tests exercise database access policies, role escalation prevention, verification workflow, profile validation and resume match logic. Hosted Auth, Storage transfers, Realtime delivery and Java compilation still need verification after approval.

## V7: Recruiter portal, advanced interviews and responsive workspace

- Separate Candidate and Recruiter login and sign-up. A new recruiter applicant confirms email, completes company details, uploads only a redacted company employee badge and waits for a designated reviewer to approve the request. Company email is optional. Existing recruiter accounts retain their role; only verified recruiters can publish new jobs.
- Interview rounds, local time and timezone display, duration and end time, mode, platform, optional HTTPS meeting link, panel, office address and candidate instructions. Recruiters can schedule, reschedule, cancel, mark completed after the start, and record private feedback. A calendar and list share status/date filters.
- Responsive desktop and mobile navigation, fluid cards, mobile table layouts, smaller-screen visual fallback, animated loading indicator with reduced-motion support.
- V7 migration: `20261226151437_hireflow_recruiter_onboarding_interviews.sql`. No new storage buckets or auth config changes. Existing interviews default to 30 minutes, UTC, round 1 and unspecified mode where information was not previously recorded.
- Interview reminders via email/SMS, integrated video calling and external calendar sync are not included. Meeting links are entered manually. Calendar and scheduling use the device timezone; feedback is not an automatic hiring decision.
- Supabase-connected direct frontend and Java gateway use the advanced database RPCs. The standalone Java backend remains a basic interview/login demo; advanced onboarding and interviews require Supabase.
- Run `npm ci`, `npm test`, then `npm run dev` with `VITE_DEMO=true` for a fictional local preview. For the hosted rollout, follow `supabase/DEPLOYMENT.md`. Keep the existing live site unchanged until both database migration and frontend deployment are separately approved.

## V8: External job discovery and LinkedIn sharing

V8 adds a candidate-only job discovery page with free, live remote job search from the [Himalayas API](https://himalayas.app/api), manual LinkedIn job tracking and LinkedIn sharing for published HireFlow jobs. It does **not** fetch or scrape LinkedIn job results. External listings are separate from HireFlow applications, and status changes are manually recorded by each candidate.

- The free remote job search needs no API key. Optional: set a free `HIMALAYAS_API_KEY` in Supabase Edge Function Secrets for a higher provider quota. Never add it to frontend environment variables.
- Search uses the provider's official API, links to original listings with source attribution, and excludes listings past their expiry. Saved historical entries are not presented as active openings. Country filters mean candidate eligibility, not physical company location.
- `hf_external_jobs` has private owner-only RLS, column-level grants, duplicate protection and canonical link constraints. Recruiters and anonymous users cannot read candidate tracker entries.
- The Edge Function validates the caller's Supabase access token using Auth and checks the protected candidate role before contacting the provider. Its gateway JWT check is disabled for compatibility with Supabase signing keys; the function itself verifies the token. It has bounded per-instance caching and throttling. Those are not a global rate limit.
- V8 only requires the new migration and the named Edge Function. Existing jobs, resumes, roles, applications and interviews are preserved. The independent Java backend does not implement the external discovery endpoints; live discovery uses Supabase with the same candidate session, including when the Java gateway is enabled.

### Preview and test without hosted changes

From the extracted HireFlow folder in PowerShell:

```powershell
npm ci
npm test
$env:VITE_DEMO="true"
$env:VITE_HOSTED_SUPABASE="false"
npm run dev
```

Open the URL shown by Vite and enter the candidate demo. The preview will display the UI and LinkedIn search links, but real remote search and private tracking require the connected project and deployed function.

### Preview migration (no production database changes)

```powershell
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
npx supabase db push --dry-run --remote --skip-vault
npx supabase config diff
```

Expected migration: `20261226173204_hireflow_external_jobs.sql`. If any other pending migration appears, review it before proceeding.

### Production rollout (only after explicit approval)

1. Push the reviewed migration: `npx supabase db push --yes --remote --skip-vault`.
2. Deploy only the function: `npx supabase functions deploy hireflow-job-discovery --remote=zzuxkvsmwzpkdvkhzdnk --use-api --no-verify-jwt --yes`. No additional auth/storage configuration push is needed for V8.
3. Publish the frontend. For a Netlify Git deployment, the included `netlify.toml` builds the static connected frontend. For manual deploy, set the three build variables in the file using PowerShell and run `npm run build`, then upload the generated `dist` folder. Do not upload the source folder as a static site. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Netlify if using a different authorized project.
4. If the final Netlify URL differs from the existing site, separately approve and add its exact URL to the Supabase Auth redirect allowlist. Update the site URL as appropriate only after confirming the intended canonical domain. Do not disable email confirmation.
5. Sign in as a candidate to test live search, saves, statuses and removal. Sign in separately as a recruiter to share a **published** HireFlow job and open the copied URL in a candidate session. New registrants may need to reopen the original share link after confirming their email.

Himalayas may return rate limits, temporary errors or listings which close early. The UI reports errors rather than inventing jobs. Always verify the original listing before applying. No LinkedIn API key or credential is requested.

## V9: Resume-to-remote-job matching (frontend only)

Open **Resume match → Remote job matches** as a candidate.

1. Choose a text-based PDF (max 5 MiB / 30 pages), use a previously uploaded application resume, or paste resume text.
2. The browser detects a bounded dictionary of recognizable skills and displays suggested keywords.
3. Review the keyword and choose country eligibility, experience and employment filters. Click **Find matching jobs**. Only the selected keyword and filters use the existing V8 authenticated Edge Function. Never enter contact details or personal data into the search field.
4. Review the current page ranked by estimated skill coverage, change salary disclosure filtering or provider order, and save or apply to the original listing. Saved jobs use the existing private V8 tracker.
5. Switch to **HireFlow jobs** for the original published-job skill coverage analysis. Your resume text remains in memory while switching modes; leaving the page or clearing it removes that local work.

The remote estimate is matched distinct recognized skill mentions divided by detected distinct public listing skill signals (title, categories and excerpt). It is only displayed when the job exposes at least two known skill signals and the resume contains recognized skills. Unknown signals result in N/A, not an invented score. The score is not an ATS or employer decision, does not evaluate qualifications or eligibility, and is not shared or saved. The browser does not send the resume, matches or gaps to Supabase or Himalayas; user-submitted search terms are sent to both services. User-supplied links and original listing availability are checked as in V8; the application itself is external.

V9 uses the already deployed V8 `hireflow-job-discovery` function and `hf_external_jobs` table. There are **no new migrations, no Edge Function code changes, and no new configuration changes**. If V8 is already deployed, only the frontend needs to be built and published following explicit deployment approval. Existing Java, Auth, Storage, Realtime and recruiter features are unchanged.

### Run locally

```powershell
npm ci
npm test
$env:VITE_DEMO="true"
$env:VITE_HOSTED_SUPABASE="false"
npm run dev
```

Demo mode supports local resume detection and internal match analysis; the live remote search and real tracker require a signed-in candidate and the connected hosted Supabase workspace. For connected local testing set `VITE_HOSTED_SUPABASE="true"` and use a candidate account, or connect via the existing public configuration. The optional Netlify configuration builds the hosted-connected frontend after approval.

## V10: Multi-domain live job catalogue

Open **Find jobs → Explore job catalogue**, or **Job discovery → Browse by domain** as a signed-in candidate.

- Aims for 60 unique, active listings: 10 software development and 5 each in AI/ML, data science/analytics, cloud/DevOps, cybersecurity, design, digital marketing, finance/accounting, HR, sales/business development and customer support. If a domain has fewer suitable listings, unused slots are filled with other classified opportunities. Actual counts may be below 50 or 60 when availability or provider limits change, and all domain counts reflect actual returned listings.
- The initial catalogue spans all locations, including country-restricted jobs. Choose India or another listed country and click **Load catalogue** for a country-filtered feed. Always check timezone and location requirements on the original listing.
- Filter the loaded jobs locally by career domain, keyword, experience, employment type and disclosed salary. Sort by domain/recently updated and browse 12 results per page.
- **View & apply** opens the canonical Himalayas listing; **Save** writes the original listing to your private external tracker. No external application is submitted by HireFlow.
- **Match my resume** opens Resume Match with that public listing selected. Upload or paste a resume to compare skill mentions locally. Alternatively, use **Resume match → Match across all domains** to rank the current catalogue with location, experience and employment filters. Scores are estimates, not employer ATS decisions. No resume content, skill profile or match data is sent to Himalayas or stored in the external tracker.
- Listings are requested from the public Himalayas search API using fixed domain keywords, not scraped. The authenticated candidate-only Edge Function checks the real session and protected role, limits per-user requests, caches public results per instance, coalesces concurrent same-country catalogue requests, caps provider concurrency at three and stops subsequent batches if the provider rate-limits. A partial result is labelled; known expired records are filtered at fetch, cache and display time. Other vacancies may close earlier than their stated expiration. Refresh uses a ten-minute server cache (two minutes for partial results); it does not bypass provider rate limits.
- No paid API key is necessary for basic operation. Himalayas offers an optional free developer key for higher limits at https://himalayas.app/signup/developer. If using one, set HIMALAYAS_API_KEY in the Supabase Edge Function secrets dashboard yourself. Never put it in frontend code or share it in chat. See https://himalayas.app/docs/remote-jobs-api.

### Development checks (Windows PowerShell)

Extract this archive into a new folder, open PowerShell there and enter the HireFlow directory:

```powershell
npm ci
npm test
$env:VITE_DEMO="true"
$env:VITE_HOSTED_SUPABASE="false"
npm run dev
```

The standalone demo deliberately shows the catalogue interface without live vacancies or private tracker access. For a real end-to-end session the V10 Edge Function must first be deployed and the frontend connected to Supabase. The automated tests exercise a mocked provider, security checks, balancing, no duplicates, expiration, local filtering and matching, partial results and rate limiting. A separate public API sanity check during development returned all 60 target jobs across 11 domains without a key. That inventory is not persisted, and future results are not guaranteed.

### Hosted deployment (separate owner approval required)

V10 has **no new database migration and no changes to Auth, Storage, Realtime or Java configuration**. It adds a new authenticated catalogue action to the existing `hireflow-job-discovery` Edge Function plus the new frontend. Existing V8 database migration must already be applied. Do not push any hosted changes until the owner approves both function deployment and website publication.

After approval, if working on your own PC with the Supabase CLI already logged in:

```powershell
npx supabase link --project-ref zzuxkvsmwzpkdvkhzdnk
npx supabase db push --dry-run --remote --skip-vault
npx supabase functions deploy hireflow-job-discovery --project-ref zzuxkvsmwzpkdvkhzdnk
$env:VITE_DEMO="true"
$env:VITE_HOSTED_SUPABASE="true"
$env:VITE_HIREFLOW_JAVA_API="false"
npm run build
```

The migration dry-run is optional verification of the existing deployed schema; V10 requires no SQL push. This function uses the existing Supabase function config (verify_jwt disabled at the gateway because the function explicitly verifies the user with Supabase Auth and checks role). Do not change it to bypass the internal checks. Then publish the V10 frontend through your chosen website host only after approval, and sign in as a candidate to check the catalogue, save, Resume Match and the original external application link. For Netlify, build command `npm run build`, publish directory `dist`, and keep the existing public Supabase environment settings and authorized authentication redirect URLs.

## V11: Technical SEO and public career guides

V11 keeps authenticated hiring tools private while giving search engines meaningful public pages that do not require JavaScript or sign-in. It adds five original career guides (freshers, remote jobs, Java developer jobs, resume matching and recruitment software) linked from the home page. These are guides, not copies of third-party vacancies or job posting pages. Job listings, applications, resumes, recruiter proofs, interviews and other account data are not exported into public HTML or the sitemap.

The production build generates the public HTML pages, page-specific titles/descriptions, canonical URLs, Open Graph and Twitter previews, WebSite/WebApplication/WebPage/BreadcrumbList structured data, a branded favicon/social image, sitemap.xml, robots.txt and a noindex 404 page. The home page has meaningful initial HTML before React starts. Private application views set noindex after sign-in; actual privacy remains enforced by existing authentication/RLS/storage rules, not robots directives. Resume/admin components load on demand; the desktop 3D background is deferred, pauses when the tab is hidden, and is skipped on small screens, reduced-motion or data-saving connections.

### Build and verify locally (Windows PowerShell)

```powershell
npm ci
npm test
$env:VITE_DEMO="true"
$env:VITE_HOSTED_SUPABASE="false"
$env:VITE_HIREFLOW_JAVA_API="false"
npm run build
npm run preview
```

Open the URL printed by Vite preview. Check the landing page, five guide links, `/robots.txt`, `/sitemap.xml`, and `/seo-assets/hireflow-social.png`. The production build step is required for the generated guide pages; Vite's development server alone does not generate them. The test suite includes SEO output, canonical and sitemap validation as well as existing application and database permission regression tests. For an authenticated local test use the existing connected project configuration and set VITE_HOSTED_SUPABASE=true.

### Hosted publication (separate owner approval required)

No new SQL migrations, Supabase Auth/Realtime/Storage settings or Edge Function changes are required. The existing Java backend source now permits the exact public SEO HTML and asset routes for self-hosting; the hosted static frontend does not require a Java deployment.

Keep the existing build environment for the connected frontend (VITE_DEMO=true, VITE_HOSTED_SUPABASE=true, VITE_HIREFLOW_JAVA_API=false). The default canonical domain is:

https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site

If deploying to Netlify or another primary domain instead, set SEO_SITE_URL to the final public HTTPS origin before running npm run build (e.g. in Netlify build environment variables). Do not point the canonical URLs or sitemap at a temporary preview domain. The build writes to dist, which remains the publish directory. Only publish after the owner approves.

### Google Search Console (after approval and publication)

1. Open https://search.google.com/search-console and add a URL-prefix property for the actual canonical HTTPS URL.
2. Choose HTML tag verification. Set GOOGLE_SITE_VERIFICATION to the exact content value supplied by Google in your build environment, then rebuild and publish that verification meta tag. The token is optional and should never be fabricated. The approved ChatGPT Site currently has its own public verification token stored in the SEO build script; it persists on future builds for that origin only. Set GOOGLE_SITE_VERIFICATION to override it when necessary.
3. Verify ownership in Search Console. Submit the live sitemap.xml URL and use URL Inspection to request indexing of the home and guide pages.
4. Monitor Page Indexing, Search Performance and Core Web Vitals. Search engines decide whether and when to index and rank pages; the build makes pages eligible but does not guarantee indexing, rankings or traffic.
