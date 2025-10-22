import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { ArrowLeft, Send, Loader2, HelpCircle } from "lucide-react";
import html2canvas from "html2canvas";

const HelpFeedback = () => {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();

  const captureScreenshot = async () => {
    try {
      const canvas = await html2canvas(document.body, {
        allowTaint: true,
        useCORS: true,
        scale: 0.5,
      });
      return canvas.toDataURL("image/png");
    } catch (error) {
      console.error("Screenshot capture failed:", error);
      return null;
    }
  };

  const handleSubmit = async () => {
    if (!message.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a message",
      });
      return;
    }

    setSubmitting(true);
    audio.playCardPlace();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Capture screenshot if not already done
      let screenshotData = screenshot;
      if (!screenshotData) {
        screenshotData = await captureScreenshot();
        setScreenshot(screenshotData);
      }

      const { error } = await supabase
        .from("feedback")
        .insert({
          user_id: user?.id || null,
          type: "feedback",
          title: "User Feedback",
          description: message,
          metadata: screenshotData ? { screenshot: screenshotData } : null,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Thank you for your feedback!",
      });

      setMessage("");
      setScreenshot(null);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-2xl mx-auto pt-20 space-y-6">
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
            <HelpCircle className="w-12 h-12 mx-auto text-clubhouse-gold" />
            <h1 className="text-4xl font-playfair font-bold elegant-text">Help & Feedback</h1>
            <p className="text-muted-foreground">Learn the rules or share your thoughts</p>
          </div>

          {/* Rules Accordion */}
          <div className="space-y-4">
            <h2 className="text-xl font-playfair font-bold elegant-text">Game Rules</h2>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="objective">
                <AccordionTrigger>Objective</AccordionTrigger>
                <AccordionContent>
                  The goal is to achieve the lowest score after 9 holes. Each hole represents one round of play.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="setup">
                <AccordionTrigger>Game Setup</AccordionTrigger>
                <AccordionContent>
                  <ul className="list-disc list-inside space-y-2">
                    <li>Each player gets 9 cards arranged in a 3x3 grid</li>
                    <li>Players flip any 2 cards to start</li>
                    <li>Remaining cards stay face-down</li>
                  </ul>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="gameplay">
                <AccordionTrigger>How to Play</AccordionTrigger>
                <AccordionContent>
                  <ul className="list-disc list-inside space-y-2">
                    <li>Draw from the deck or take the top discard card</li>
                    <li>Replace one of your cards OR flip a face-down card</li>
                    <li>Discard the replaced/drawn card</li>
                    <li>If you think you have the lowest score, knock to start the final round</li>
                  </ul>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="scoring">
                <AccordionTrigger>Scoring</AccordionTrigger>
                <AccordionContent>
                  <ul className="list-disc list-inside space-y-2">
                    <li>Number cards = face value</li>
                    <li>Kings = 0 points (best!)</li>
                    <li>Queens & Jacks = 10 points each</li>
                    <li>Matching column = 0 for that column</li>
                    <li>Wrong knock penalty = +10 points</li>
                  </ul>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="winning">
                <AccordionTrigger>Winning</AccordionTrigger>
                <AccordionContent>
                  After 9 holes, the player with the lowest total score wins!
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          {/* Feedback Form */}
          <div className="space-y-4 pt-4">
            <h2 className="text-xl font-playfair font-bold elegant-text">Send Feedback</h2>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what you think, report a bug, or request a feature..."
              className="min-h-[120px] bg-input/50 border-border/50"
            />
            <Button
              onClick={handleSubmit}
              disabled={submitting || !message.trim()}
              className="w-full btn-premium h-12"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-5 w-5" />
                  Send Feedback
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default HelpFeedback;
