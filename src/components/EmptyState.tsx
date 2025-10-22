import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Reusable empty state component for lists and collections
 * Provides consistent UX when no data is available
 */
export const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}: EmptyStateProps) => {
  return (
    <Card className={`glass-panel p-8 ${className}`}>
      <div className="flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-clubhouse-gold/10 flex items-center justify-center">
          <Icon className="w-8 h-8 text-clubhouse-gold" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-xl font-playfair font-bold elegant-text">
            {title}
          </h3>
          <p className="text-muted-foreground max-w-sm">
            {description}
          </p>
        </div>

        {actionLabel && onAction && (
          <Button
            onClick={onAction}
            className="btn-premium mt-4"
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
};
