import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAudio } from "@/hooks/useAudio";
import { Bird } from "lucide-react";

const AdminDoveButton = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const audio = useAudio();

  useEffect(() => {
    checkAdminStatus();

    // Periodic session validation (every 5 minutes) - Security requirement
    const sessionCheckInterval = setInterval(() => {
      checkAdminStatus();
    }, 5 * 60 * 1000);

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkAdminStatus();
    });

    return () => {
      clearInterval(sessionCheckInterval);
      subscription.unsubscribe();
    };
  }, []);

  const checkAdminStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();

      setIsAdmin(!!data);
    } catch (error) {
      console.error("Admin check error:", error);
      setIsAdmin(false);
    }
  };

  if (!isAdmin || location.pathname === "/admin") {
    return null;
  }

  return (
    <Button
      onClick={() => {
        audio.playCardPlace();
        navigate("/admin");
      }}
      className="fixed bottom-4 left-4 z-[100] w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-evening-navy/90 to-fairway-green/70 hover:from-evening-navy hover:to-fairway-green shadow-xl opacity-70 hover:opacity-100 transition-all duration-300 backdrop-blur-sm"
      size="icon"
      aria-label="Admin Panel"
    >
      <Bird className="w-5 h-5 sm:w-6 sm:h-6 text-premium-cream" />
    </Button>
  );
};

export default AdminDoveButton;
