/** One name per skill, so a line on the map always means exactly that skill. */
export const skillGroups = [
  { title: 'Languages', skills: ['Python', 'C / C++', 'Java', 'JavaScript / TypeScript', 'SQL'] },
  {
    title: 'AI & ML',
    skills: ['PyTorch', 'Hugging Face Transformers', 'bitsandbytes 4-bit quantization', 'Claude API', 'Gemini API', 'LangGraph / LiteLLM', 'LLM evals', 'NumPy / Pandas', 'scikit-learn'],
  },
  { title: 'Web & databases', skills: ['React', 'Next.js', 'Node.js', 'FastAPI', 'PostgreSQL', 'Supabase'] },
  { title: 'Systems & tools', skills: ['Git', 'GitHub Actions', 'Docker', 'Linux', 'Jest', 'Playwright', 'Grafana'] },
];

interface Use {
  /** Slug of the project. */
  project?: string;
  /** Title of the job. With a project too, both are the same work, so the map lists them once. */
  job?: string;
  /** A few words that tell this place apart. */
  note?: string;
  skills: string[];
}

/**
 * Where each skill was used. A skill is listed only if the project's code really uses it, and my own
 * commits or my CV's entry for that project show it was part of my work. Work without public code
 * goes by my CV and resumes. Checked against the repositories in December 2026.
 */
export const skillUses: Use[] = [
  { project: 'theracheck', skills: ['JavaScript / TypeScript', 'SQL', 'Gemini API', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Git', 'Playwright'] },
  { project: 'bayt-qareeb', skills: ['JavaScript / TypeScript', 'Claude API', 'React', 'Next.js', 'PostgreSQL', 'Git', 'GitHub Actions'] },
  { project: 'coverage-keeper', skills: ['JavaScript / TypeScript', 'Claude API', 'React', 'Next.js', 'Git', 'GitHub Actions', 'Playwright'] },
  {
    project: 'lego-spatial-reasoning',
    job: 'Research Engineer, McNair Scholars Program',
    note: 'McNair Scholars Program',
    skills: ['Python', 'PyTorch', 'Hugging Face Transformers', 'bitsandbytes 4-bit quantization', 'LLM evals', 'NumPy / Pandas', 'scikit-learn', 'Git', 'Linux'],
  },
  { project: 'watchtower', skills: ['JavaScript / TypeScript', 'Node.js', 'PostgreSQL', 'Supabase', 'Git', 'GitHub Actions', 'Jest', 'Playwright'] },
  { project: 'talk-to-robot', skills: ['Python', 'Gemini API', 'LLM evals', 'Git'] },
  { project: 'travel-coordinator', skills: ['Python', 'LangGraph / LiteLLM', 'React', 'FastAPI', 'Git', 'Docker', 'Grafana'] },
  {
    project: 'radar-classifier',
    job: 'Machine Learning Engineer Intern',
    note: 'Berkeley Lab internship',
    skills: ['Python', 'NumPy / Pandas', 'scikit-learn', 'Git', 'Linux'],
  },
  { job: 'Research Engineer', note: 'UC San Diego', skills: ['Python', 'PyTorch', 'Hugging Face Transformers', 'Git', 'GitHub Actions'] },
  { job: 'Course Tutor, CSE 6R', note: 'UC San Diego', skills: ['Python'] },
  { job: 'Tutor & Teaching Assistant', note: 'City College of San Francisco', skills: ['Python', 'Java'] },
];
