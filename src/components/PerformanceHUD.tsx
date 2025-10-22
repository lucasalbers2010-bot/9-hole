import { useState, useEffect } from 'react';
import { usePerformanceMonitor } from '@/hooks/usePerformanceMonitor';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface PerformanceHUDProps {
  isVisible: boolean;
  onClose: () => void;
}

/**
 * Development-only performance monitoring HUD
 * Displays real-time FPS, memory usage, and render metrics
 */
export const PerformanceHUD = ({ isVisible, onClose }: PerformanceHUDProps) => {
  const [metrics, setMetrics] = useState<{ fps: number; memoryUsage?: number; renderTime: number }>({ 
    fps: 0, 
    renderTime: 0 
  });

  usePerformanceMonitor({
    enabled: isVisible,
    sampleInterval: 1000,
    onMetrics: (newMetrics) => {
      setMetrics(newMetrics);
    },
  });

  if (!isVisible) return null;

  const getPerformanceStatus = () => {
    if (metrics.fps >= 55) return { label: 'Smooth', variant: 'default' as const };
    if (metrics.fps >= 30) return { label: 'Fair', variant: 'secondary' as const };
    return { label: 'Laggy', variant: 'destructive' as const };
  };

  const status = getPerformanceStatus();

  return (
    <Card className="fixed bottom-4 right-4 z-50 p-4 w-72 bg-background/95 backdrop-blur border-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">Performance Monitor</h3>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">FPS</span>
          <span className="font-mono font-bold">{metrics.fps}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Render Time</span>
          <span className="font-mono">{metrics.renderTime}ms</span>
        </div>

        {metrics.memoryUsage !== undefined && (
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Memory</span>
            <span className="font-mono">{metrics.memoryUsage}%</span>
          </div>
        )}

        <div className="flex justify-between items-center pt-2 border-t">
          <span className="text-muted-foreground">Status</span>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">
        Target: 60 FPS, &lt;16ms render time
      </p>
    </Card>
  );
};
