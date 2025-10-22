import { Wifi, WifiOff, Loader2, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export type ConnectionState = 'connected' | 'connecting' | 'disconnected' | 'error';

interface ConnectionStatusProps {
  state: ConnectionState;
  onReconnect?: () => void;
  showLabel?: boolean;
}

export const ConnectionStatus = ({ 
  state, 
  onReconnect,
  showLabel = true 
}: ConnectionStatusProps) => {
  const getStatusConfig = () => {
    switch (state) {
      case 'connected':
        return {
          icon: Wifi,
          label: 'Connected',
          variant: 'default' as const,
          className: 'bg-accent/20 text-accent border-accent/30',
        };
      case 'connecting':
        return {
          icon: Loader2,
          label: 'Connecting',
          variant: 'secondary' as const,
          className: 'bg-muted/20 text-muted-foreground border-muted/30 animate-pulse',
        };
      case 'disconnected':
        return {
          icon: WifiOff,
          label: 'Disconnected',
          variant: 'secondary' as const,
          className: 'bg-muted/20 text-muted-foreground border-muted/30',
        };
      case 'error':
        return {
          icon: AlertCircle,
          label: 'Error',
          variant: 'destructive' as const,
          className: 'bg-destructive/20 text-destructive border-destructive/30',
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  if (state === 'error' && onReconnect) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={onReconnect}
        className={`${config.className} touch-target`}
      >
        <Icon className="w-4 h-4" />
        {showLabel && <span className="ml-2">Reconnect</span>}
      </Button>
    );
  }

  return (
    <Badge variant={config.variant} className={`${config.className} touch-target`}>
      <Icon className={`w-3 h-3 ${state === 'connecting' ? 'animate-spin' : ''}`} />
      {showLabel && <span className="ml-1.5">{config.label}</span>}
    </Badge>
  );
};
