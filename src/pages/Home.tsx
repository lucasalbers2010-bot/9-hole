// @ts-nocheck - Database types regenerating
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Trophy,
  Users,
  Map,
  LogOut,
  Settings,
  Zap,
  Sparkles,
  HelpCircle,
  DollarSign,
  Crown,
} from "lucide-react";
import SubscriptionModal from "@/components/SubscriptionModal";
import { useSubscription } from "@/hooks/useSubscription";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { useHaptics } from "@/hooks/useHaptics";
import { ThemeToggle } from "@/components/ThemeToggle";
import nineHoleLogo from "@/assets/vintage-logo.png";

const Home = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const haptics = useHaptics();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const { isPremium } = useSubscription();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/");
        return;
      }

      setUser(session.user);

      // Fetch user profile
      const { data } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single();

      setProfile(data);
      setLoading(false);
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) navigate("/");
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast({ description: "Signed out successfully" });
    navigate("/");
  };

  const createMatch = async () => {
    audio.playClick();
    
    try {
      const { data: room, error: roomError } = await supabase
        .from("game_rooms")
        .insert({
          host_user_id: user.id,
          total_rounds: 1,
          status: "waiting",
        })
        .select()
        .single();

      if (roomError) throw roomError;
      if (!room) throw new Error("Failed to create game room");

      const { error: playerError } = await supabase
        .from("game_players")
        .insert({
          game_room_id: room.id,
          user_id: user.id,
          player_position: 1,
          is_ready: true,
        });

      if (playerError) throw playerError;

      toast({
        title: "Game Created!",
        description: "Redirecting to lobby...",
      });

      navigate(`/multiplayer/game/${room.id}`);
    } catch (error: any) {
      audio.playError();
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create game room",
      });
    }
  };

  const generateJoinCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="main" aria-label="Loading page">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" aria-label="Loading spinner" role="status">
          <span className="sr-only">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-golf-landscape">
      {/* Top bar with XP and Coins */}
      <div className="flex items-center justify-between px-4 py-3 pt-safe">
        <button className="icon-btn-clean" aria-label="Home">
          <Trophy className="w-5 h-5 text-vintage-green-dark" />
        </button>
        
        <div className="flex items-center gap-3">
          <div className="coin-badge">
            <Zap className="w-5 h-5" />
            <span className="text-lg font-black">{profile?.rating || 4870}</span>
          </div>
          <div className="coin-badge">
            <DollarSign className="w-5 h-5" />
            <span className="text-lg font-black">285075</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => {
              audio.playClick();
              navigate("/settings");
            }}
            className="icon-btn-clean"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5 text-vintage-green-dark" />
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pb-safe space-y-6">
        {/* Logo */}
        <div className="text-center pt-4">
          <img 
            src={nineHoleLogo} 
            alt="Nine Hole Family Edition" 
            className="w-40 h-40 mx-auto object-contain drop-shadow-2xl animate-fade-in" 
          />
        </div>

        {/* Game Mode Cards - Apple Style */}
        <div className="space-y-4">
          {/* Solo Play Card */}
          <button
            onClick={() => {
              audio.playCardShuffle();
              haptics.impact('light');
              navigate("/demo");
            }}
            className="w-full game-card-container p-6 relative overflow-hidden group touch-target gpu-accelerate active:scale-95 transition-all"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-28 relative">
                  <div className="absolute inset-0 card-glow-cyan rounded-xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-6xl font-black text-stroke-bold text-white">0</div>
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-2xl font-black text-stroke-gold text-white uppercase tracking-wide">
                    Solo Play
                  </h3>
                  <p className="text-sm text-white/80 mt-1">Quick game vs AI</p>
                </div>
              </div>
              <Zap className="w-8 h-8 text-clubhouse-gold" />
            </div>
          </button>

          {/* Multiplayer Card */}
          <button
            onClick={() => {
              audio.playCardPlace();
              haptics.impact('light');
              navigate("/multiplayer-lobby");
            }}
            className="w-full game-card-container p-6 relative overflow-hidden group touch-target gpu-accelerate active:scale-95 transition-all"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-vintage-green/20 to-transparent" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-28 relative">
                  <div className="absolute inset-0 card-glow-green rounded-xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-6xl font-black text-stroke-bold text-white">3</div>
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-2xl font-black text-stroke-gold text-white uppercase tracking-wide">
                    Multiplayer
                  </h3>
                  <p className="text-sm text-white/80 mt-1">Play with friends</p>
                </div>
              </div>
              <Users className="w-8 h-8 text-vintage-green" />
            </div>
          </button>

          {/* Family Trophy Card */}
          <button
            onClick={() => {
              audio.playSuccess();
              haptics.impact('medium');
              navigate("/family-trophy");
            }}
            className="w-full game-card-container p-6 relative overflow-hidden group touch-target gpu-accelerate active:scale-95 transition-all"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-transparent" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-28 relative">
                  <div className="absolute inset-0 card-glow-gold rounded-xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Trophy className="w-12 h-12 text-clubhouse-gold" />
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-2xl font-black text-stroke-gold text-white uppercase tracking-wide">
                    Family Trophy
                  </h3>
                  <p className="text-sm text-white/80 mt-1">Compete for glory</p>
                </div>
              </div>
              <Trophy className="w-8 h-8 text-amber-500" />
            </div>
          </button>

          {/* Tournament/Journey Card */}
          <button
            onClick={() => {
              audio.playSuccess();
              haptics.impact('medium');
              navigate("/journey");
            }}
            className="w-full game-card-container p-6 relative overflow-hidden group touch-target gpu-accelerate active:scale-95 transition-all"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-clubhouse-gold/20 to-transparent" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-28 relative">
                  <div className="absolute inset-0 card-glow-gold rounded-xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-6xl font-black text-stroke-bold text-white">-5</div>
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-2xl font-black text-stroke-gold text-white uppercase tracking-wide">
                    Journey
                  </h3>
                  <p className="text-sm text-white/80 mt-1">Tournament mode</p>
                </div>
              </div>
              <Trophy className="w-8 h-8 text-clubhouse-gold" />
            </div>
          </button>
        </div>

        {/* Secondary Actions - Simplified */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={() => {
              audio.playClick();
              navigate("/rules");
            }}
            className="game-card-container p-4 text-center touch-target gpu-accelerate active:scale-95 transition-all"
          >
            <HelpCircle className="w-6 h-6 mx-auto mb-2 text-white" />
            <p className="text-sm font-bold text-white">Rules</p>
          </button>

          {!isPremium && (
            <button
              onClick={() => {
                audio.playSuccess();
                setShowSubscriptionModal(true);
              }}
              className="game-card-container p-4 text-center bg-gradient-to-br from-clubhouse-gold/30 to-transparent touch-target gpu-accelerate active:scale-95 transition-all"
            >
              <Crown className="w-6 h-6 mx-auto mb-2 text-clubhouse-gold" />
              <p className="text-sm font-bold text-white">Premium</p>
            </button>
          )}
        </div>

        {/* Profile Quick Link */}
        <button
          onClick={() => navigate("/settings")}
          className="w-full glass-panel p-4 flex items-center gap-3 rounded-xl touch-target gpu-accelerate active:scale-95 transition-all"
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-vintage-green to-vintage-tan shadow-game-card flex items-center justify-center overflow-hidden border-2 border-white/20">
            {profile?.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt="Profile" 
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xl font-bold text-white">
                {profile?.display_name?.[0] || "P"}
              </span>
            )}
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-white">{profile?.display_name || "Player"}</p>
            <div className="flex items-center gap-2 text-xs text-white/70">
              <Trophy className="w-3 h-3" />
              <span>Rating: {profile?.rating || 1200}</span>
            </div>
          </div>
          <Settings className="w-5 h-5 text-white/50" />
        </button>
      </div>

      {/* Subscription Modal */}
      <SubscriptionModal 
        open={showSubscriptionModal} 
        onClose={() => setShowSubscriptionModal(false)} 
      />
    </div>
  );
};

export default Home;
