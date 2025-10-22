// @ts-nocheck
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Loader2, CheckCircle2, Clock, AlertCircle, LogIn, Eye, EyeOff } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GameTestEngine } from "@/components/GameTestEngine";

interface FeedbackItem {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  user_email: string;
  created_at: string;
}

interface AdminPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AdminPanel = ({ open, onOpenChange }: AdminPanelProps) => {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      checkAdminStatus();
    }
  }, [open]);

  const checkAdminStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setIsAuthenticated(false);
        setIsAdmin(false);
        return;
      }

      setIsAuthenticated(true);

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .single();

      if (roles) {
        setIsAdmin(true);
        loadFeedback();
      } else {
        setIsAdmin(false);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error checking admin status:", error);
      }
      setIsAdmin(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Logged in successfully!",
      });

      // Recheck admin status after login
      await checkAdminStatus();
      setEmail("");
      setPassword("");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Invalid credentials",
      });
    } finally {
      setLoggingIn(false);
    }
  };

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("feedback")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFeedback(data || []);
    } catch (error: any) {
      if (import.meta.env.DEV) {
        console.error("Error loading feedback:", error);
      }
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load feedback. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from("feedback")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setFeedback(feedback.map(item => 
        item.id === id ? { ...item, status } : item
      ));

      toast({
        title: "Status updated",
        description: "Feedback status has been updated.",
      });
    } catch (error: any) {
      if (import.meta.env.DEV) {
        console.error("Error updating status:", error);
      }
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update status. Please try again.",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "resolved":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "in_progress":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-blue-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "bug":
        return "bg-red-500/20 text-red-300 border-red-500/50";
      case "error":
        return "bg-orange-500/20 text-orange-300 border-orange-500/50";
      default:
        return "bg-blue-500/20 text-blue-300 border-blue-500/50";
    }
  };

  // Show loading state while checking authentication
  if (isAdmin === null || isAuthenticated === null) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] glass-panel">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-clubhouse-gold" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // If not authenticated, show login form
  if (!isAuthenticated) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[450px] glass-panel">
          <DialogHeader>
            <DialogTitle className="text-2xl font-playfair elegant-text flex items-center gap-2">
              <LogIn className="w-6 h-6" />
              Admin Login Required
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleLogin} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="glass-panel"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="glass-panel pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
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
              className="w-full"
              disabled={loggingIn}
            >
              {loggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // If authenticated but not admin, show access denied
  if (!isAdmin) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] glass-panel">
          <DialogHeader>
            <DialogTitle className="text-2xl font-playfair elegant-text">
              Access Denied
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-center py-8">
            You don't have permission to access this area.
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1000px] max-h-[85vh] glass-panel">
        <DialogHeader>
          <DialogTitle className="text-2xl font-playfair elegant-text">
            Admin Panel
          </DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="feedback" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
            <TabsTrigger value="testing">QA Testing</TabsTrigger>
          </TabsList>
          
          <TabsContent value="feedback" className="mt-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-clubhouse-gold" />
              </div>
            ) : feedback.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No feedback submitted yet.
              </p>
            ) : (
              <div className="space-y-4 overflow-y-auto max-h-[55vh] pr-2">
                {feedback.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-lg bg-card/50 border border-border/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={getTypeColor(item.type)}>
                            {item.type}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(item.created_at), "MMM d, yyyy 'at' h:mm a")}
                          </span>
                        </div>
                        <h4 className="font-semibold text-foreground">{item.title}</h4>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {item.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          From: {item.user_email}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(item.status)}
                          <span className="text-sm capitalize">{item.status.replace("_", " ")}</span>
                        </div>
                        <Select
                          value={item.status}
                          onValueChange={(value) => updateStatus(item.id, value)}
                        >
                          <SelectTrigger className="bg-input/50 border-border/50 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="testing" className="mt-4">
            <GameTestEngine />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
