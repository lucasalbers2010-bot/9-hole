import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

interface SparkleEffectProps {
  active: boolean;
  x?: number;
  y?: number;
  color?: string;
}

export const SparkleEffect = ({ 
  active, 
  x = 50, 
  y = 50, 
  color = "text-clubhouse-gold" 
}: SparkleEffectProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (active) {
      setVisible(true);
      const timeout = setTimeout(() => setVisible(false), 800);
      return () => clearTimeout(timeout);
    }
  }, [active]);

  if (!visible) return null;

  return (
    <div
      className="absolute pointer-events-none z-40"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <Sparkles
        className={`w-12 h-12 ${color} animate-ping`}
        style={{ animationDuration: '0.8s' }}
      />
      <Sparkles
        className={`absolute inset-0 w-12 h-12 ${color} animate-pulse`}
        style={{ animationDuration: '0.8s' }}
      />
    </div>
  );
};
