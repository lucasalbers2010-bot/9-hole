import { AlertCircle, RefreshCw, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  showHomeButton?: boolean;
  showBackButton?: boolean;
  icon?: React.ReactNode;
}

/**
 * Reusable error state component with retry and navigation options
 */
export const ErrorState = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  showHomeButton = true,
  showBackButton = false,
  icon,
}: ErrorStateProps) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[400px] flex items-center justify-center p-4">
      <Card className="glass-panel p-8 max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          {icon || (
            <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-playfair font-bold elegant-text">
            {title}
          </h2>
          <p className="text-muted-foreground">{message}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {onRetry && (
            <Button
              onClick={onRetry}
              className="btn-premium touch-target"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          )}

          {showBackButton && (
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="touch-target"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          )}

          {showHomeButton && (
            <Button
              variant="outline"
              onClick={() => navigate('/home')}
              className="touch-target"
            >
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

/**
 * Network error specific component
 */
export const NetworkError = ({ onRetry }: { onRetry?: () => void }) => (
  <ErrorState
    title="Connection Lost"
    message="Unable to connect to the server. Please check your internet connection and try again."
    onRetry={onRetry}
    icon={
      <div className="w-16 h-16 rounded-full bg-muted/20 flex items-center justify-center">
        <AlertCircle className="w-8 h-8 text-muted-foreground" />
      </div>
    }
  />
);

/**
 * Not found error component
 */
export const NotFoundError = () => {
  const navigate = useNavigate();
  
  return (
    <ErrorState
      title="Page Not Found"
      message="The page you're looking for doesn't exist or has been moved."
      onRetry={undefined}
      showHomeButton={true}
      showBackButton={true}
    />
  );
};

/**
 * Permission denied error component
 */
export const PermissionError = () => (
  <ErrorState
    title="Access Denied"
    message="You don't have permission to access this resource."
    onRetry={undefined}
    showHomeButton={true}
    showBackButton={true}
  />
);
