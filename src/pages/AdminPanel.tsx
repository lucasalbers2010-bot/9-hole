import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { ArrowLeft, MessageSquare, TestTube, Shield } from "lucide-react";
import { FeedbackPanel } from "@/components/admin/FeedbackPanel";
import { QATestPanel } from "@/components/admin/QATestPanel";
import { useSecureAdmin } from "@/hooks/useSecureAdmin";
import { AdminSkeleton } from "@/components/SkeletonLoader";

interface FeedbackItem {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  user_email?: string;
  created_at: string;
  metadata?: any;
}

const AdminPanel = () => {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();
  const { isAdmin, loading, userId } = useSecureAdmin();

  useEffect(() => {
    if (isAdmin && userId) {
      loadFeedback();
    }
  }, [isAdmin, userId]);

  const loadFeedback = async () => {
    try {
      const { data, error } = await supabase
        .from("feedback")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setFeedback(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const updateStatus = async (id: string, status: string) => {
    audio.playCardPlace();
    try {
      const { error } = await supabase
        .from("feedback")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      // Log admin action
      await supabase.rpc('log_admin_action', {
        _action: 'update_feedback_status',
        _resource_type: 'feedback',
        _resource_id: id,
        _metadata: { new_status: status }
      });

      setFeedback(feedback.map(item => 
        item.id === id ? { ...item, status } : item
      ));

      toast({
        title: "Success",
        description: "Status updated",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const deleteFeedback = async (id: string) => {
    audio.playCardPlace();
    try {
      const { error } = await supabase
        .from("feedback")
        .delete()
        .eq("id", id);

      if (error) throw error;

      // Log admin action
      await supabase.rpc('log_admin_action', {
        _action: 'delete_feedback',
        _resource_type: 'feedback',
        _resource_id: id
      });

      setFeedback(feedback.filter(item => item.id !== id));

      toast({
        title: "Success",
        description: "Feedback deleted",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  if (loading) {
    return <AdminSkeleton />;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-6xl mx-auto pt-20 space-y-6">
        <Button
          variant="ghost"
          onClick={() => {
            audio.playCardPlace();
            navigate("/home");
          }}
          className="mb-4 text-premium-cream hover:text-clubhouse-gold"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card className="p-6 md:p-8 glass-panel space-y-6">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2">
              <Shield className="w-8 h-8 text-clubhouse-gold" />
              <h1 className="text-4xl font-playfair font-bold elegant-text">Admin Panel</h1>
            </div>
            <p className="text-muted-foreground">Secure administrative dashboard - Session monitored</p>
          </div>

          <Tabs defaultValue="feedback" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="feedback" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Feedback
              </TabsTrigger>
              <TabsTrigger value="qa" className="flex items-center gap-2">
                <TestTube className="w-4 h-4" />
                QA Testing
              </TabsTrigger>
            </TabsList>

            <TabsContent value="feedback" className="mt-6">
              <FeedbackPanel
                feedback={feedback}
                onUpdateStatus={updateStatus}
                onDelete={deleteFeedback}
              />
            </TabsContent>

            <TabsContent value="qa" className="mt-6">
              <QATestPanel />
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default AdminPanel;
