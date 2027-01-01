import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import RequireAuth from '@/components/auth/RequireAuth';
import { lazyWithReload } from '@/utils/chunkReload';

// Home is eager so refresh on "/" paints immediately (no extra chunk wait).
import HomePage from '@/pages/public/HomePage';
const AboutPage = lazyWithReload(() => import('@/pages/public/AboutMe'));
const PrivacyPolicyPage = lazyWithReload(() => import('@/pages/public/PrivacyPolicyPage'));
const DataProtectionPage = lazyWithReload(() => import('@/pages/public/DataProtectionPage'));
export const loadGloglossaPage = () => import('@/pages/public/GloglossaEmbedPage');
const GloglossaEmbedPage = lazyWithReload(loadGloglossaPage);
const VivliaPage = lazyWithReload(() => import('@/pages/public/VivliaPage'));
const AnnouncementsPage = lazyWithReload(() => import('@/pages/public/AnnouncementsTablePage'));
const FaqPage = lazyWithReload(() => import('@/pages/public/FaqPage'));
const LoginPage = lazyWithReload(() => import('@/pages/public/auth/LoginPage'));
const SignupPage = lazyWithReload(() => import('@/pages/public/auth/SignupPage'));
const ForgotPasswordPage = lazyWithReload(() => import('@/pages/public/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazyWithReload(() => import('@/pages/public/auth/ResetPasswordPage'));
const VerifyEmailPage = lazyWithReload(() => import('@/pages/public/auth/VerifyEmailPage'));
const VerifyOtpPage = lazyWithReload(() => import('@/pages/public/auth/VerifyOtpPage'));
const AccountPage = lazyWithReload(() => import('@/pages/public/auth/AccountPage'));
const NewsletterConfirmPage = lazyWithReload(() => import('@/pages/public/NewsletterConfirmPage'));
const NewsletterUnsubscribePage = lazyWithReload(() => import('@/pages/public/NewsletterUnsubscribePage'));
const NewsletterAdminPage = lazyWithReload(() => import('@/pages/private/NewsletterAdminPage'));
const PrepPage = lazyWithReload(() => import('@/pages/public/PrepPage'));
const LearnGlossaPage = lazyWithReload(() => import('@/pages/public/LearnGlossaPage'));
const AskiseisPage = lazyWithReload(() => import('@/pages/public/AskiseisPage'));
const CommunityPage = lazyWithReload(() => import('@/pages/public/CommunityPage'));
const TechnotesJumpPage = lazyWithReload(() => import('@/pages/public/TechnotesJumpPage'));
const AothPage = lazyWithReload(() => import('@/pages/public/AothPage'));
const AlgebraGymnasiouPage = lazyWithReload(() => import('@/pages/public/AlgebraGymnasiouPage'));

// User Pages (Protected)
const loadQuizPage = () => import('@/pages/private/QuizPage');
const loadFlashcardsPage = () => import('@/pages/private/FlashcardsPage');
const loadProgressTrackerPage = () => import('@/pages/private/ProgressTrackerPage');
const loadProsanatolismosPage = () => import('@/pages/private/ProsanatolismosPage');

const QuizPage = lazyWithReload(loadQuizPage);
const FlashcardsPage = lazyWithReload(loadFlashcardsPage);
const LeaderboardPage = lazyWithReload(() => import('@/pages/public/LeaderboardPage'));
const AlgorithmsPage = lazyWithReload(() => import('@/pages/private/AlgorithmsPage'));
const DataStructuresPage = lazyWithReload(() => import('@/pages/private/DataStructuresPage'));
const PaliathemataPage = lazyWithReload(() => import('@/pages/private/PaliathemataPage'));
const ProsanatolismosPage = lazyWithReload(loadProsanatolismosPage);
const StudyTimerPage = lazyWithReload(() => import('@/pages/private/StudyTimerPage'));
export const loadPlanner2027Page = () => import('@/pages/private/Planner2027Page');
const Planner2027Page = lazyWithReload(loadPlanner2027Page);
const NotFound = lazyWithReload(() => import('@/pages/public/NotFound'));

const SchoolsPage = lazyWithReload(() => import('@/pages/private/SchoolsPage'));

function SchoolCompareRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  params.set('view', 'compare');
  return <Navigate to={`/sxoles?${params.toString()}`} replace />;
}
const ProgressTrackerPage = lazyWithReload(loadProgressTrackerPage);
const MethodologiesPage = lazyWithReload(() => import('@/pages/private/MethodologiesPage'));
const SchoolCoefficientsPage = lazyWithReload(() => import('@/pages/private/SchoolCoefficientsPage'));
const MoriaCalculatorPage = lazyWithReload(() => import('@/pages/private/MoriaCalculatorPage'));
const SaekPage = lazyWithReload(() => import('@/pages/private/SaekPage'));
const CsCareerPathPage = lazyWithReload(() => import('@/pages/private/CsCareerPathPage'));
const MixanografikoPage = lazyWithReload(() => import('@/pages/private/MixanografikoPage'));
const AntistoixiesSxolonPage = lazyWithReload(() => import('@/pages/private/AntistoixiesSxolonPage'));
const MeteggrafesPage = lazyWithReload(() => import('@/pages/private/MeteggrafesPage'));
const OnlineLessonsPage = lazyWithReload(() => import('@/pages/private/OnlineLessonsPage'));
const JuniorsPage = lazyWithReload(() => import('@/pages/private/JuniorsPage'));

// Type Definition
export type RouteConfig = {
  path: string;
  element: React.ReactNode;
  children?: RouteConfig[];
};

/** Μόνο τα πιο συχνά routes — λιγότερο parse/main thread μετά το login (κοινότητα/progress κ.λπ. από hover). */
export const prefetchCriticalPrivateRoutes = () => {
  // Προφόρτωση στο παρασκήνιο: αν αποτύχει, η σελίδα θα ξαναδοκιμάσει όταν ανοίξει.
  void loadQuizPage().catch(() => {});
  void loadFlashcardsPage().catch(() => {});
  void loadPlanner2027Page().catch(() => {});
  void import('@/utils/quizUtils').then((m) => {
    void m.fetchAllQuizzes().catch(() => {});
  });
  void import('@/utils/flashcards');
};

function protect(element: React.ReactNode) {
  return <RequireAuth>{element}</RequireAuth>;
}

const routes: RouteConfig[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/about',
    element: <AboutPage />,
  },
  {
    path: '/privacy-policy',
    element: <PrivacyPolicyPage />,
  },
  {
    path: '/data',
    element: <DataProtectionPage />,
  },
  {
    path: '/gloglossa',
    element: protect(<GloglossaEmbedPage />),
  },
  {
    path: '/alla-mathimata',
    element: <Navigate to="/for-juniors/algebra-gymnasiou" replace />,
  },
  {
    path: '/alla-mathimata/aoth',
    element: protect(<AothPage />),
  },
  {
    path: '/alla-mathimata/algebra-gymnasiou',
    element: <Navigate to="/for-juniors/algebra-gymnasiou" replace />,
  },
  {
    path: '/for-juniors/algebra-gymnasiou',
    element: protect(<AlgebraGymnasiouPage />),
  },
  {
    path: '/learn-glossa',
    element: protect(<LearnGlossaPage />),
  },
  {
    path: '/vivlia',
    element: protect(<VivliaPage />),
  },
  {
    path: '/announcements',
    element: <AnnouncementsPage />,
  },
  {
    path: '/terms',
    element: <Navigate to="/privacy-policy" replace />,
  },
  {
    path: '/terms-of-service',
    element: <Navigate to="/privacy-policy" replace />,
  },
  {
    path: '/faq',
    element: <FaqPage />,
  },
  {
    path: '/community',
    element: <CommunityPage />,
  },
  {
    path: '/technotes-jump',
    element: <TechnotesJumpPage />,
  },
  {
    path: '/proetoimasia',
    element: protect(<PrepPage />),
  },
  {
    path: '/quiz',
    element: protect(<QuizPage />),
  },
  {
    path: '/flashcards',
    element: protect(<FlashcardsPage />),
  },
  {
    path: '/leaderboard',
    element: protect(<LeaderboardPage />),
  },
  {
    path: '/algorithms',
    element: protect(<AlgorithmsPage />),
  },
  {
    path: '/domes-dedomenon',
    element: protect(<DataStructuresPage />),
  },
  {
    path: '/paliathemata',
    element: protect(<PaliathemataPage />),
  },
  {
    path: '/prosanatolismos',
    element: protect(<ProsanatolismosPage />),
  },
  {
    path: '/prosanatolismos-pliroforikis',
    element: protect(<CsCareerPathPage />),
  },
  {
    path: '/study-timer',
    element: protect(<StudyTimerPage />),
  },
  {
    path: '/planner-2027',
    element: protect(<Planner2027Page />),
  },
  {
    path: '/sxoles',
    element: protect(<SchoolsPage />),
  },
  {
    path: '/sygkrisi-mathimaton',
    element: protect(<SchoolCompareRedirect />),
  },
  {
    path: '/progress-tracker',
    element: protect(<ProgressTrackerPage />),
  },
  {
    path: '/methodologies',
    element: protect(<MethodologiesPage />),
  },
  {
    path: '/askiseis',
    element: protect(<AskiseisPage />),
  },
  {
    path: '/thank-you',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/syntelestes-sxolon',
    element: protect(<SchoolCoefficientsPage />),
  },
  {
    path: '/ypologismos-morion',
    element: protect(<MoriaCalculatorPage />),
  },
  {
    path: '/saek',
    element: protect(<SaekPage />),
  },
  {
    path: '/mixanografiko',
    element: protect(<MixanografikoPage />),
  },
  {
    path: '/antistoixies-sxolon',
    element: protect(<AntistoixiesSxolonPage />),
  },
  {
    path: '/meteggrafes',
    element: protect(<MeteggrafesPage />),
  },
  {
    path: '/online-mathimata',
    element: protect(<OnlineLessonsPage />),
  },
  { path: '/for-juniors', element: protect(<JuniorsPage />) },
  { path: '/for-juniors/:level', element: protect(<JuniorsPage />) },
  { path: '/for-juniors/:level/:grade', element: protect(<JuniorsPage />) },
  { path: '/for-juniors/:level/:grade/:chapter', element: protect(<JuniorsPage />) },

  { path: '/login', element: <LoginPage /> },
  { path: '/signup', element: <SignupPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/verify-otp', element: <VerifyOtpPage /> },
  { path: '/account', element: <AccountPage /> },
  { path: '/newsletter/confirm', element: <NewsletterConfirmPage /> },
  { path: '/newsletter/unsubscribe', element: <NewsletterUnsubscribePage /> },
  { path: '/newsletter-admin', element: <NewsletterAdminPage /> },
  {
    path: '/test-auth',
    element: <Navigate to="/login" replace />,
  },

  {
    path: '*',
    element: <NotFound />,
  },
];

export default routes;
