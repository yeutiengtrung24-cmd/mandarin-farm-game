import React, { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';

import LandingPage from '@client/src/pages/Landing';
import AppShell from '@client/src/components/shell/AppShell';
import NotFound from '@client/src/pages/NotFound';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { ProgressProvider } from '@client/src/state/ProgressContext';

const LoginPage = lazy(() => import('@client/src/pages/Login'));
const OnboardingPage = lazy(() => import('@client/src/pages/Onboarding'));
const DashboardPage = lazy(() => import('@client/src/pages/Dashboard'));
const RoadmapPage = lazy(() => import('@client/src/pages/Roadmap'));
const LessonPage = lazy(() => import('@client/src/pages/Lesson'));
const QuizPage = lazy(() => import('@client/src/pages/Quiz'));
const DialoguePage = lazy(() => import('@client/src/pages/Dialogue'));
const WritingPage = lazy(() => import('@client/src/pages/Writing'));
const ListeningPage = lazy(() => import('@client/src/pages/Listening'));
const ReadingPage = lazy(() => import('@client/src/pages/Reading'));
const GamesPage = lazy(() => import('@client/src/pages/Games'));
const ThemesPage = lazy(() => import('@client/src/pages/Themes'));
const BadgesPage = lazy(() => import('@client/src/pages/Badges'));
const LeaderboardPage = lazy(() => import('@client/src/pages/Leaderboard'));
const AdminPage = lazy(() => import('@client/src/pages/Admin'));

const PageSkeleton: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-7 space-y-3">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-9 w-64 max-w-[80%] rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-full" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-44 rounded-[24px]" />
        <Skeleton className="h-44 rounded-[24px]" />
        <Skeleton className="h-44 rounded-[24px]" />
        <Skeleton className="h-72 rounded-[24px] md:col-span-2" />
        <Skeleton className="h-72 rounded-[24px]" />
      </div>
    </div>
  );
};

const page = (node: React.ReactNode) => (
  <Suspense fallback={<PageSkeleton />}>{node}</Suspense>
);

const RoutesComponent: React.FC = () => {
  return (
    <ProgressProvider>
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={page(<LoginPage />)} />
      <Route path="/onboarding" element={page(<OnboardingPage />)} />

      <Route element={<AppShell />}>
        <Route path="/dashboard" element={page(<DashboardPage />)} />
        <Route path="/roadmap" element={page(<RoadmapPage />)} />
        <Route path="/lesson/:lessonId?" element={page(<LessonPage />)} />
        <Route path="/quiz/:lessonId?" element={page(<QuizPage />)} />
        <Route path="/dialogue" element={page(<DialoguePage />)} />
        <Route path="/dialogue/:dialogueId" element={page(<DialoguePage />)} />
        <Route path="/writing" element={page(<WritingPage />)} />
        <Route path="/listening" element={page(<ListeningPage />)} />
        <Route path="/reading" element={page(<ReadingPage />)} />
        <Route path="/games" element={page(<GamesPage />)} />
        <Route path="/themes" element={page(<ThemesPage />)} />
        <Route path="/badges" element={page(<BadgesPage />)} />
        <Route path="/leaderboard" element={page(<LeaderboardPage />)} />
        <Route path="/admin" element={page(<AdminPage />)} />
      </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </ProgressProvider>
  );
};

export default RoutesComponent;
