import { Card } from './Card';

interface NineHoleCardProps {
  value: number;
  revealed: boolean;
  onClick?: () => void;
  selected?: boolean;
  animating?: 'flip' | 'move' | 'draw' | null;
  disabled?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  /** Enable touch-hold selection highlight (for initial card selection) */
  enableTouchHighlight?: boolean;
  /** Optional label to display below the card */
  label?: string;
  /** Badge content (e.g., card count) */
  badge?: React.ReactNode;
}

/**
 * Nine Hole Family Edition card component
 *
 * This is now an alias for the unified Card component to maintain
 * backward compatibility while ensuring visual parity across all card types.
 */
export const NineHoleCard = (props: NineHoleCardProps) => {
  return <Card {...props} />;
};

NineHoleCard.displayName = 'NineHoleCard';
