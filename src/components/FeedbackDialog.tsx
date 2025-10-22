// @ts-nocheck
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Camera } from "lucide-react";
import { z } from "zod";
import html2canvas from "html2canvas";

const feedbackSchema = z.object({
  type: z.enum(['feedback', 'bug', 'error']),
  title: z.string()
    .trim()
    .min(5, 'Title must be at least 5 characters')
    .max(200, 'Title must be less than 200 characters'),
  description: z.string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must be less than 5000 characters')
});

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FeedbackDialog = ({ open, onOpenChange }: FeedbackDialogProps) => {
  const [type, setType] = useState<"feedback" | "bug" | "error">("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [capturingScreenshot, setCapturingScreenshot] = useState(false);
  const { toast } = useToast();

  // Auto-capture screenshot when dialog opens
  useEffect(() => {
    if (open && !screenshot) {
      captureScreenshot();
    }
  }, [open]);

  const captureScreenshot = async () => {
    setCapturingScreenshot(true);
    try {
      const canvas = await html2canvas(document.body, {
        allowTaint: true,
        useCORS: true,
        scale: 0.5,
      });
      setScreenshot(canvas.toDataURL("image/png"));
    } catch (error) {
      console.error("Screenshot capture failed:", error);
    } finally {
      setCapturingScreenshot(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate input
      const validation = feedbackSchema.safeParse({
        type,
        title,
        description
      });
      
      if (!validation.success) {
        throw new Error(validation.error.errors[0].message);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: userData } = await supabase
        .from("users")
        .select("email")
        .eq("id", user.id)
        .single();

      const { error } = await supabase.from("feedback").insert({
        user_id: user.id,
        type: validation.data.type,
        title: validation.data.title,
        description: validation.data.description,
        user_email: userData?.email || user.email,
      });

      if (error) throw error;

      toast({
        title: "Feedback submitted",
        description: "Thank you for your feedback!",
      });

      setTitle("");
      setDescription("");
      setType("bug");
      setScreenshot(null);
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] glass-panel">
        <DialogHeader>
          <DialogTitle className="text-2xl font-playfair elegant-text">
            Report Bug or Send Feedback
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            A screenshot was automatically captured to help us diagnose the issue. Please describe what happened.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {screenshot && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Camera className="w-4 h-4 text-clubhouse-gold" />
                <span>Screenshot captured</span>
              </div>
              <img 
                src={screenshot} 
                alt="Screenshot" 
                className="w-full rounded border border-border/50 max-h-32 object-cover cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => window.open(screenshot, '_blank')}
              />
            </div>
          )}
          {capturingScreenshot && (
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Capturing screenshot...
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Type</label>
            <Select value={type} onValueChange={(value: any) => setType(value)}>
              <SelectTrigger className="bg-input/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bug">Bug Report</SelectItem>
                <SelectItem value="error">Error Report</SelectItem>
                <SelectItem value="feedback">General Feedback</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary"
              required
              minLength={5}
              maxLength={200}
              className="bg-input/50 border-border/50"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide details..."
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              className="bg-input/50 border-border/50 resize-none"
            />
          </div>
          <Button
            type="submit"
            className="w-full btn-premium"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit for Bug Development"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
