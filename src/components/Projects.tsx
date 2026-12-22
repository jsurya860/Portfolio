import { Star, GitFork, ArrowUpRight, Github } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchGithubRepos, FALLBACK_REPOS, type GithubRepo, GITHUB_LANG_COLORS } from '../lib/github';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';

const pretty = (name: string) => name.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

function Cover({ repo }: { repo: GithubRepo }) {
  const lang = GITHUB_LANG_COLORS[repo.language] || 'var(--accent-primary)';
  return (
    <div className="proj-cover max-sm:hidden" style={{ ['--lang' as string]: lang }} aria-hidden="true">
      <div className="proj-cover__win">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-error)] opacity-70" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-warning)] opacity-70" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] opacity-70" />
          <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-tertiary)]">
            <span className="w-2 h-2 rounded-full" style={{ background: lang }} />
            {repo.language || 'Code'}
          </span>
        </div>
        <div className="proj-cover__line w-3/4" />
        <div className="proj-cover__line w-1/2" />
        <div className="proj-cover__line w-2/3" />
      </div>
    </div>
  );
}

const Skeleton = () => (
  <div className="home-card p-3 animate-pulse">
    <div className="h-32 rounded-xl bg-[var(--accent-soft)]" />
    <div className="p-2 pt-4 space-y-2">
      <div className="h-4 w-2/3 rounded bg-[var(--card-border)]" />
      <div className="h-3 w-1/3 rounded bg-[var(--card-border)]" />
      <div className="h-3 w-full rounded bg-[var(--card-border)]" />
    </div>
  </div>
);

export default function Projects() {
  const [repos, setRepos] = useState<GithubRepo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGithubRepos('jsurya860').then((d) => {
      setRepos(d && d.length > 0 ? d : FALLBACK_REPOS);
      setLoading(false);
    });
  }, []);

  return (
    <section id="projects" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading lead="Project" accent="Exhibits" />

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} />)
            : repos.map((repo, i) => (
                <motion.a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                  className="home-card home-card--link group p-3 flex flex-col min-w-0"
                >
                  <Cover repo={repo} />
                  <div className="flex flex-col flex-1 px-2 pt-2 sm:pt-4 pb-2">
                    <h3 className="text-[15px] font-bold text-[var(--text-primary)] truncate capitalize" title={repo.name}>{pretty(repo.name)}</h3>
                    <p className="mt-0.5 text-xs font-medium text-[var(--accent-primary)]">{repo.language || 'Repository'}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-2 flex-1">
                      {repo.description || 'Building reliable software tools that help ensure applications are fast, secure, and work for every user.'}
                    </p>
                    <div className="mt-4 flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
                        View project <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                      {repo.stargazers_count >= 0 && (
                        <>
                          <span className="ml-auto inline-flex items-center gap-1 tabular-nums" title="Stars"><Star className="w-3.5 h-3.5" />{repo.stargazers_count}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums" title="Forks"><GitFork className="w-3.5 h-3.5" />{repo.forks_count}</span>
                        </>
                      )}
                    </div>
                  </div>
                </motion.a>
              ))}
        </div>

        <div className="mt-8 text-center">
          <a href="https://github.com/jsurya860" target="_blank" rel="noopener noreferrer" className="home-btn home-btn--ghost home-btn--sm">
            <Github className="w-4 h-4" /> More on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
