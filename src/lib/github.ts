export interface GithubRepo {
  id: number;
  name: string;
  description: string;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string;
  topics: string[];
  updated_at: string;
  fork: boolean;
}

export const FEATURED_REPOS = [
  'Fake-filler',
  'mobiletestautomation',
  'Manual-Testing-Project',
  'Attendance-Management-System'
];

/** Shown when the GitHub API can't be reached (rate limit, offline). Counts unknown: -1. */
export const FALLBACK_REPOS: GithubRepo[] = [
  { id: 1, name: 'Fake-filler', description: '', html_url: 'https://github.com/jsurya860/Fake-filler', stargazers_count: -1, forks_count: -1, language: 'TypeScript', topics: [], updated_at: '', fork: false },
  { id: 2, name: 'mobiletestautomation', description: '', html_url: 'https://github.com/jsurya860/mobiletestautomation', stargazers_count: -1, forks_count: -1, language: 'Java', topics: [], updated_at: '', fork: false },
  { id: 3, name: 'Manual-Testing-Project', description: '', html_url: 'https://github.com/jsurya860/Manual-Testing-Project', stargazers_count: -1, forks_count: -1, language: '', topics: [], updated_at: '', fork: false },
  { id: 4, name: 'Attendance-Management-System', description: 'Attendance Management System using php and mysql', html_url: 'https://github.com/jsurya860/Attendance-Management-System', stargazers_count: -1, forks_count: -1, language: 'PHP', topics: [], updated_at: '', fork: false },
];

export async function fetchGithubRepos(username: string): Promise<GithubRepo[]> {
  try {
    const response = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`
    );
    
    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.statusText}`);
    }
    
    const repos: GithubRepo[] = await response.json();
    
    // CASE-INSENSITIVE FILTER: Match repos regardless of capitalization
    const featuredLower = FEATURED_REPOS.map(r => r.toLowerCase());
    const filtered = repos
      .filter(repo => featuredLower.includes(repo.name.toLowerCase()))
      .sort((a, b) => b.stargazers_count - a.stargazers_count);

    return filtered;
  } catch (error) {
    console.error('Error fetching GitHub repos:', error);
    return [];
  }
}

export const GITHUB_LANG_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Java: '#b07219',
  Python: '#3572A5',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Vue: '#41b883',
  React: '#61dafb',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Go: '#00ADD8',
};
