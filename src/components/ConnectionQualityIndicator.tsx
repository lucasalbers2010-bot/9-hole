import { useState, useEffect } from "react";
import { Wifi, WifiOff, SignalHigh, SignalMedium, SignalLow } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type ConnectionQuality = 'excellent' | 'good' | 'poor' | 'offline';

interface ConnectionStats {
  latency: number;
  quality: ConnectionQuality;
  isOnline: boolean;
}

/**
 * Real-time connection quality indicator
 * Monitors network latency and connectivity status
 */
export const ConnectionQualityIndicator = () => {
  const [stats, setStats] = useState<ConnectionStats>({
    latency: 0,
    quality: 'excellent',
    isOnline: navigator.onLine,
  });

  useEffect(() => {
    const measureLatency = async () => {
      if (!navigator.onLine) {
        setStats(prev => ({ ...prev, isOnline: false, quality: 'offline' }));
        return;
      }

      const start = performance.now();
      try {
        // Ping a lightweight endpoint
        await fetch('/manifest.json', { method: 'HEAD', cache: 'no-cache' });
        const latency = performance.now() - start;
        
        let quality: ConnectionQuality = 'excellent';
        if (latency > 500) quality = 'poor';
        else if (latency > 200) quality = 'good';

        setStats({ latency, quality, isOnline: true });
      } catch (error) {
        setStats({ latency: 0, quality: 'offline', isOnline: false });
      }
    };

    // Initial check
    measureLatency();

    // Check every 10 seconds
    const interval = setInterval(measureLatency, 10000);

    // Listen for online/offline events
    const handleOnline = () => measureLatency();
    const handleOffline = () => setStats(prev => ({ ...prev, isOnline: false, quality: 'offline' }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const getIcon = () => {
    if (!stats.isOnline) return WifiOff;
    
    switch (stats.quality) {
      case 'excellent':
        return Wifi;
      case 'good':
        return SignalHigh;
      case 'poor':
        return SignalMedium;
      default:
        return SignalLow;
    }
  };

  const getColor = () => {
    if (!stats.isOnline) return 'text-destructive';
    
    switch (stats.quality) {
      case 'excellent':
        return 'text-fairway-green';
      case 'good':
        return 'text-clubhouse-gold';
      case 'poor':
        return 'text-sunset-amber';
      default:
        return 'text-destructive';
    }
  };

  const getLabel = () => {
    if (!stats.isOnline) return 'Offline';
    return `${stats.quality.charAt(0).toUpperCase() + stats.quality.slice(1)} (${Math.round(stats.latency)}ms)`;
  };

  const Icon = getIcon();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`flex items-center gap-1.5 ${getColor()} transition-colors`}>
            <Icon className="w-4 h-4" />
            {!stats.isOnline && (
              <span className="text-xs font-medium">Offline</span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm">{getLabel()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
