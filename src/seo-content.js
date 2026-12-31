// Public content only. This module is also consumed by the static build.
// No user records, vacancies or personal resume data enter the SEO output.
export const homeContent = {
  title: 'HireFlow | Remote Jobs, Fresher Jobs & Recruitment Platform',
  description: 'Find remote and fresher-friendly jobs, compare your resume with job requirements, track applications and manage hiring with HireFlow.',
  headline: 'Find your next job. Hire the right talent.',
  intro: 'Discover remote and fresher-friendly opportunities, compare your resume with job requirements, and manage applications, interviews and hiring in one connected workspace.',
  libraryTitle: 'Career and hiring guides',
  libraryIntro: 'Practical guidance for starting your career, finding remote work and building a better hiring process.'
};
export const publicGuides = [
  {
    slug: 'fresher-jobs',
    category: 'Early careers',
    title: 'Fresher Jobs in India & Internship Search Guide | HireFlow',
    heading: 'Find fresher jobs and internships in India',
    description: 'Learn how to search for entry-level roles and internships in India, build a skills-focused resume, and track applications with HireFlow.',
    cardDescription: 'Find entry-level roles, internships and a practical plan for your first job.',
    intro: 'Your first job search is about demonstrating what you can do, even if you have limited professional experience. Use this guide to choose roles, prepare your resume and keep your applications organized.',
    destination: 'jobs',
    cta: 'Explore entry-level opportunities',
    sections: [
      { heading: 'Choose the right entry-level roles', body: 'Start with titles such as graduate trainee, junior developer, associate analyst, support associate or intern. Job titles vary by company, so read the responsibilities and education, experience and location requirements instead of relying only on the title.', points: ['Search for entry-level, internship and junior roles.', 'Check whether your course, graduation status and location meet the requirements.', 'Consider adjacent roles that use your strongest transferable skills.'] },
      { heading: 'Make a resume that shows evidence', body: 'If you do not have a long work history, use academic projects, hackathons, internships, volunteer experience and certifications as relevant evidence. Describe what you contributed, which tools you used and what worked. Include a link to a working portfolio or repository when appropriate.', points: ['Tailor your skills summary to the role without adding skills you do not have.', 'Use clear headings and a readable PDF.', 'Prepare to explain one project from problem to result.'] },
      { heading: 'Use HireFlow to organize your search', body: 'Create a candidate account, open Job discovery and select a career domain. Use the experience and employment filters to narrow remote listings sourced from Himalayas. Check each listing’s actual eligibility before applying. HireFlow also lets you save opportunities and track applications.', points: ['Review the original employer listing and application instructions.', 'Track where you applied and what stage you reached.', 'Use Resume Match to compare relevant terms before you apply.'] }
    ],
    note: 'This guide is not a list of guaranteed local openings. Current listings, location eligibility and internship availability vary; the live catalogue requires candidate login.'
  },
  {
    slug: 'remote-jobs',
    category: 'Remote work',
    title: 'Remote Jobs Search Guide & Career Domains | HireFlow',
    heading: 'Find remote jobs that fit your skills',
    description: 'Explore remote job search strategies across technology, design, finance, marketing and operations, and learn how to use HireFlow’s live job discovery.',
    cardDescription: 'Explore remote opportunities across 11 fields and understand work-location eligibility.',
    intro: 'Remote work can give you more flexibility, but remote does not always mean work from anywhere. Employers may restrict countries, time zones or employment arrangements. A focused search helps you find opportunities you can actually apply for.',
    destination: 'jobs',
    cta: 'Browse live remote jobs',
    sections: [
      { heading: 'Explore career domains', body: 'HireFlow organizes live external jobs from Himalayas across eleven domains, including software development, AI and machine learning, data analytics, cloud and DevOps, cybersecurity, design, marketing, finance, HR, sales and customer support. The catalogue aims for up to 60 distinct active results when the source has enough suitable listings.', points: ['Choose a domain and search by job title or skill.', 'Filter by experience, employment type and disclosed salary.', 'Open the original listing for complete details.'] },
      { heading: 'Check eligibility before investing time', body: 'Read the job’s location restrictions, time zone expectations and employment type. A fully remote position may still require residence in a particular country, a specific working schedule or permission to work in that region. Salary may be undisclosed or in a different currency.', points: ['Apply location and eligibility filters where appropriate.', 'Check whether working hours and employment terms suit you.', 'Never pay someone for a guaranteed job or share sensitive identity information with an unverified contact.'] },
      { heading: 'Keep a private record of applications', body: 'When you find a relevant listing, save it in your private external job tracker. Apply through the original listing’s link, then update your tracker as your application progresses. HireFlow does not automatically submit external applications or claim to represent the employer.', points: ['Verify that the original vacancy is still active.', 'Prepare a concise, relevant application.', 'Use useful follow-up reminders rather than sending repeated messages.'] }
    ],
    note: 'Live opportunities are fetched after sign-in. Counts change with provider availability. External applications are completed on the source or employer website.'
  },
  {
    slug: 'java-developer-jobs',
    category: 'Software development',
    title: 'Java Developer Jobs for Freshers: Full Stack Career Guide | HireFlow',
    heading: 'Prepare for Java developer jobs as a fresher',
    description: 'Learn what to practice for junior Java and full stack developer roles, how to present projects, and how to search software jobs with HireFlow.',
    cardDescription: 'Build a focused Java, Spring Boot and SQL portfolio for junior developer roles.',
    intro: 'A junior Java developer is expected to learn quickly, write understandable code and explain the choices behind a project. Build a strong foundation, then use a portfolio to show how you solve realistic problems.',
    destination: 'jobs',
    cta: 'Search software development jobs',
    sections: [
      { heading: 'Core skills to practice', body: 'Build confidence in core Java, object-oriented programming, collections, exceptions and basic concurrency. Practice relational databases and SQL, Git and HTTP/REST concepts. For full stack roles, understand how a frontend exchanges data with a backend.', points: ['Java fundamentals and readable, testable code.', 'Spring Boot, REST APIs, validation and error handling.', 'SQL joins, transactions, Git and basic frontend concepts.'] },
      { heading: 'Create one strong full stack project', body: 'A useful project demonstrates the complete workflow instead of a list of technologies. For example, a recruitment app can show authentication, role permissions, job posting, application tracking, form validation, database design and deployment. Explain the compromises you made and write tests for both success and failure cases.', points: ['Provide a live demo, clear README and reproducible setup.', 'Avoid exposing database passwords or secret keys in the repository.', 'Be prepared to explain how you protected user data and handled failures.'] },
      { heading: 'Search, match and prepare', body: 'Use HireFlow’s Software Development domain or search for Java, Spring Boot, junior backend and full stack terms. Filter to roles that fit your experience. Compare each relevant listing with your resume and use unmatched skill terms to plan study, not to invent qualifications.', points: ['Read the original role description and location requirements.', 'Practice questions based on your projects and core skills.', 'Save promising jobs and track application progress.'] }
    ],
    note: 'This is a preparation guide rather than a promise of current Java vacancies. The live job catalogue is available to signed-in candidates.'
  },
  {
    slug: 'resume-match',
    category: 'Resume preparation',
    title: 'Resume Match & Skill Gap Analysis Guide | HireFlow',
    heading: 'Compare your resume with job requirements',
    description: 'Learn how to use HireFlow’s resume skill matcher, understand matched and missing skills, and improve a resume without inventing qualifications.',
    cardDescription: 'Understand skill matches, missing terms and how to improve your resume.',
    intro: 'A resume should communicate relevant evidence clearly. A skill match can help you notice important terms from a job description, but a score is not a hiring decision or a guarantee of passing an employer’s applicant tracking system.',
    destination: 'resume',
    cta: 'Open Resume Match',
    sections: [
      { heading: 'Start with a role and your real experience', body: 'Choose a published HireFlow job or an available remote listing, then provide resume text. HireFlow can extract text from supported PDF files locally in your browser. Scanned or image-only PDFs may need manual text entry.', points: ['Use an accessible, text-based PDF up to the supported 5 MiB limit.', 'Check that important skill names and project descriptions are readable.', 'Remove unnecessary personal information from pasted resume text.'] },
      { heading: 'Understand the estimated match', body: 'The matcher identifies recognized skill terms and compares them with the requirements or public listing signals. It can account for some aliases and avoids counting repeated terms as separate skills. A high match reflects keyword overlap, not verified experience or employer acceptance.', points: ['Review matched and missing skills rather than only the percentage.', 'If a listing provides limited evidence, a reliable estimate may be unavailable.', 'Only include skills you genuinely possess.'] },
      { heading: 'Turn missing skills into a plan', body: 'Prioritize requirements mentioned across several roles you want. Learn the fundamentals, build a small project and write an accurate explanation of your contribution. In HireFlow, remote matching runs in the browser; private resume text and match data are not sent to the external job discovery provider.', points: ['Improve project descriptions with accurate outcomes.', 'Use a clear skills section and consistent formatting.', 'Recheck the original job criteria before applying.'] }
    ],
    note: 'Resume Match is an explainable discovery aid. It is not a formal ATS certification, automatic rejection system or guarantee of employment.'
  },
  {
    slug: 'recruitment-software',
    category: 'Recruiter workspace',
    title: 'Recruitment Software & Applicant Tracking System | HireFlow',
    heading: 'Organize recruitment with a clear hiring pipeline',
    description: 'See how HireFlow helps verified recruiters manage job postings, review applications, coordinate interviews and track recruitment decisions securely.',
    cardDescription: 'Manage job openings, applications, recruiter verification and interviews.',
    intro: 'Recruitment becomes harder when job details, resumes, interview notes and decisions are spread across separate tools. A structured applicant tracking workflow helps teams understand what has happened and what to do next.',
    destination: 'recruiter',
    cta: 'Open recruiter portal',
    sections: [
      { heading: 'Create accurate, useful job postings', body: 'Start with a clear title, department, location, work arrangement, relevant skills and responsibilities. A published job should help applicants decide whether it fits their qualifications. HireFlow supports draft, published and closed job states.', points: ['Describe essential requirements and optional skills separately.', 'Keep hiring instructions and location expectations accurate.', 'Close roles that are no longer accepting applications.'] },
      { heading: 'Verify recruiter access and review applications', body: 'New connected recruiter accounts confirm their email and submit relevant company details and a redacted company-issued employee badge for manual review. Do not submit government identity documents. Verified access helps protect job seekers; it does not establish a guarantee about every employer.', points: ['Review applications and candidate-provided resumes within authorized access.', 'Use a consistent process when moving candidates through stages.', 'Make hiring decisions with human judgment rather than a keyword score alone.'] },
      { heading: 'Coordinate interviews and review progress', body: 'HireFlow supports interview scheduling, time zones, location or meeting details, interviewer information, feedback and conflict checks. A visual pipeline lets recruiters see applied, under review, shortlisted, interviewed and later stages while candidates can track relevant updates.', points: ['Choose a schedule that works for the participants.', 'Keep interview details and feedback appropriate and relevant.', 'Use recruitment analytics to identify workflow bottlenecks.'] }
    ],
    note: 'Recruiter onboarding and job publishing require the connected workspace and applicable verification. Candidate information remains protected by existing role and ownership checks.'
  }
];
export const guidePath = (guide) => '/' + guide.slug + '.html';
export const guideCta = (guide) => guide.destination === 'recruiter' ? '/?portal=recruiter' : '/?portal=candidate&view=' + (guide.destination === 'resume' ? 'resume' : 'jobs');

// Strict allowlist. Never navigate to a URL supplied by a query parameter.
export function parsePortalIntent(url) {
  const params = new URL(url).searchParams;
  const portal = params.get('portal');
  if (portal !== 'candidate' && portal !== 'recruiter') return null;
  // Existing shared-job links have precedence over marketing CTAs.
  if (params.has('job')) return null;
  return { role: portal, page: portal === 'recruiter' ? 'Overview' : params.get('view') === 'resume' ? 'Resume match' : params.get('view') === 'jobs' ? 'Job discovery' : 'Overview' };
}
