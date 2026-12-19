import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import Hero from './components/Hero';
import FaviconAnimator from './components/FaviconAnimator';
import SmoothScroll from './components/SmoothScroll';
import About from './components/About';
import Achievements from './components/Achievements';
import Projects from './components/Projects';
import Education from './components/Education';
import Certifications from './components/Certifications';
import Contact from './components/Contact';
import Footer from './components/Footer';
import Admin from './components/Admin';
import AdminLogin from './components/AdminLogin';
import ResetPassword from './components/ResetPassword';
import SystemIntro from './components/SystemIntro';
import FloatingElements from './components/FloatingElements';
import Experience from './components/Experience';
import ThemeToggle from './components/ThemeToggle';
import PracticeDock from './components/PracticeDock';
import Analytics from './components/Analytics';

// The learning hub pages are lazy-loaded so the homepage bundle is unchanged.
const Daily = lazy(() => import('./pages/Daily'));
const DailyTask = lazy(() => import('./pages/DailyTask'));
const Tools = lazy(() => import('./pages/tools/ToolsIndex'));
const TestCaseGenerator = lazy(() => import('./pages/tools/TestCaseGenerator'));
const BugReportFormatter = lazy(() => import('./pages/tools/BugReportFormatter'));
const JsonChecker = lazy(() => import('./pages/tools/JsonChecker'));
const BoundaryCalculator = lazy(() => import('./pages/tools/BoundaryCalculator'));
const TestDataGenerator = lazy(() => import('./pages/tools/TestDataGenerator'));
const Playground = lazy(() => import('./pages/Playground'));
const ExamHub = lazy(() => import('./pages/exam/ExamHub'));
const ChapterTheory = lazy(() => import('./pages/exam/ChapterTheory'));
const ExamResources = lazy(() => import('./pages/exam/ExamResources'));
const ExamRunner = lazy(() => import('./pages/exam/ExamRunner'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** The portfolio homepage, exactly as deployed. */
function Home() {
  return (
    <div className="min-h-screen bg-primary text-primary selection:bg-accent-primary/30 transition-colors duration-300">
      <ThemeToggle />
      <PracticeDock />
      <SystemIntro />
      <FloatingElements />
      <SmoothScroll />
      <FaviconAnimator />
      <Hero />
      <About />
      <Achievements />
      <Experience />
      <Projects />
      <Education />
      <Certifications />
      <Contact />
      <Footer />
    </div>
  );
}

function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setIsAuthenticated(!!session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });
    return () => subscription?.unsubscribe();
  }, []);

  if (isAuthenticated === null) return null;
  return isAuthenticated ? <Admin /> : <AdminLogin onLoginSuccess={() => setIsAuthenticated(true)} onBack={() => window.location.assign('/')} />;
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
          <Route path="/daily/task" element={<DailyTask />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/tools/test-case-generator" element={<TestCaseGenerator />} />
          <Route path="/tools/bug-report-formatter" element={<BugReportFormatter />} />
          <Route path="/tools/json-checker" element={<JsonChecker />} />
          <Route path="/tools/boundary-value-calculator" element={<BoundaryCalculator />} />
          <Route path="/tools/test-data-generator" element={<TestDataGenerator />} />
          <Route path="/playground" element={<Playground />} />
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
