import { CheckCircle2, Code2, Shield, Zap, Bug, BarChart3, Briefcase, ListChecks, FolderGit2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAboutContent, fetchSkills, fetchTechStack, AboutContent, Skill, TechStack } from '../lib/supabase';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  CheckCircle2,
  Code2,
  Shield,
  Zap,
  Bug,
  BarChart3,
};

const TECH_DOCS: Record<string, string> = {
  'Selenium': 'https://www.selenium.dev/',
  'Java': 'https://www.oracle.com/java/',
  'TestNG': 'https://testng.org/',
  'JUnit': 'https://junit.org/',
  'REST Assured': 'https://rest-assured.io/',
  'Postman': 'https://www.postman.com/',
  'JIRA': 'https://www.atlassian.com/software/jira',
  'Jenkins': 'https://www.jenkins.io/',
  'Git': 'https://git-scm.com/',
  'React': 'https://react.dev/',
  'TypeScript': 'https://www.typescriptlang.org/',
  'Node.js': 'https://nodejs.org/',
  'Tailwind CSS': 'https://tailwindcss.com/',
  'Supabase': 'https://supabase.com/',
  'Framer Motion': 'https://www.framer.com/motion/',
  'Vite': 'https://vitejs.dev/',
  'Playwright': 'https://playwright.dev/',
  'Cypress': 'https://www.cypress.io/',
  'Appium': 'https://appium.io/',
  'Python': 'https://www.python.org/',
  'Cucumber': 'https://cucumber.io/',
  'Maven': 'https://maven.apache.org/',
  'Docker': 'https://www.docker.com/',
  'AWS': 'https://aws.amazon.com/',
  'Zoho Sprints': 'https://www.zoho.com/sprints/help/',
};

const TECH_SLUGS: Record<string, string> = {
  'Selenium': 'selenium',
  'Java': 'java',
  'TestNG': 'testng',
  'REST Assured': 'rest-assured',
  'Postman': 'postman',
  'JIRA': 'jira',
  'Jenkins': 'jenkins',
  'Git': 'git',
  'React': 'react',
  'TypeScript': 'typescript',
  'Node.js': 'nodejs',
  'Tailwind CSS': 'tailwindcss',
  'Supabase': 'supabase',
  'Vite': 'vite',
  'Playwright': 'playwright',
  'Cypress': 'cypress',
  'Python': 'python',
  'Docker': 'docker',
  'AWS': 'amazonaws',
  'SQL': 'mysql',
  'JUnit': 'junit5',
  'Zoho Sprints': 'zoho',
};

const defaultSkills: Skill[] = [
  { id: '1', name: 'Community Leadership', icon_type: 'CheckCircle2', color: 'green', display_order: 1 },
  { id: '2', name: 'Technical Mentorship', icon_type: 'Zap', color: 'blue', display_order: 2 },
  { id: '3', name: 'Test Automation', icon_type: 'Code2', color: 'yellow', display_order: 3 },
  { id: '4', name: 'Manual Testing', icon_type: 'Bug', color: 'purple', display_order: 4 },
  { id: '5', name: 'SQL & DB Testing', icon_type: 'BarChart3', color: 'red', display_order: 5 },
  { id: '6', name: 'Performance Testing', icon_type: 'Shield', color: 'cyan', display_order: 6 },
];

const defaultAboutContent: AboutContent = {
  id: 'default',
  summary: `Hi! I’m Surya Joshi — an IT undergraduate from Tribhuvan University with a strong passion for Quality Assurance, technology, and meaningful user experiences. I build expertise in manual testing, API validation and testing, and REST APIs, while actively learning test automation with Selenium. I enjoy exploring new tools, sharing what I learn, and contributing to better product quality.`,
  approach: `I focus on practical quality assurance across UI, API and backend layers: clear test case design, careful validation, and effective communication with developers and stakeholders. I prefer hands-on learning, knowledge sharing, and incremental automation to improve product quality and reduce release risk.`,
  experience_years: 1,
  tests_written: 200,
  bugs_found: 75,
  success_rate: 99.0,
  test_coverage: 85,
  projects_delivered: 6,
};

export default function About() {
  const [about, setAbout] = useState<AboutContent>(defaultAboutContent);
  const [skills, setSkills] = useState<Skill[]>(defaultSkills);
  const [techStack, setTechStack] = useState<TechStack[]>([]);

  useEffect(() => {
    Promise.all([fetchAboutContent(), fetchSkills(), fetchTechStack()]).then(([a, s, t]) => {
      if (a) setAbout(a);
      if (s && s.length > 0) setSkills(s);
      if (t && t.length > 0) setTechStack(t);
    });
  }, []);

  const defaultTechStack = ['Selenium', 'Java', 'TestNG', 'JUnit', 'REST Assured', 'Postman', 'JIRA', 'Zoho Sprints', 'Jenkins', 'Git'];
  const tech = techStack.length > 0 ? techStack.map((t) => t.name) : defaultTechStack;

  const stats = [
    { Icon: Briefcase, value: `${about.experience_years}+`, label: about.experience_years === 1 ? 'Year in QA' : 'Years in QA' },
    { Icon: ListChecks, value: `${about.tests_written}+`, label: 'Tests written' },
    { Icon: Bug, value: `${about.bugs_found}+`, label: 'Bugs reported' },
    { Icon: FolderGit2, value: `${about.projects_delivered}+`, label: 'Projects' },
  ];

  return (
    <section id="about" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading lead="About" accent="Me" />

        <div className="grid lg:grid-cols-[1.15fr_1fr] gap-6 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
            className="space-y-6 min-w-0"
          >
            <div className="home-card p-5 sm:p-8">
              <p className="text-[15px] sm:text-[17px] leading-relaxed text-[var(--text-primary)]">{about.summary}</p>
              <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">{about.approach}</p>
            </div>

            <dl className="home-card overflow-hidden grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--card-border)]">
              {stats.map(({ Icon, value, label }) => (
                <div key={label} className="flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2 p-3.5 sm:p-5 bg-[var(--surface-raised)] dark:bg-[var(--bg-secondary)]">
                  <span className="home-icon home-icon--round w-9 h-9 shrink-0"><Icon className="w-4 h-4" /></span>
                  <div className="flex flex-col-reverse min-w-0 sm:mt-1">
                    <dt className="text-[11.5px] sm:text-xs text-[var(--text-secondary)] leading-tight mt-1">{label}</dt>
                    <dd className="text-lg sm:text-xl font-extrabold tabular-nums text-[var(--text-primary)] leading-none">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="home-card p-5 sm:p-8 min-w-0"
          >
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">Core competencies</h3>
            <ul className="mt-4 sm:mt-5 grid grid-cols-1 min-[375px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 sm:gap-2.5">
              {skills.map((skill) => {
                const Icon = iconMap[skill.icon_type] || CheckCircle2;
                return (
                  <li key={skill.id} className="flex items-center gap-2.5 sm:gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--surface-raised)] dark:bg-[var(--bg-secondary)] px-2.5 sm:px-3 py-2 sm:py-2.5 min-w-0">
                    <span className="home-icon w-7 h-7 sm:w-8 sm:h-8 rounded-lg"><Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></span>
                    <span className="text-[12.5px] sm:text-[13.5px] font-semibold leading-tight text-[var(--text-primary)] min-w-0 break-words [hyphens:auto]">{skill.name}</span>
                  </li>
                );
              })}
            </ul>

            <h3 className="mt-5 pt-5 sm:mt-7 sm:pt-6 border-t border-[var(--card-border)] text-sm font-bold text-[var(--text-primary)]">Tools I use</h3>
            <ul className="mt-3 sm:mt-4 flex flex-wrap gap-1.5 sm:gap-2">
              {tech.map((name) => (
                <li key={name}>
                  <a
                    href={TECH_DOCS[name] || `https://www.google.com/search?q=${encodeURIComponent(name + ' documentation')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${name} documentation`}
                    className="inline-flex items-center gap-1.5 sm:gap-2 h-7 sm:h-8 pl-2 pr-2.5 sm:pr-3 rounded-full border border-[var(--card-border)] bg-[var(--surface-raised)] text-[11.5px] sm:text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-line)] transition-colors"
                  >
                    <TechLogo name={name} />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Brand logo from Simple Icons, then Devicon, then a plain icon. */
function TechLogo({ name }: { name: string }) {
  const slug = TECH_SLUGS[name];
  const dev = slug === 'junit5' ? 'junit' : slug === 'vite' ? 'vitejs' : slug;
  const sources = slug
    ? (name === 'Jenkins' || name === 'Selenium'
        ? [`https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${dev}/${dev}-original.svg`, `https://cdn.simpleicons.org/${slug}`]
        : [`https://cdn.simpleicons.org/${slug}`, `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${dev}/${dev}-original.svg`])
    : [];
  const [i, setI] = useState(0);
  if (i < sources.length) {
    return <img src={sources[i]} alt="" width={16} height={16} loading="lazy" className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain" onError={() => setI(i + 1)} />;
  }
  const Fallback = name === 'TestNG' ? Zap : name === 'JUnit' ? Shield : name === 'REST Assured' ? Code2 : BarChart3;
  return <Fallback className="w-4 h-4 text-[var(--accent-primary)]" />;
}
