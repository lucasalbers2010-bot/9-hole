// @ts-nocheck - Database types regenerating
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Apple } from "lucide-react";
import golfHero from "@/assets/golf-hero.jpg";
import nineHoleLogo from "@/assets/vintage-logo.png";
import { z } from "zod";
import { useRateLimiter } from "@/hooks/useRateLimiter";
import { logger } from "@/utils/logger";

const authSchema = z.object({
  email: z.string()
    .trim()
    .email({ message: "Invalid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
  password: z.string()
    .min(8, { message: "Password must be at least 8 characters" })
    .max(72, { message: "Password must be less than 72 characters" })
});

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Rate limiting for auth attempts (5 attempts per 60 seconds)
  const authRateLimiter = useRateLimiter({
    maxAttempts: 5,
    windowMs: 60000,
    onLimitExceeded: () => {
      toast({
        variant: "destructive",
        title: "Too many attempts",
        description: "Please wait a minute before trying again",
      });
      logger.warn('Auth rate limit exceeded', { email });
    },
  });

  useEffect(() => {
    // Check if already authenticated
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate("/home");
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) navigate("/home");
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check rate limit
    if (!authRateLimiter.checkLimit()) {
      return;
    }

    setLoading(true);

    try {
      // Validate input
      const validation = authSchema.safeParse({ email, password });
      if (!validation.success) {
        const firstError = validation.error.errors[0];
        throw new Error(firstError.message);
      }

      if (isSignUp) {
        logger.info('Attempting sign up', { email: validation.data.email });
        const { error } = await supabase.auth.signUp({
          email: validation.data.email,
          password: validation.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/home`,
          },
        });
        if (error) throw error;
        logger.info('Sign up successful', { email: validation.data.email });
        toast({
          title: "Success!",
          description: "Account created. Welcome to 9-Hole!",
        });
      } else {
        logger.info('Attempting sign in', { email: validation.data.email });
        const { error } = await supabase.auth.signInWithPassword({
          email: validation.data.email,
          password: validation.data.password,
        });
        if (error) throw error;
        logger.info('Sign in successful', { email: validation.data.email });
      }
    } catch (error: any) {
      logger.error('Auth error', { 
        email, 
        isSignUp, 
        error: error.message 
      });
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSocialAuth = async (provider: 'google' | 'apple') => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider === 'apple' ? 'apple' : 'google',
        options: {
          redirectTo: `${window.location.origin}/home`,
        },
      });
      
      if (error) throw error;
    } catch (error: any) {
      logger.error('Social auth error', { provider, error: error.message });
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${golfHero})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-evening-navy/95 via-evening-navy/90 to-fairway-green/80" />
      </div>

      {/* Content */}
      <Card className="w-full max-w-md p-6 sm:p-8 glass-panel relative z-10 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center mb-2">
            <img 
              src={nineHoleLogo} 
              alt="Nine Hole Family Edition" 
              className="w-40 h-40 sm:w-48 sm:h-48 object-contain drop-shadow-2xl" 
            />
          </div>
          <p className="text-clubhouse-gold font-semibold tracking-wide text-sm sm:text-base">Family Edition</p>
          <p className="text-muted-foreground text-xs sm:text-sm">Premium Multiplayer Card Golf</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4" aria-label={isSignUp ? "Sign up form" : "Sign in form"}>
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={255}
              className="bg-input/50 border-border/50 h-12 text-base touch-target"
              aria-label="Email address"
            />
          </div>
          <div className="space-y-2">
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                maxLength={72}
                className="bg-input/50 border-border/50 h-12 text-base pr-10 touch-target"
                aria-label="Password"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent touch-target"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-14 text-lg btn-premium rounded-xl touch-target"
            disabled={loading}
            aria-label={loading ? "Loading" : (isSignUp ? "Sign up" : "Sign in")}
          >
            {loading ? "Loading..." : isSignUp ? "Sign Up" : "Sign In"}
          </Button>
        </form>

        {/* Social Auth */}
        <div className="space-y-3">
          <div className="relative">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
              OR
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl border-2 border-border/50 hover:border-foreground/30 touch-target"
            onClick={() => handleSocialAuth('apple')}
            disabled={loading}
          >
            <Apple className="w-5 h-5 mr-2" />
            Continue with Apple
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl border-2 border-border/50 hover:border-foreground/30 touch-target"
            onClick={() => handleSocialAuth('google')}
            disabled={loading}
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </Button>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm text-clubhouse-gold hover:text-sunset-amber transition-colors font-medium touch-target min-h-[44px] px-4"
            aria-label={isSignUp ? "Switch to sign in" : "Switch to sign up"}
          >
            {isSignUp
              ? "Already have an account? Sign in"
              : "Need an account? Sign up"}
          </button>
        </div>
      </Card>
    </div>
  );
};

export default Auth;
