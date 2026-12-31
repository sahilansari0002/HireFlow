<a name="overview"></a>
<img src="docs/readme-hero.svg" width="100%" alt="HireFlow · Recruitment platform · Spring Boot · React · PostgreSQL">

<p align="center"><a href="https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site"><strong>Live demo ↗</strong></a> &nbsp; ✦ &nbsp; <a href="https://sahil-ali-java-portfolio.compassionatehorn32.chatgpt.site"><strong>Portfolio ↗</strong></a> &nbsp; ✦ &nbsp; <a href="https://www.linkedin.com/in/sahilansari0002/"><strong>LinkedIn ↗</strong></a></p>

**HireFlow** · Candidates can save roles and apply, while recruiters review applications, change stages and schedule interviews. The API controller connects these actions to the recruitment service.

| Explore | What to look for |
| :--- | :--- |
| [`ApiController.java`](backend/src/main/java/com/hireflow/ApiController.java) | Follow requests from job listings through interviews. |
| [`RecruitmentService.java`](backend/src/main/java/com/hireflow/RecruitmentService.java) | Inspect the hiring logic. |
| [`application-details.test.mjs`](tests/application-details.test.mjs) | Read the application detail tests. |

## Latest release: V11 · SEO & search visibility

- Five public career guides: [Fresher jobs](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/fresher-jobs.html), [Remote jobs](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/remote-jobs.html), [Java developer jobs](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/java-developer-jobs.html), [Resume matching](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/resume-match.html) and [Recruitment software](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/recruitment-software.html).
- Crawlable homepage HTML, unique metadata, canonical links, structured data, social previews, [sitemap.xml](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site/sitemap.xml) and robots.txt.
- Google Search Console verification tag is present on the live homepage. Google ownership verification and indexing are separate steps.
- The V10 external job catalogue targets 60 live listings across 11 domains, subject to provider availability. Resume matching and application tracking remain private.

Run `npm run build` then `npm run preview` to preview the generated SEO pages locally. V11 does not require a Supabase migration or Edge Function deployment. See the [full development and deployment guide](docs/DEVELOPMENT.md) for architecture, setup, tests and release notes.

## Run locally

For the React frontend, use Node.js and npm. Run the test suite with `npm test`.

```sh
git clone https://github.com/sahilansari0002/HireFlow.git
cd HireFlow
npm ci
npm run dev
```

For the Spring Boot and PostgreSQL services, set `DB_PASSWORD` locally and run `docker compose up --build` from the repository root. The [Compose file](compose.yaml) maps the app to port 8080. See [Supabase setup](supabase/README.md) for that deployment option.

<details>
<summary><strong>Original project notes</strong></summary>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:2563eb,100:06b6d4&height=220&section=header&text=HireFlow&fontSize=70&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Recruitment%20Management%20Platform&descAlignY=58&descSize=20" alt="HireFlow" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&duration=2800&pause=900&color=2563EB&center=true&vCenter=true&width=700&lines=Connecting+Candidates+%26+Recruiters;Java+%E2%80%A2+Spring+Boot+%E2%80%A2+React.js;PostgreSQL+%E2%80%A2+Supabase+%E2%80%A2+Docker;Built+by+Sahil+Ali" alt="Typing SVG" />

<br />

<img src="https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java" />
<img src="https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
<img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
<img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
<img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
<img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />

</div>

---

## 📖 About

**HireFlow** is a full-stack recruitment management platform that connects candidates and recruiters in one streamlined workflow. Candidates can discover roles, apply, and track their progress, while recruiters can post jobs, review applicants, schedule interviews, and share private feedback.

The project combines a React + Vite frontend, a Java Spring Boot backend, and PostgreSQL powered by Supabase, with Docker support for a consistent local and deployment experience.

## ✨ Features

- 👤 **Candidate & Recruiter Portals** — dedicated, role-based experiences for job seekers and hiring teams
- 🔐 **Authentication & Verification** — secure sign-in with account verification
- 💼 **Job Postings** — create, manage, and discover open roles
- 📋 **Application Tracking** — follow every application through the hiring pipeline
- 📄 **Private Resume Storage** — securely stored resumes with PDF previews
- 🎯 **Skill Matching** — match candidates to roles based on their skills
- 🗓️ **Interview Scheduling** — schedule and manage interviews with candidates
- 💬 **Private Feedback** — share confidential feedback within the hiring team

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, JavaScript, Vite |
| **Backend** | Java, Spring Boot (Maven) |
| **Database** | PostgreSQL, Supabase (PL/pgSQL, Auth, Storage) |
| **DevOps** | Docker, Docker Compose, Netlify |

## 📁 Project Structure

```text
HireFlow/
├── src/              # React + Vite frontend
├── backend/          # Java Spring Boot backend (Maven)
├── supabase/         # Supabase / PL/pgSQL database scripts
├── tests/            # Test suites
├── Dockerfile        # Container image definition
├── compose.yaml      # Docker Compose configuration
├── netlify.toml      # Netlify deployment configuration
├── .env.example      # Example environment variables
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- [Git](https://git-scm.com/)
- [Docker](https://www.docker.com/) (for the Docker option), **or**
- [Node.js](https://nodejs.org/) & npm, and Java + Maven (for running locally)

### 1. Clone the repository

```bash
git clone https://github.com/sahilansari0002/HireFlow.git
cd HireFlow
```

### 2. Configure environment variables

Copy the example environment file and fill in your own values:

```bash
cp .env.example .env
```

### 3. Run with Docker (recommended)

```bash
docker compose up --build
```

### Or run locally

**Frontend** (from the project root):

```bash
npm install
npm run dev
```

**Backend** (Spring Boot, from the `backend/` folder):

```bash
cd backend
mvn spring-boot:run
```

## 👨‍💻 Author

**Sahil Ali**

- 🌐 Portfolio: [sahilportfolios.netlify.app](https://sahilportfolios.netlify.app/)
- 💼 LinkedIn: [linkedin.com/in/sahilansari0002](https://www.linkedin.com/in/sahilansari0002/)
- 🐙 GitHub: [@sahilansari0002](https://github.com/sahilansari0002)

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:2563eb,100:06b6d4&height=120&section=footer" alt="Footer" />

</div>

</details>

<a href="https://www.linkedin.com/in/sahilansari0002/"><img src="docs/readme-connect.svg" width="100%" alt="Connect with Sahil Ali on LinkedIn"></a>
