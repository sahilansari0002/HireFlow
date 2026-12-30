<a href="https://github.com/sahilansari0002/HireFlow"><img src="docs/readme-hero.svg" width="100%" alt="HireFlow — A recruitment management platform — review applications and schedule interviews."></a>

<p align="center">
  <a href="https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site"><strong>Open live site ↗</strong></a>
</p>

<p align="center">
  <a href="#about">About</a> &nbsp; ✦ &nbsp;
  <a href="#inside">Inside the project</a> &nbsp; ✦ &nbsp;
  <a href="#setup">Local setup</a> &nbsp; ✦ &nbsp;
  <a href="https://www.linkedin.com/in/sahilansari0002/">LinkedIn ↗</a>
</p>

<a name="about"></a>

## 01. About

**HireFlow** — A recruitment management platform — review applications and schedule interviews.

Built and maintained by [Sahil Ali](https://github.com/sahilansari0002), Full Stack Java Developer (Java · Spring Boot · React.js · PostgreSQL), open to work in India, the UAE and remote.

<a name="inside"></a>

## 02. Inside the project

<p align="center">
  <img src="https://img.shields.io/badge/Vite-0b100e?style=for-the-badge&logoColor=c6f24e" alt="Vite"> <img src="https://img.shields.io/badge/React-0b100e?style=for-the-badge&logoColor=c6f24e" alt="React"> <img src="https://img.shields.io/badge/JavaScript-0b100e?style=for-the-badge&logoColor=c6f24e" alt="JavaScript"> <img src="https://img.shields.io/badge/Supabase-0b100e?style=for-the-badge&logoColor=c6f24e" alt="Supabase">
</p>

- **Repository:** [HireFlow](https://github.com/sahilansari0002/HireFlow)
- **Tech stack:** Vite, React, JavaScript, Supabase
- **Live site:** [https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site](https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site)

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

<a name="setup"></a>

## 03. Run locally

```sh
git clone https://github.com/sahilansari0002/HireFlow.git
cd HireFlow
npm install
npm run dev
```


<a href="https://www.linkedin.com/in/sahilansari0002/"><img src="docs/readme-connect.svg" width="100%" alt="Let's connect on LinkedIn"></a>

<p align="center">
  <a href="https://github.com/sahilansari0002">Sahil Ali on GitHub</a> &nbsp; ✦ &nbsp;
  <a href="https://sahilportfolios.netlify.app/">Portfolio</a> &nbsp; ✦ &nbsp;
  <a href="#about">Back to top ↑</a>
</p>
