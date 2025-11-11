import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export type SubscriptionTier = 'free' | 'premium';
export type SubscriptionStatus = 'active' | 'canceled' | 'expired' | 'trial';

export interface Subscription {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  platform?: string;
  platform_subscription_id?: string;
  status: SubscriptionStatus;
  trial_start_at?: string;
  trial_end_at?: string;
  current_period_start?: string;
  current_period_end?: string;
  cancel_at?: string;
  created_at: string;
  updated_at: string;
}

export const useSubscription = () => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchSubscription();

    // Listen for subscription changes
    const channel = supabase
      .channel('subscription_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_subscriptions',
        },
        () => {
          fetchSubscription();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, []);

  const fetchSubscription = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setSubscription(data as Subscription);
        
        // Check if premium and active
        const now = new Date();
        const isActive = data.status === 'active' || data.status === 'trial';
        const notExpired = !data.current_period_end || new Date(data.current_period_end) > now;
        const inTrial = data.trial_end_at && new Date(data.trial_end_at) > now;
        
        setIsPremium(data.tier === 'premium' && isActive && (notExpired || !!inTrial));
      } else {
        // Create default free subscription
        const { data: newSub } = await supabase
          .from('user_subscriptions')
          .insert({
            user_id: user.id,
            tier: 'free',
            status: 'active'
          })
          .select()
          .single();
        
        if (newSub) setSubscription(newSub as Subscription);
        setIsPremium(false);
      }
    } catch (error: any) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const startTrial = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const now = new Date();
      const trialEnd = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          tier: 'premium',
          status: 'trial',
          trial_start_at: now.toISOString(),
          trial_end_at: trialEnd.toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Trial Started!",
        description: "Enjoy 3 days of ad-free gaming.",
      });

      await fetchSubscription();
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return false;
    }
  };

  const subscribeToPremium = async (platform: string, subscriptionId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const now = new Date();
      const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          tier: 'premium',
          platform,
          platform_subscription_id: subscriptionId,
          status: 'active',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Welcome to Premium!",
        description: "Enjoy ad-free gaming.",
      });

      await fetchSubscription();
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return false;
    }
  };

  return {
    subscription,
    loading,
    isPremium,
    startTrial,
    subscribeToPremium,
    refresh: fetchSubscription,
  };
};
