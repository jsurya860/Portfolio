import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  LogOut, Save, AlertCircle, X, Settings, Sun, Moon,
  Layout, User, Briefcase, Award, GraduationCap, Bug,
  Share2, Plus, Trash2, ChevronRight, Eye, ChevronLeft, Menu, HelpCircle
} from 'lucide-react';
import QuestionsAdmin from './QuestionsAdmin';
import {
  supabase, HeroContent, AboutContent, QAProject, Achievement, Education, Skill, TechStack, SocialLink, PortfolioSettings,
  fetchHeroContent, fetchAboutContent, fetchProjects, fetchAchievements, fetchEducation, fetchSkills, fetchTechStack, fetchSocialLinks, fetchPortfolioSettings,
  updateHeroContent, updateAboutContent, upsertProject, deleteProject, upsertAchievement, deleteAchievement,
  upsertEducation, deleteEducation, upsertSkill, deleteSkill, upsertTechStack, deleteTechStack,
  upsertSocialLink, deleteSocialLink, updatePortfolioSettings,
  resetHeroData, resetAboutData, resetProjectsData, resetAchievementsData, resetEducationData, resetSkillsData, resetTechStackData, resetSocialLinksData, resetSettingsData
} from '../lib/supabase';

type Tab = 'hero' | 'about' | 'achievements' | 'projects' | 'education' | 'social' | 'settings' | 'questions';

type ShowMessage = (type: 'success' | 'error', text: string) => void;

interface AdminData {
  heroContent: HeroContent | null;
  aboutContent: AboutContent | null;
  projects: QAProject[];
  achievements: Achievement[];
  education: Education[];
  skills: Skill[];
  techStack: TechStack[];
  socialLinks: SocialLink[];
  settings: PortfolioSettings | null;
}

interface AdminSetters {
  setHeroContent: React.Dispatch<React.SetStateAction<HeroContent | null>>;
  setAboutContent: React.Dispatch<React.SetStateAction<AboutContent | null>>;
  setProjects: React.Dispatch<React.SetStateAction<QAProject[]>>;
  setAchievements: React.Dispatch<React.SetStateAction<Achievement[]>>;
  setEducation: React.Dispatch<React.SetStateAction<Education[]>>;
  setSkills: React.Dispatch<React.SetStateAction<Skill[]>>;
  setTechStack: React.Dispatch<React.SetStateAction<TechStack[]>>;
  setSocialLinks: React.Dispatch<React.SetStateAction<SocialLink[]>>;
  setSettings: React.Dispatch<React.SetStateAction<PortfolioSettings | null>>;
}

const fieldLabelClass = 'text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] uppercase font-mono';
const fieldInputClass = 'w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-4 rounded-lg focus:border-brand outline-none';

function LabeledInput({ label, type = 'text', value, onChange }: {
  label: string;
  type?: string;
  value: string | number;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className={fieldLabelClass}>{label}</label>
      <input
        type={type}
        className={fieldInputClass}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function LabeledTextarea({ label, value, onChange, minHeight = '100px' }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minHeight?: string;
}) {
  return (
    <div className="space-y-3">
      <label className={fieldLabelClass}>{label}</label>
      <textarea
        className={fieldInputClass}
        style={{ minHeight }}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

export default function Admin() {
  const { isDark, toggle } = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('hero');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const checkMobile = () => {
      const isMob = window.innerWidth <= 1024;
      setIsMobile(isMob);
      if (isMob) setIsSidebarCollapsed(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Content States
  const [heroContent, setHeroContent] = useState<HeroContent | null>(null);
  const [aboutContent, setAboutContent] = useState<AboutContent | null>(null);
  const [projects, setProjects] = useState<QAProject[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [techStack, setTechStack] = useState<TechStack[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [settings, setSettings] = useState<PortfolioSettings | null>(null);

  useEffect(() => {
    loadAllContent();
  }, []);

  const loadAllContent = async () => {
    setLoading(true);
    const [h, a, p, ach, edu, s, t, soc, sett] = await Promise.all([
      fetchHeroContent(),
      fetchAboutContent(),
      fetchProjects(),
      fetchAchievements(),
      fetchEducation(),
      fetchSkills(),
      fetchTechStack(),
      fetchSocialLinks(),
      fetchPortfolioSettings()
    ]);
    setHeroContent(h);
    setAboutContent(a);
    setProjects(p);
    setAchievements(ach);
    setEducation(edu);
    setSkills(s);
    setTechStack(t);
    setSocialLinks(soc);
    setSettings(sett);
    setLoading(false);
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const SidebarItem = ({ id, label, icon: Icon }: { id: Tab, label: string, icon: React.ComponentType<{ className?: string }> }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        if (isMobile) setIsSidebarCollapsed(true);
      }}
      className={`w-full flex items-center transition-all ${activeTab === id
        ? 'bg-brand/20 text-brand border border-brand/30 shadow-[0_4px_12px_rgb(var(--accent-rgb)_/_0.15)]'
        : 'text-secondary hover:bg-brand/[0.05] hover:text-primary'
        } ${isSidebarCollapsed ? 'justify-center py-4 rounded-xl' : 'gap-3 px-4 py-3 rounded-lg'}`}
      title={isSidebarCollapsed ? label : ''}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      {!isSidebarCollapsed && <span className="font-medium truncate">{label}</span>}
      {!isSidebarCollapsed && activeTab === id && <ChevronRight className="w-4 h-4 ml-auto" />}
    </button>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-primary text-primary flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="font-mono text-sm animate-pulse">Initializing Admin System...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary text-primary flex">
      {/* Sidebar Overlay for Mobile */}
      {!isSidebarCollapsed && isMobile && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[40]"
          onClick={() => setIsSidebarCollapsed(true)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        ${isMobile ? 'fixed inset-y-0 left-0 z-[50]' : 'relative'}
        ${isSidebarCollapsed ? (isMobile ? '-translate-x-full' : 'w-24') : (isMobile ? 'translate-x-0 w-72' : 'w-64')}
        bg-primary border-r border-card 
        ${isSidebarCollapsed ? 'px-3' : 'px-6'} py-6 
        flex flex-col gap-8 transition-all duration-300 flex-shrink-0 shadow-2xl group/sidebar
      `}>
        <div className={`flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center' : 'px-2 mb-2'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 bg-brand rounded flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgb(var(--accent-rgb)_/_0.3)]">
              <Settings className="w-5 h-5 text-[var(--text-primary)]" />
            </div>
            {!isSidebarCollapsed && <h1 className="text-xl font-bold tracking-tight truncate">Admin Console</h1>}
          </div>
        </div>

        <nav className="flex flex-col gap-2 flex-grow overflow-y-auto pr-2 custom-scrollbar">
          <SidebarItem id="hero" label="Hero Section" icon={Layout} />
          <SidebarItem id="about" label="About Me" icon={User} />
          <SidebarItem id="achievements" label="Achievements" icon={Award} />
          <SidebarItem id="projects" label="Projects" icon={Briefcase} />
          <SidebarItem id="education" label="Education" icon={GraduationCap} />
          <SidebarItem id="social" label="Social Links" icon={Share2} />
          <SidebarItem id="settings" label="Site Settings" icon={Settings} />
          <SidebarItem id="questions" label="Daily Questions" icon={HelpCircle} />
        </nav>

        <div className="pt-6 border-t border-card">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center transition-all text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-xl ${isSidebarCollapsed ? 'justify-center py-4' : 'gap-3 px-4 py-3'}`}
            title={isSidebarCollapsed ? 'Sign Out' : ''}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!isSidebarCollapsed && <span className="font-medium">Sign Out</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow flex flex-col h-screen overflow-hidden min-w-0">
        {/* Header */}
        <header className="flex-shrink-0 h-20 border-b border-card flex items-center justify-between px-6 md:px-8 bg-primary/90 backdrop-blur-xl z-20 min-w-0 shadow-sm sticky top-0">
          <div className="flex items-center gap-4 min-w-0 w-full overflow-hidden">
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 hover:bg-brand/[0.05] rounded-lg text-secondary hover:text-primary transition-all flex-shrink-0 group active:scale-95"
              title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {isSidebarCollapsed ?
                <Menu className="w-5 h-5 group-hover:text-brand transition-colors" /> :
                <ChevronLeft className="w-5 h-5 group-hover:text-brand transition-colors" />
              }
            </button>

            <div className="flex flex-col justify-center overflow-hidden min-w-0">
              <h2 className="text-lg md:text-xl font-bold uppercase tracking-wider truncate text-primary">
                {activeTab} Management
              </h2>
            </div>

            <div className="ml-auto flex items-center gap-3 flex-shrink-0">
              {saving && (
                <div className="flex items-center gap-3 px-3 py-1.5 bg-brand/10 border border-brand/20 rounded-full">
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
                  </div>
                  <span className="text-xs font-mono text-brand tracking-wider hidden sm:inline">SYNCING_DATA...</span>
                </div>
              )}
              <button
                onClick={toggle}
                className="p-2 rounded-lg hover:bg-brand/[0.08] text-secondary hover:text-[var(--accent-hover)] dark:hover:text-brand transition-all"
                title={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-grow overflow-y-auto p-4 md:p-8 lg:p-12 relative bg-gradient-to-br from-[var(--bg-primary)] dark:from-[var(--bg-primary)] to-[var(--bg-tertiary)] dark:to-[var(--bg-secondary)]">
          {message && (
            <div className={`fixed top-24 right-8 z-50 p-4 rounded-lg flex items-center gap-3 shadow-2xl transition-all ${message.type === 'success' ? 'bg-[var(--bg-tertiary)] border border-brand text-[var(--text-primary)]' : 'bg-red-900/90 border border-red-500 text-red-100'
              }`}>
              <AlertCircle className="w-5 h-5" />
              {message.text}
            </div>
          )}

          {activeTab === 'questions' ? (
            <QuestionsAdmin showMessage={showMessage} setSaving={setSaving} />
          ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8 lg:gap-12 max-w-[1600px] mx-auto px-2 md:px-4">
            {/* Editor Side */}
            <div className="space-y-6 md:space-y-8">
              <SectionEditor
                activeTab={activeTab}
                data={{ heroContent, aboutContent, projects, achievements, education, skills, techStack, socialLinks, settings }}
                setData={{ setHeroContent, setAboutContent, setProjects, setAchievements, setEducation, setSkills, setTechStack, setSocialLinks, setSettings }}
                showMessage={showMessage}
                setSaving={setSaving}
                refresh={loadAllContent}
              />
            </div>

            {/* Preview Side */}
            <div className="space-y-6 md:space-y-8">
              <div className="sticky top-0">
                <div className="flex items-center gap-2 mb-4 text-secondary font-mono text-xs uppercase tracking-widest">
                  <Eye className="w-4 h-4" />
                  Live Preview
                </div>
                <div className="bg-primary rounded-xl border border-card p-6 md:p-8 max-h-[calc(100vh-200px)] h-auto overflow-y-auto shadow-inner custom-scrollbar sticky top-4 mb-8">
                  <SectionPreview activeTab={activeTab} data={{ heroContent, aboutContent, projects, achievements, education, skills, techStack, socialLinks, settings }} />
                </div>
              </div>
            </div>
          </div>
          )}
        </main>
      </div>
    </div>
  );
}

// --- Sub-components ---

function SectionEditor({ activeTab, data, setData, showMessage, setSaving, refresh }: {
  activeTab: Tab;
  data: AdminData;
  setData: AdminSetters;
  showMessage: ShowMessage;
  setSaving: (saving: boolean) => void;
  refresh: () => void;
}) {
  const handleSave = async <T,>(fn: (payload: Partial<T>) => Promise<T | null>, payload: Partial<T> | null, stateSetter?: (value: T) => void) => {
    if (!payload) return;
    setSaving(true);
    const result = await fn(payload);
    setSaving(false);
    if (result) {
      if (stateSetter) stateSetter(result);
      showMessage('success', 'Changes saved and deployed successfully!');
    } else {
      showMessage('error', 'Critical failure: Synchronization error.');
    }
  };

  const handleReset = async (fn: () => Promise<boolean>, label: string) => {
    if (confirm(`Are you sure you want to reset all ${label} data to defaults? This will permanently delete your custom entries.`)) {
      setSaving(true);
      const success = await fn();
      setSaving(false);
      if (success) {
        showMessage('success', `${label} reset to defaults.`);
        refresh();
      } else {
        showMessage('error', `Failed to reset ${label}.`);
      }
    }
  };

  switch (activeTab) {
    case 'hero':
      return (
        <div className="bg-secondary rounded-xl p-6 md:p-8 border border-card space-y-6 shadow-xl hover:border-gray-600/50 transition-all duration-300">
          <LabeledInput
            label="Headline"
            value={data.heroContent?.headline || ''}
            onChange={v => setData.setHeroContent(data.heroContent ? { ...data.heroContent, headline: v } : null)}
          />
          <LabeledInput
            label="Subheadline"
            value={data.heroContent?.subheadline || ''}
            onChange={v => setData.setHeroContent(data.heroContent ? { ...data.heroContent, subheadline: v } : null)}
          />
          <LabeledTextarea
            label="Main Description"
            minHeight="120px"
            value={data.heroContent?.description || ''}
            onChange={v => setData.setHeroContent(data.heroContent ? { ...data.heroContent, description: v } : null)}
          />
          <div className="grid grid-cols-2 gap-4">
            <LabeledInput
              label="CTA Text"
              value={data.heroContent?.cta_text || ''}
              onChange={v => setData.setHeroContent(data.heroContent ? { ...data.heroContent, cta_text: v } : null)}
            />
            <LabeledInput
              label="Button Text"
              value={data.heroContent?.cta_button_text || ''}
              onChange={v => setData.setHeroContent(data.heroContent ? { ...data.heroContent, cta_button_text: v } : null)}
            />
          </div>
          <div className="flex gap-4 pt-4">
            <button
              onClick={() => handleSave(updateHeroContent, data.heroContent)}
              className="flex-grow py-4 bg-brand text-[var(--on-accent)] font-bold rounded-lg hover:bg-brand transition-colors flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" /> Deploy Hero Changes
            </button>
            <button
              onClick={() => handleReset(resetHeroData, 'Hero')}
              className="p-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
              title="Reset to Defaults"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      );
    case 'about':
      return (
        <div className="bg-secondary rounded-xl p-6 md:p-8 border border-card space-y-6 shadow-xl hover:border-gray-600/50 transition-all duration-300">
          <LabeledTextarea
            label="Profile Summary"
            value={data.aboutContent?.summary || ''}
            onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, summary: v } : null)}
          />
          <LabeledTextarea
            label="Testing Approach"
            value={data.aboutContent?.approach || ''}
            onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, approach: v } : null)}
          />
          <div className="grid grid-cols-2 gap-4">
            <LabeledInput
              label="Exp Years" type="number"
              value={data.aboutContent?.experience_years || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, experience_years: parseInt(v) || 0 } : null)}
            />
            <LabeledInput
              label="Success Rate (%)" type="number"
              value={data.aboutContent?.success_rate || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, success_rate: parseFloat(v) || 0 } : null)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <LabeledInput
              label="Tests Written" type="number"
              value={data.aboutContent?.tests_written || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, tests_written: parseInt(v) || 0 } : null)}
            />
            <LabeledInput
              label="Bugs Found" type="number"
              value={data.aboutContent?.bugs_found || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, bugs_found: parseInt(v) || 0 } : null)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <LabeledInput
              label="Test Coverage (%)" type="number"
              value={data.aboutContent?.test_coverage || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, test_coverage: parseFloat(v) || 0 } : null)}
            />
            <LabeledInput
              label="Projects Delivered" type="number"
              value={data.aboutContent?.projects_delivered || 0}
              onChange={v => setData.setAboutContent(data.aboutContent ? { ...data.aboutContent, projects_delivered: parseInt(v) || 0 } : null)}
            />
          </div>
          <div className="pt-8 border-t border-card space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-secondary uppercase font-mono tracking-widest">Core Competencies</h4>
                <button
                  onClick={() => handleReset(resetSkillsData, 'Skills')}
                  className="px-3 py-1 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg text-xs font-mono transition-all"
                >
                  RESET SKILLS
                </button>
              </div>
              <CRUDList
                items={data.skills}
                onUpsert={upsertSkill}
                onDelete={deleteSkill}
                refresh={() => fetchSkills().then(setData.setSkills)}
                fields={['name', 'icon_type', 'color', 'display_order']}
                label="Core Skill"
                showMessage={showMessage}
                setSaving={setSaving}
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-secondary uppercase font-mono tracking-widest">Technology Stack</h4>
                <button
                  onClick={() => handleReset(resetTechStackData, 'Tech Stack')}
                  className="px-3 py-1 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg text-xs font-mono transition-all"
                >
                  RESET TECH
                </button>
              </div>
              <CRUDList
                items={data.techStack}
                onUpsert={upsertTechStack}
                onDelete={deleteTechStack}
                refresh={() => fetchTechStack().then(setData.setTechStack)}
                fields={['name']}
                label="Tech Stack Item"
                showMessage={showMessage}
                setSaving={setSaving}
              />
            </div>
          </div>

          <div className="flex gap-4 pt-6 border-t border-card">
            <button
              onClick={() => handleSave(updateAboutContent, data.aboutContent)}
              className="flex-grow py-4 bg-[var(--accent-hover)] text-[var(--on-accent)] font-bold rounded-lg hover:bg-[var(--accent-hover)] transition-colors flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" /> Sync About Section
            </button>
            <button
              onClick={() => handleReset(resetAboutData, 'About')}
              className="p-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
              title="Reset to Defaults"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      );
    case 'projects':
      return (
        <div className="space-y-4">
          <CRUDList
            items={data.projects}
            onUpsert={upsertProject}
            onDelete={deleteProject}
            refresh={() => fetchProjects().then(setData.setProjects)}
            fields={['ticket_id', 'name', 'role', 'status', 'outcome', 'icon_type', 'color']}
            label="Project"
            showMessage={showMessage}
            setSaving={setSaving}
          />
          <button
            onClick={() => handleReset(resetProjectsData, 'Projects')}
            className="w-full py-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all text-xs font-mono uppercase tracking-widest border border-red-500/20"
          >
            Reset All Projects to Demo
          </button>
        </div>
      );
    case 'achievements':
      return (
        <div className="space-y-4">
          <CRUDList
            items={data.achievements}
            onUpsert={upsertAchievement}
            onDelete={deleteAchievement}
            refresh={() => fetchAchievements().then(setData.setAchievements)}
            fields={['title', 'metric', 'description', 'status', 'icon_type', 'color', 'display_order']}
            defaults={{ status: 'COMPLETED', icon_type: 'Award', color: 'blue', display_order: 1 }}
            label="Achievement"
            showMessage={showMessage}
            setSaving={setSaving}
          />
          <button
            onClick={() => handleReset(resetAchievementsData, 'Achievements')}
            className="w-full py-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all text-xs font-mono uppercase tracking-widest border border-red-500/20"
          >
            Reset All Achievements to Demo
          </button>
        </div>
      );
    case 'education':
      return (
        <div className="space-y-4">
          <CRUDList
            items={data.education}
            onUpsert={upsertEducation}
            onDelete={deleteEducation}
            refresh={() => fetchEducation().then(setData.setEducation)}
            fields={['title', 'subtitle', 'institution', 'date', 'type', 'icon_type', 'color', 'display_order']}
            defaults={{ type: 'course', icon_type: 'GraduationCap', color: 'cyan', display_order: 1 }}
            label="Timeline Item"
            showMessage={showMessage}
            setSaving={setSaving}
          />
          <button
            onClick={() => handleReset(resetEducationData, 'Education')}
            className="w-full py-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all text-xs font-mono uppercase tracking-widest border border-red-500/20"
          >
            Reset Education Timeline
          </button>
        </div>
      );
    case 'social':
      return (
        <div className="space-y-4">
          <CRUDList
            items={data.socialLinks}
            onUpsert={upsertSocialLink}
            onDelete={deleteSocialLink}
            refresh={() => fetchSocialLinks().then(setData.setSocialLinks)}
            fields={['platform', 'url', 'icon_type', 'display_order']}
            defaults={{ platform: 'Twitter', icon_type: 'Twitter', display_order: 1 }}
            label="Social Link"
            showMessage={showMessage}
            setSaving={setSaving}
          />
          <button
            onClick={() => handleReset(resetSocialLinksData, 'Social Links')}
            className="w-full py-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all text-xs font-mono uppercase tracking-widest border border-red-500/20"
          >
            Reset Social Links
          </button>
        </div>
      );
    case 'settings':
      return (
        <div className="bg-secondary rounded-xl p-8 border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <LabeledInput
              label="Site Title (Primary)"
              value={data.settings?.site_title || ''}
              onChange={v => setData.setSettings(data.settings ? { ...data.settings, site_title: v } : null)}
            />
            <LabeledInput
              label="Site Title (Alternate)"
              value={data.settings?.site_title_alternate || ''}
              onChange={v => setData.setSettings(data.settings ? { ...data.settings, site_title_alternate: v } : null)}
            />
          </div>
          <LabeledInput
            label="Site Description"
            value={data.settings?.site_description || ''}
            onChange={v => setData.setSettings(data.settings ? { ...data.settings, site_description: v } : null)}
          />
          <LabeledInput
            label="Public Email"
            value={data.settings?.email || ''}
            onChange={v => setData.setSettings(data.settings ? { ...data.settings, email: v } : null)}
          />
          <div className="flex gap-4">
            <button
              onClick={() => handleSave(updatePortfolioSettings, data.settings)}
              className="flex-grow py-4 bg-[var(--accent-hover)] text-[var(--on-accent)] font-bold rounded-lg hover:bg-[var(--accent-hover)] transition-colors flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" /> Update Global Settings
            </button>
            <button
              onClick={() => handleReset(resetSettingsData, 'Settings')}
              className="p-4 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
              title="Reset Settings"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      );
    default:
      return null;
  }
}

function CRUDList<T extends { id: string }>({ items, onUpsert, onDelete, refresh, fields, label, showMessage, setSaving, defaults = {} }: {
  items: T[];
  onUpsert: (item: Partial<T>) => Promise<T | null>;
  onDelete: (id: string) => Promise<boolean>;
  refresh: () => void;
  fields: string[];
  label: string;
  showMessage: ShowMessage;
  setSaving: (saving: boolean) => void;
  defaults?: Partial<T>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string | number>>({});

  const handleEdit = (item: T) => {
    setEditingId(item.id);
    setFormData(item as unknown as Record<string, string | number>);
  };

  const handleCreate = () => {
    setEditingId('new');
    setFormData({ ...defaults } as unknown as Record<string, string | number>);
  };

  const handleSubmit = async () => {
    if (setSaving) setSaving(true);
    try {
      const res = await onUpsert(formData as Partial<T>);
      if (res) {
        setEditingId(null);
        refresh();
        if (showMessage) showMessage('success', `${label} synchronization successful.`);
      } else {
        if (showMessage) showMessage('error', `Critical failure: Could not save ${label.toLowerCase()}.`);
      }
    } catch {
      if (showMessage) showMessage('error', `Network error while saving ${label.toLowerCase()}.`);
    } finally {
      if (setSaving) setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(`Permanently delete this ${label.toLowerCase()}?`)) {
      if (setSaving) setSaving(true);
      try {
        const res = await onDelete(id);
        if (res) {
          refresh();
          if (showMessage) showMessage('success', `${label} deleted successfully.`);
        } else {
          if (showMessage) showMessage('error', `Failed to delete ${label.toLowerCase()}.`);
        }
      } catch {
        if (showMessage) showMessage('error', `Network error while deleting ${label.toLowerCase()}.`);
      } finally {
        if (setSaving) setSaving(false);
      }
    }
  };

  return (
    <div className="bg-secondary rounded-xl p-8 border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)]">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-bold text-primary">{label}s Management</h3>
        <button onClick={handleCreate} className="px-4 py-2 bg-brand text-[var(--on-accent)] rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-brand transition-all">
          <Plus className="w-4 h-4" /> Add New
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const row = item as unknown as Record<string, unknown>;
          const primary = String(row[fields[1]] ?? row[fields[0]] ?? '');
          const secondary = String(row[fields[0]] ?? '');
          return (
          <div key={item.id} className="bg-primary border border-card p-4 rounded-xl flex items-center justify-between group hover:border-brand/30 transition-all overflow-hidden">
            <div className="flex-grow min-w-0">
              <div className="font-bold text-primary truncate pr-4" title={primary}>
                {primary}
              </div>
              <div className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] font-mono mt-1 opacity-60 truncate">
                {secondary !== primary ? secondary : item.id.slice(0, 8)}
              </div>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button onClick={() => handleEdit(item)} className="p-2 text-secondary hover:text-brand hover:bg-brand/10 rounded-lg transition-all">
                <Settings className="w-5 h-5" />
              </button>
              <button onClick={() => handleDelete(item.id)} className="p-2 text-secondary hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
          );
        })}

        {items.length === 0 && (
          <div className="text-center py-8 text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] italic text-sm border-2 border-dashed border-card rounded-xl">
            No {label.toLowerCase()}s found.
          </div>
        )}
      </div>

      {editingId && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-6">
          <div className="bg-secondary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] rounded-2xl p-8 w-full max-w-lg shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-center mb-8">
              <h4 className="text-2xl font-bold">{editingId === 'new' ? `Create ${label}` : `Edit ${label}`}</h4>
              <button onClick={() => setEditingId(null)} className="p-2 hover:bg-brand/[0.05] rounded-full"><X /></button>
            </div>

            <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
              {fields.map((f: string) => (
                <div key={f} className="space-y-1.5">
                  <label className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] font-mono uppercase tracking-wider">{f.replace('_', ' ')}</label>
                  {f === 'icon_type' ? (
                    <select
                      className="w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-4 rounded-xl text-sm focus:border-brand outline-none transition-all appearance-none"
                      value={formData[f] || ''}
                      onChange={e => setFormData({ ...formData, [f]: e.target.value })}
                    >
                      <option value="" disabled>Select Icon</option>
                      {['CheckCircle2', 'Code2', 'Shield', 'Zap', 'Bug', 'BarChart3', 'Award', 'GraduationCap', 'Share2', 'Twitter', 'Linkedin', 'Github', 'Mail', 'Facebook', 'Instagram', 'Youtube', 'Globe', 'Database', 'Server', 'Terminal', 'Cpu', 'Cloud', 'Smartphone', 'Layers', 'Box', 'Monitor', 'GitBranch'].map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : f === 'color' ? (
                    <select
                      className="w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-4 rounded-xl text-sm focus:border-brand outline-none transition-all appearance-none"
                      value={formData[f] || ''}
                      onChange={e => setFormData({ ...formData, [f]: e.target.value })}
                    >
                      <option value="" disabled>Select Color</option>
                      {['green', 'blue', 'yellow', 'purple', 'red', 'cyan'].map(opt => (
                        <option key={opt} value={opt} style={{ color: opt === 'yellow' ? '#EAB308' : opt }}>{opt.toUpperCase()}</option>
                      ))}
                    </select>
                  ) : f === 'status' ? (
                    <select
                      className="w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-4 rounded-xl text-sm focus:border-brand outline-none transition-all appearance-none"
                      value={formData[f] || ''}
                      onChange={e => setFormData({ ...formData, [f]: e.target.value })}
                    >
                      <option value="" disabled>Select Status</option>
                      {['PASSED', 'FAILED', 'IN_PROGRESS', 'COMPLETED', 'PENDING', 'STABLE'].map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.includes('order') || f.includes('rate') || f.includes('written') || f.includes('found') || f.includes('coverage') ? 'number' : 'text'}
                      className="w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-4 rounded-xl text-sm focus:border-brand outline-none transition-all"
                      value={formData[f] || ''}
                      onChange={e => setFormData({
                        ...formData,
                        [f]: (f.includes('order') || f.includes('rate') || f.includes('written') || f.includes('found') || f.includes('coverage'))
                          ? (parseFloat(e.target.value) || 0)
                          : e.target.value
                      })}
                      placeholder={`Enter ${f.replace('_', ' ')}`}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-4 mt-10">
              <button onClick={() => setEditingId(null)} className="flex-grow py-4 bg-secondary text-[var(--text-secondary)] dark:text-[var(--text-primary)] font-bold rounded-xl hover:bg-secondary transition-all">Cancel</button>
              <button onClick={handleSubmit} className="flex-grow py-4 bg-brand text-[var(--on-accent)] font-bold rounded-xl hover:bg-brand transition-all">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const previewColorMap: Record<string, { bg: string; border: string; text: string }> = {
  green:  { bg: 'bg-brand/10',  border: 'border-brand/25', text: 'text-brand' },
  red:    { bg: 'bg-red-500/10',      border: 'border-red-500/25',     text: 'text-red-600 dark:text-red-400' },
  blue:   { bg: 'bg-brand2/10',     border: 'border-brand2/25',    text: 'text-brand2' },
  purple: { bg: 'bg-brand2/10',   border: 'border-brand2/25',  text: 'text-brand2' },
  cyan:   { bg: 'bg-brand2/10',     border: 'border-brand2/25',    text: 'text-brand2' },
  yellow: { bg: 'bg-yellow-500/10',   border: 'border-yellow-500/25',  text: 'text-yellow-400' },
};

const previewStatusColors: Record<string, string> = {
  PASSED:      'text-brand border-brand/30 bg-brand/10',
  FAILED:      'text-red-600 dark:text-red-400 border-red-400/30 bg-red-500/10',
  IN_PROGRESS: 'text-yellow-400 border-yellow-400/30 bg-yellow-500/10',
  CRITICAL:    'text-red-600 dark:text-red-400 border-red-400/30 bg-red-500/10',
  HIGH:        'text-yellow-400 border-yellow-400/30 bg-yellow-500/10',
  MEDIUM:      'text-brand2 border-brand2/30 bg-brand2/10',
};

function SectionPreview({ activeTab, data }: { activeTab: Tab; data: AdminData }) {
  switch (activeTab) {
    case 'hero':
      return (
        <div className="bg-primary rounded-xl overflow-hidden p-6 space-y-4">
          {/* Online badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-color)] dark:border-[rgb(var(--accent-rgb)_/_0.25)] bg-card w-fit">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-hover)] animate-pulse" />
            <span className="text-[10px] font-mono font-semibold text-[var(--text-secondary)] dark:text-[var(--accent-primary)] tracking-widest uppercase">QA System · Online</span>
          </div>
          {/* Name */}
          <div>
            <h1 className="text-3xl font-black tracking-tight text-primary leading-none">
              {data.heroContent?.headline || 'Surya Joshi'}
              <span className="inline-block w-[3px] h-[0.85em] bg-accent-primary ml-1 align-middle" />
            </h1>
            <div className="mt-1 text-sm font-mono font-semibold text-accent-primary tracking-wide">
              {data.heroContent?.subheadline || 'QA Engineer'}
            </div>
          </div>
          {/* Status ticker */}
          <div className="flex items-center gap-2 font-mono text-xs border border-card bg-card rounded-xl px-4 py-2 w-fit">
            <span className="text-[10px] text-accent-primary">▶</span>
            <span className="text-[var(--accent-hover)] font-medium">Running test suite...</span>
          </div>
          {/* Description */}
          <p className="text-sm text-secondary leading-relaxed">
            {data.heroContent?.description}
          </p>
          {/* CTAs */}
          <div className="flex flex-wrap gap-3">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent-primary text-white rounded-xl font-bold text-sm shadow-[0_0_16px_rgb(var(--accent-rgb)_/_0.3)]">
              <Bug className="w-4 h-4" />{data.heroContent?.cta_text || 'Raise a Ticket'}
            </div>
            <div className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.15)] text-[var(--text-primary)] dark:text-[var(--text-primary)] rounded-xl font-bold text-sm">
              {data.heroContent?.cta_button_text || 'View Test Report'}
            </div>
          </div>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { label: 'Test Coverage', value: '92%', hex: 'var(--accent-primary)' },
              { label: 'Bugs Resolved', value: '150+', hex: '#f59e0b' },
              { label: 'Automation', value: '40%↑', hex: 'var(--accent-secondary)' },
            ].map(s => (
              <div key={s.label} className="rounded-xl border border-card bg-card p-3 text-center">
                <div className="text-lg font-black font-mono" style={{ color: s.hex }}>{s.value}</div>
                <div className="text-[10px] font-mono text-[var(--accent-hover)] dark:text-[var(--text-secondary)] mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'about':
      return (
        <div className="bg-primary rounded-xl p-6 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Heading */}
          <h2 className="text-2xl font-black tracking-tight text-primary">
            About <span className="text-accent-primary">Me</span>
          </h2>
          {/* Summary */}
          <div className="bg-card border border-card rounded-2xl p-5">
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] uppercase tracking-widest mb-2">Summary</h4>
            <p className="text-sm text-[var(--text-secondary)] dark:text-[var(--text-primary)] leading-relaxed">{data.aboutContent?.summary}</p>
          </div>
          {/* Approach */}
          <div className="bg-card border border-card rounded-2xl p-5">
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] uppercase tracking-widest mb-2">Approach</h4>
            <p className="text-sm text-[var(--text-secondary)] dark:text-[var(--text-primary)] leading-relaxed">{data.aboutContent?.approach}</p>
          </div>
          {/* Core Competencies */}
          <div className="bg-card border border-card rounded-2xl p-5">
            <h3 className="text-sm font-bold mb-4 text-primary">Core Competencies</h3>
            <div className="grid grid-cols-2 gap-2">
              {data.skills.map((skill: Skill) => (
                <div key={skill.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-primary)] dark:bg-[rgba(255,255,255,0.03)] border border-card">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${previewColorMap[skill.color]?.text || 'text-brand'}`} style={{ backgroundColor: 'currentColor' }} />
                  <span className="text-xs font-medium text-[var(--text-primary)] dark:text-[var(--text-primary)] truncate">{skill.name}</span>
                </div>
              ))}
            </div>
            {/* Tech Stack */}
            <div className="mt-5 pt-4 border-t border-card">
              <h4 className="text-xs font-semibold text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] uppercase tracking-widest mb-3">Tech Stack</h4>
              <div className="flex flex-wrap gap-1.5">
                {data.techStack.map((tech: TechStack) => (
                  <span key={tech.id} className="px-2.5 py-1 bg-[var(--bg-primary)] dark:bg-[rgba(255,255,255,0.05)] border border-card rounded-lg text-xs text-[var(--text-primary)] dark:text-[var(--text-primary)]">{tech.name}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );

    case 'achievements':
      return (
        <div className="bg-secondary rounded-xl p-6 overflow-y-auto custom-scrollbar space-y-4">
          <h2 className="text-2xl font-black tracking-tight text-primary">
            Key <span className="text-accent-primary">Achievements</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.achievements.map((a: Achievement) => {
              const c = previewColorMap[a.color] || previewColorMap.blue;
              return (
                <div key={a.id} className={`group bg-card border border-card rounded-2xl p-5 hover:border-[var(--border-color)] dark:hover:border-[rgba(255,255,255,0.12)] transition-all`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className={`${c.text} p-2 rounded-xl ${c.bg}`}>
                      <Award className="w-4 h-4" />
                    </div>
                    <div className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${c.bg} border ${c.border} ${c.text}`}>{a.status}</div>
                  </div>
                  <h3 className="text-sm font-bold mb-1 text-primary">{a.title}</h3>
                  <div className={`text-lg font-black mb-2 ${c.text}`}>{a.metric}</div>
                  <p className="text-xs text-secondary leading-relaxed">{a.description}</p>
                </div>
              );
            })}
          </div>
          {/* Impact summary bar */}
          <div className="bg-card border border-card rounded-2xl p-5">
            <h4 className="text-xs font-semibold text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] uppercase tracking-widest mb-4">Impact Summary</h4>
            <div className="grid grid-cols-4 gap-4 text-center">
              <div><div className="text-xl font-black text-accent-primary">{data.aboutContent?.tests_written?.toLocaleString()}+</div><div className="text-[10px] text-[var(--text-secondary)]">Test Cases</div></div>
              <div><div className="text-xl font-black text-primary">{data.aboutContent?.test_coverage}%</div><div className="text-[10px] text-[var(--text-secondary)]">Coverage</div></div>
              <div><div className="text-xl font-black text-primary">{data.aboutContent?.projects_delivered}+</div><div className="text-[10px] text-[var(--text-secondary)]">Projects</div></div>
              <div><div className="text-xl font-black text-primary">{data.aboutContent?.success_rate}%</div><div className="text-[10px] text-[var(--text-secondary)]">Defect Detection</div></div>
            </div>
          </div>
        </div>
      );

    case 'projects':
      return (
        <div className="bg-secondary rounded-xl p-6 overflow-y-auto custom-scrollbar space-y-4">
          <h2 className="text-2xl font-black tracking-tight text-primary">
            Project <span className="text-accent-primary">Portfolio</span>
          </h2>
          <div className="space-y-4">
            {data.projects.map((p: QAProject) => {
              const c = previewColorMap[p.color] || previewColorMap.blue;
              const priorityStyle = previewStatusColors[p.priority] || previewStatusColors.MEDIUM;
              const statusStyle = previewStatusColors[p.status] || previewStatusColors.PASSED;
              return (
                <div key={p.id} className="group bg-card border border-card rounded-2xl p-5 hover:border-[var(--border-color)] dark:hover:border-[rgba(255,255,255,0.12)] transition-all">
                  <div className="flex items-start gap-4 mb-3">
                    <div className={`w-10 h-10 ${c.bg} border ${c.border} ${c.text} rounded-xl flex items-center justify-center shrink-0`}>
                      <Layout className="w-5 h-5" />
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[var(--accent-hover)] font-mono text-[10px] px-1.5 py-0.5 bg-brand/10 rounded border border-brand/20">{p.ticket_id}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityStyle}`}>{p.priority}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusStyle}`}>{p.status}</span>
                      </div>
                      <h3 className="text-sm font-bold text-primary">{p.name}</h3>
                      <div className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">{p.role}</div>
                    </div>
                  </div>
                  <div className="bg-brand/[0.06] border border-brand/20 rounded-xl p-3 text-xs text-brand mb-3">
                    {p.outcome}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(p.tools || []).slice(0, 4).map((tool: string) => (
                      <span key={tool} className="px-2 py-0.5 bg-card border border-card rounded-lg text-[10px] text-secondary">{tool}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );

    case 'education':
      return (
        <div className="bg-primary rounded-xl p-6 overflow-y-auto custom-scrollbar space-y-4">
          <h2 className="text-2xl font-black tracking-tight text-primary">
            Education & <span className="text-accent-primary">Timeline</span>
          </h2>
          <div className="relative">
            <div className="absolute left-3 top-0 bottom-0 w-px bg-[rgba(255,255,255,0.1)] dark:bg-[rgba(255,255,255,0.06)]" />
            <div className="space-y-6">
              {data.education.map((edu: Education) => {
                const c = previewColorMap[edu.color] || previewColorMap.blue;
                return (
                  <div key={edu.id} className="relative flex items-start gap-5 pl-8">
                    <div className={`absolute left-1.5 top-3 w-3 h-3 ${c.text} rounded-full border-2 border-[var(--bg-primary)] dark:border-[var(--bg-primary)] shadow-[0_0_8px_currentColor]`} style={{ backgroundColor: 'currentColor' }} />
                    <div className={`group p-5 bg-card border border-card rounded-2xl hover:bg-[var(--bg-tertiary)] dark:hover:bg-[rgba(255,255,255,0.05)] hover:border-[var(--border-color)] dark:hover:border-[rgba(255,255,255,0.12)] transition-all w-full`}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`p-2 rounded-xl ${c.bg} ${c.text}`}>
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-[var(--text-secondary)] font-mono">{edu.date}</span>
                        <span className="text-[10px] text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] font-mono uppercase ml-auto">{edu.type}</span>
                      </div>
                      <h3 className="text-sm font-bold text-primary mb-1">{edu.title}</h3>
                      <div className={`text-xs ${c.text} font-semibold mb-2`}>{edu.subtitle}</div>
                      <div className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] border-l border-card pl-3">{edu.institution}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );

    case 'social':
      return (
        <div className="bg-primary rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-black tracking-tight text-primary">
            Social <span className="text-accent-primary">Links</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.socialLinks.map((link: SocialLink) => (
              <div key={link.id} className="flex items-center gap-4 p-4 bg-card border border-card rounded-2xl hover:border-[var(--border-color)] dark:hover:border-[rgba(255,255,255,0.12)] hover:bg-[var(--bg-tertiary)] dark:hover:bg-[rgba(255,255,255,0.05)] transition-all group">
                <div className="w-10 h-10 bg-card rounded-xl flex items-center justify-center border border-card group-hover:border-[var(--border-color)] dark:group-hover:border-brand/30 text-secondary group-hover:text-[var(--accent-hover)] dark:group-hover:text-brand transition-all">
                  <Share2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-primary">{link.platform}</div>
                  <div className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] truncate">{link.url}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'settings':
      return (
        <div className="bg-primary rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-black tracking-tight text-primary">
            Site <span className="text-accent-primary">Settings</span>
          </h2>
          <div className="border border-card rounded-2xl overflow-hidden shadow-lg">
            {/* Mock browser chrome */}
            <div className="bg-secondary border-b border-card p-3 flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-400/40 border border-red-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/40 border border-yellow-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-brand/40 border border-brand/50" />
              </div>
              <div className="flex-grow bg-primary rounded-md py-1 px-3 text-[10px] text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] font-mono text-center truncate border border-card">
                https://surya-portfolio.dev
              </div>
            </div>
            {/* Mock page content */}
            <div className="bg-primary p-8 text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-hover)]" />
                <span className="text-[10px] font-mono text-brand">QA System · Online</span>
              </div>
              <h1 className="text-2xl font-black text-primary">{data.settings?.site_title}</h1>
              <p className="text-secondary text-sm max-w-sm mx-auto">{data.settings?.site_description}</p>
              <div className="pt-6 border-t border-card">
                <p className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] font-mono">Contact: {data.settings?.email}</p>
              </div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
