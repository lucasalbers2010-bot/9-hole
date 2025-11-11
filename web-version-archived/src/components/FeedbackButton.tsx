import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";
import { FeedbackDialog } from "./FeedbackDialog";
import { useAudio } from "@/hooks/useAudio";

export const FeedbackButton = () => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const location = useLocation();
  const audio = useAudio();

  // Hide on help page since we have feedback form there
  if (location.pathname === "/help") {
    return null;
  }

  return (
    <>
      <Button
        onClick={() => {
          audio.playClick();
          setFeedbackOpen(true);
        }}
        className="fixed top-4 right-4 z-50 inline-flex items-center gap-2 px-4 py-2 h-12 rounded-full bg-gradient-to-br from-fairway-green to-accent shadow-green-glow hover:scale-105 transition-all"
      >
        <MessageSquare className="h-5 w-5 text-premium-cream" />
        <span className="text-premium-cream font-semibold hidden sm:inline">Report error/bugs</span>
      </Button>

      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
};
