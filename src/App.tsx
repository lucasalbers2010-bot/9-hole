import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { FeedbackButton } from "@/components/FeedbackButton";
import TipCaddyButton from "@/components/TipCaddyButton";
import TipCaddyPopup from "@/components/TipCaddyPopup";
import { AudioProvider } from "@/hooks/useAudio";
import { Card } from "@/components/ui/card";
import ErrorBoundary from "@/components/ErrorBoundary";


// Lazy load pages for better performance
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const Home = lazy(() => import("./pages/Home"));
const Join = lazy(() => import("./pages/Join"));
const Settings = lazy(() => import("./pages/Settings"));
const Journey = lazy(() => import("./pages/Journey"));
const Demo = lazy(() => import("./pages/Demo"));
const Game = lazy(() => import("./pages/Game"));
const Features = lazy(() => import("./pages/Features"));
const TipTheCaddy = lazy(() => import("./pages/TipTheCaddy"));
const NotFound = lazy(() => import("./pages/NotFound"));
const MultiplayerLobby = lazy(() => import("./pages/MultiplayerLobby"));
const MultiplayerGame = lazy(() => import("./pages/MultiplayerGame"));
const Rules = lazy(() => import("./pages/Rules"));
const HelpFeedback = lazy(() => import("./pages/HelpFeedback"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const AdminDoveButton = lazy(() => import("./components/AdminDoveButton"));
const FamilyTrophy = lazy(() => import("./pages/FamilyTrophy"));
const FamilyTournament = lazy(() => import("./pages/FamilyTournament"));

// Loading fallback component with improved UX
const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 safe-x">
    <Card className="glass-panel p-8 max-w-sm w-full">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-clubhouse-gold/20 rounded-full" />
          <div className="absolute inset-0 w-16 h-16 border-4 border-clubhouse-gold border-t-transparent rounded-full animate-spin" />
        </div>
        <div className="text-center space-y-2">
          <p className="text-lg elegant-text font-semibold">Loading 9-Hole</p>
          <p className="text-sm text-muted-foreground">Preparing your game...</p>
        </div>
        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-clubhouse-gold to-brand-cyan animate-pulse" style={{ width: '60%' }} />
        </div>
      </div>
    </Card>
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AudioProvider>
            <Suspense fallback={<LoadingFallback />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/home" element={<Home />} />
                <Route path="/join" element={<Join />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/journey" element={<Journey />} />
                <Route path="/demo" element={<Demo />} />
                <Route path="/game" element={<Game />} />
                <Route path="/features" element={<Features />} />
                <Route path="/rules" element={<Rules />} />
                <Route path="/help" element={<HelpFeedback />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/tip-the-caddy" element={<TipTheCaddy />} />
                <Route path="/multiplayer-lobby" element={<MultiplayerLobby />} />
                <Route path="/multiplayer/game/:gameId" element={<MultiplayerGame />} />
                <Route path="/family-trophy" element={<FamilyTrophy />} />
                <Route path="/family-tournament/:tournamentId" element={<FamilyTournament />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              <AdminDoveButton />
              <TipCaddyButton />
              <TipCaddyPopup />
              <FeedbackButton />
            </Suspense>
          </AudioProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
