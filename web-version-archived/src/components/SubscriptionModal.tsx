import { useState } from "react";
import { X, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/useSubscription";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface SubscriptionModalProps {
  open: boolean;
  onClose: () => void;
}

const SubscriptionModal = ({ open, onClose }: SubscriptionModalProps) => {
  const { subscription, isPremium, startTrial, subscribeToPremium } = useSubscription();
  const [loading, setLoading] = useState(false);

  const hasUsedTrial = subscription?.trial_start_at !== null;

  const handleStartTrial = async () => {
    setLoading(true);
    const success = await startTrial();
    setLoading(false);
    if (success) onClose();
  };

  const handleSubscribe = async () => {
    // In production, this would trigger Apple/Google IAP
    // For now, simulate the subscription
    setLoading(true);
    
    // TODO: Integrate with Capacitor Purchases plugin for real IAP
    // import { Purchases } from '@revenuecat/purchases-capacitor';
    // const purchaseResult = await Purchases.purchasePackage({ aPackage });
    
    const mockSubscriptionId = `mock_${Date.now()}`;
    const success = await subscribeToPremium('apple', mockSubscriptionId);
    
    setLoading(false);
    if (success) onClose();
  };

  if (isPremium) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="glass-panel max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <Sparkles className="w-6 h-6 text-clubhouse-gold" />
              Premium Active
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-center py-6">
            <div className="text-6xl">🎉</div>
            <p className="text-lg text-foreground/90">
              You're enjoying ad-free gaming!
            </p>
            {subscription?.status === 'trial' && subscription?.trial_end_at && (
              <p className="text-sm text-muted-foreground">
                Trial ends: {new Date(subscription.trial_end_at).toLocaleDateString()}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-panel max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-clubhouse-gold" />
            Go Premium
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Premium Features */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Premium Benefits:</h3>
            <div className="space-y-2">
              {[
                'No ads between rounds',
                'Exclusive premium features',
                'Support development',
                'Priority support',
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-vintage-green flex-shrink-0" />
                  <span className="text-foreground/90">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing */}
          <div className="bg-gradient-to-br from-clubhouse-gold/10 to-sunset-amber/10 rounded-xl p-4 border border-clubhouse-gold/20">
            <div className="text-center space-y-2">
              <p className="text-3xl font-bold">$9.99<span className="text-lg font-normal text-muted-foreground">/month</span></p>
              {!hasUsedTrial && (
                <p className="text-sm text-vintage-green font-semibold">3-day free trial included!</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {!hasUsedTrial && (
              <Button
                onClick={handleStartTrial}
                disabled={loading}
                className="w-full h-14 text-lg btn-premium"
              >
                {loading ? "Processing..." : "Start Free Trial"}
              </Button>
            )}
            
            <Button
              onClick={handleSubscribe}
              disabled={loading}
              variant={hasUsedTrial ? "default" : "outline"}
              className={hasUsedTrial ? "w-full h-14 text-lg btn-premium" : "w-full h-12 text-base"}
            >
              {loading ? "Processing..." : hasUsedTrial ? "Subscribe Now" : "Skip Trial & Subscribe"}
            </Button>
          </div>

          {/* Legal */}
          <p className="text-xs text-muted-foreground text-center">
            Subscription automatically renews unless canceled at least 24 hours before the end of the current period. Manage in App Store settings.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SubscriptionModal;
