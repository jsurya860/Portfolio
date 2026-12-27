import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { supabase } from './lib/supabase';
import { useIsMobile } from './lib/useMediaQuery';
import Hero from './components/Hero';
import FaviconAnimator from './components/FaviconAnimator';
import SmoothScroll from './components/SmoothScroll';
import About from './components/About';
import Achievements from './components/Achievements';
import Projects from './components/Projects';
import PracticeSection from './components/PracticeSection';
import Certifications from './components/Certifications';
import Contact from './components/Contact';
import Footer from './components/Footer';
import SystemIntro from './components/SystemIntro';
import Navbar from './components/Navbar';
import Experience from './components/Experience';
import PracticeDock from './components/PracticeDock';
import Analytics from './components/Analytics';

// Only the homepage is in the first download; every other page loads when it is opened.
const Admin = lazy(() => import('./components/Admin'));
const AdminLogin = lazy(() => import('./components/AdminLogin'));
const ResetPassword = lazy(() => import('./components/ResetPassword'));
const Daily = lazy(() => import('./pages/Daily'));
const Tools = lazy(() => import('./pages/tools/ToolsIndex'));
const TestCaseGenerator = lazy(() => import('./pages/tools/TestCaseGenerator'));
const BugReportFormatter = lazy(() => import('./pages/tools/BugReportFormatter'));
const JsonChecker = lazy(() => import('./pages/tools/JsonChecker'));
const BoundaryCalculator = lazy(() => import('./pages/tools/BoundaryCalculator'));
const TestDataGenerator = lazy(() => import('./pages/tools/TestDataGenerator'));
const Playground = lazy(() => import('./pages/Playground'));
const HuntLeaderboard = lazy(() => import('./pages/HuntLeaderboard'));
const HuntReports = lazy(() => import('./pages/HuntReports'));
const ExamHub = lazy(() => import('./pages/exam/ExamHub'));
const ChapterTheory = lazy(() => import('./pages/exam/ChapterTheory'));
const ExamResources = lazy(() => import('./pages/exam/ExamResources'));
const ExamRunner = lazy(() => import('./pages/exam/ExamRunner'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Soft mint shapes in the page margins, behind every homepage section. */
const WASH = [
  { top: '-6%', left: '-18%', size: 900 },
  { top: '2%', left: '62%', size: 760 },
  { top: '24%', left: '-22%', size: 700 },
  { top: '44%', left: '72%', size: 720 },
  { top: '66%', left: '-20%', size: 680 },
  { top: '84%', left: '70%', size: 640 },
];




// The splash screen plays once per visit (browser tab), not on every load or return to the homepage.
const INTRO_KEY = 'intro-seen';

function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_KEY, '1');
  } catch {
    /* storage blocked: it plays each time, as before */
  }
}

/** The portfolio homepage. Sections share one background; see docs/design-standards.md. */
function Home() {
  // Phones: no slide/scale reveals (MotionConfig turns transform animations off; fades stay),
  // no splash screen and no smooth-scroll loop.
  const mobile = useIsMobile();
  const [introOnLoad] = useState(() => !window.matchMedia('(max-width: 767px)').matches && !introSeen());
  useEffect(() => {
    if (introOnLoad) markIntroSeen();
  }, [introOnLoad]);
  return (
    <MotionConfig reducedMotion={mobile ? 'always' : 'user'}>
    <div className="home min-h-screen bg-primary text-primary selection:bg-accent-primary/30">
      <div className="home-wash" aria-hidden="true">
        {WASH.map((w, i) => (
          <span key={i} style={{ top: w.top, left: w.left, width: w.size, height: w.size }} />
        ))}
      </div>
      <Navbar />
      <PracticeDock />
      {introOnLoad && <SystemIntro />}
      {!mobile && <SmoothScroll />}
      <FaviconAnimator />
      <main>
        <Hero />
        <About />
        <Achievements />
        <Experience />
        <Projects />
        <PracticeSection />
        <Certifications />
        <Contact />
      </main>
      <Footer />
    </div>
    </MotionConfig>
  );
}

function AdminPage() {
  // 'out': not signed in; 'player': signed in but not the portfolio admin (e.g. a Bug Hunt player).
  const [access, setAccess] = useState<'checking' | 'out' | 'player' | 'admin'>('checking');

  useEffect(() => {
    let alive = true;
    const check = async (signedIn: boolean) => {
      if (!signedIn) {
        if (alive) setAccess('out');
        return;
      }
      const { data, error } = await supabase.rpc('is_portfolio_admin');
      if (alive) setAccess(!error && data === true ? 'admin' : 'player');
    };
    supabase.auth.getSession().then(({ data: { session } }) => check(!!session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Don't await Supabase calls inside this callback.
      window.setTimeout(() => check(!!session), 0);
    });
    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);

  if (access === 'checking') return null;
  if (access === 'admin') return <Admin />;
  if (access === 'player') {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-sm text-center space-y-4">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Not an admin</h1>
          <p className="text-[var(--text-secondary)]">This account can play Bug Hunt, but it can’t open the admin dashboard.</p>
          <div className="flex gap-3 justify-center">
            <a href="/playground" className="px-4 py-2 rounded-lg bg-brand text-white font-semibold">Go to Bug Hunt</a>
            <button type="button" onClick={() => supabase.auth.signOut()} className="px-4 py-2 rounded-lg border border-[var(--card-border)] text-[var(--text-primary)]">Sign out</button>
          </div>
        </div>
      </main>
    );
  }
  return <AdminLogin onLoginSuccess={() => setAccess('checking')} onBack={() => window.location.assign('/')} />;
}

/** Keeps the existing admin entry points (?admin=true, Ctrl+Alt+A) and the password-recovery flow working. */
function LegacyEntryPoints() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('admin') === 'true') navigate('/admin', { replace: true });
  }, [location.search, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && (e.key === 'a' || e.key === 'A')) navigate('/admin');
    };
    window.addEventListener('keydown', onKey);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') navigate('/reset-password');
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      subscription?.unsubscribe();
    };
  }, [navigate]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname !== '/') window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <BrowserRouter>
      <LegacyEntryPoints />
      <ScrollToTop />
      <Analytics />
      <Suspense fallback={<div className="page-loading" aria-hidden="true" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/daily" element={<Daily />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/tools/test-case-generator" element={<TestCaseGenerator />} />
          <Route path="/tools/bug-report-formatter" element={<BugReportFormatter />} />
          <Route path="/tools/json-checker" element={<JsonChecker />} />
          <Route path="/tools/boundary-value-calculator" element={<BoundaryCalculator />} />
          <Route path="/tools/test-data-generator" element={<TestDataGenerator />} />
          <Route path="/playground" element={<Playground />} />
          <Route path="/playground/leaderboard" element={<HuntLeaderboard />} />
          <Route path="/playground/reports" element={<HuntReports />} />
          <Route path="/exam" element={<ExamHub />} />
          <Route path="/exam/resources" element={<ExamResources />} />
          <Route path="/exam/resources/:chapterId" element={<ChapterTheory />} />
          <Route path="/exam/:paperId" element={<ExamRunner />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/reset-password" element={<ResetPassword onSuccess={() => window.location.assign('/admin')} />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
