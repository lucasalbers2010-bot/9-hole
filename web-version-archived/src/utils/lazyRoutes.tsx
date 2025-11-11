import { lazy, Suspense, ComponentType } from 'react';
import { GameSkeleton, AdminSkeleton } from '@/components/SkeletonLoader';

/**
 * Utility for code-splitting and lazy loading routes
 * Improves initial page load time by loading routes on demand
 */

interface LazyRouteOptions {
  fallback?: React.ReactNode;
}

/**
 * Wraps a lazy-loaded component with Suspense and error boundary
 */
export const lazyRoute = <T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyRouteOptions = {}
) => {
  const LazyComponent = lazy(importFn);
  const { fallback = <GameSkeleton /> } = options;

  return (props: any) => (
    <Suspense fallback={fallback}>
      <LazyComponent {...props} />
    </Suspense>
  );
};

// Pre-configured lazy routes for the application
export const lazyRoutes = {
  Home: lazyRoute(() => import('@/pages/Home')),
  Game: lazyRoute(() => import('@/pages/Game')),
  MultiplayerGame: lazyRoute(() => import('@/pages/MultiplayerGame')),
  MultiplayerLobby: lazyRoute(() => import('@/pages/MultiplayerLobby')),
  Join: lazyRoute(() => import('@/pages/Join')),
  Rules: lazyRoute(() => import('@/pages/Rules')),
  Features: lazyRoute(() => import('@/pages/Features')),
  Journey: lazyRoute(() => import('@/pages/Journey')),
  Settings: lazyRoute(() => import('@/pages/Settings')),
  Auth: lazyRoute(() => import('@/pages/Auth')),
  AdminPanel: lazyRoute(() => import('@/pages/AdminPanel'), {
    fallback: <AdminSkeleton />,
  }),
  HelpFeedback: lazyRoute(() => import('@/pages/HelpFeedback')),
  TipTheCaddy: lazyRoute(() => import('@/pages/TipTheCaddy')),
  Demo: lazyRoute(() => import('@/pages/Demo')),
  NotFound: lazyRoute(() => import('@/pages/NotFound')),
};
