import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Share2, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";

interface ShareScoreProps {
  playerScore: number;
  aiScore: number;
  roundsPlayed: number;
  playerWon: boolean;
}

export const ShareScore = ({ playerScore, aiScore, roundsPlayed, playerWon }: ShareScoreProps) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const audio = useAudio();

  const shareText = playerWon
    ? `🎉 I just beat the AI ${playerScore}-${aiScore} in 9-Hole Golf Card Game! Can you do better? 🏌️‍♂️`
    : `I scored ${playerScore} points in 9-Hole Golf Card Game! Can you beat my score? 🏌️‍♂️`;

  const handleShare = async () => {
    audio.playClick();

    // Check if Web Share API is available (mobile)
    if (navigator.share) {
      try {
        await navigator.share({
          title: "9-Hole Golf Card Game",
          text: shareText,
          url: window.location.origin,
        });
        toast({
          title: "Shared!",
          description: "Thanks for spreading the word!",
        });
      } catch (err) {
        // User cancelled or error - do nothing
      }
    } else {
      setOpen(true);
    }
  };

  const handleCopy = () => {
    audio.playClick();
    navigator.clipboard.writeText(`${shareText}\n\n${window.location.origin}`);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Share link copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <Button
        onClick={handleShare}
        className="btn-premium gap-2"
        size="lg"
      >
        <Share2 className="w-5 h-5" />
        Share Score
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-panel max-w-md">
          <DialogHeader>
            <DialogTitle className="elegant-text text-2xl">
              Share Your Score! 🎉
            </DialogTitle>
            <DialogDescription>
              Challenge your friends to beat your score
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Score Display */}
            <div className="glass-panel p-4 rounded-xl text-center">
              <p className="text-3xl font-bold elegant-text mb-2">
                {playerWon ? "Victory!" : `${playerScore} Points`}
              </p>
              <p className="text-muted-foreground">
                {playerWon
                  ? `You beat AI ${playerScore}-${aiScore}`
                  : `${roundsPlayed} ${roundsPlayed === 1 ? "round" : "rounds"} played`}
              </p>
            </div>

            {/* Share Text */}
            <div className="bg-background/50 p-4 rounded-lg border border-border/50">
              <p className="text-sm text-premium-cream mb-2">{shareText}</p>
              <p className="text-xs text-muted-foreground break-all">
                {window.location.origin}
              </p>
            </div>

            {/* Copy Button */}
            <Button
              onClick={handleCopy}
              className="w-full btn-gold gap-2"
              size="lg"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  Copy Share Link
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
