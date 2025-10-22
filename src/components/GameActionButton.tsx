import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface GameActionButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'outlined';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  className?: string;
}

/**
 * Premium game action button with Apple-grade styling
 */
export const GameActionButton = ({
  children,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  icon,
  className = ''
}: GameActionButtonProps) => {
  const sizeClasses = {
    sm: 'h-10 px-4 text-sm',
    md: 'h-14 px-6 text-base',
    lg: 'h-16 px-8 text-lg'
  };

  const variantClasses = {
    primary: 'btn-game-primary',
    secondary: 'bg-white/10 backdrop-blur border-2 border-white/30 hover:bg-white/20',
    outlined: 'bg-transparent border-2 border-white hover:bg-white/10'
  };

  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        font-bold tracking-wide
        touch-target
        gpu-accelerate
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </Button>
  );
};
