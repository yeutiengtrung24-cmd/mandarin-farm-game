import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface XpBurstProps {
  amount: number;
  trigger: number;
  className?: string;
}

const PETALS = [
  { x: -54, y: -74, r: -120 },
  { x: 62, y: -62, r: 140 },
  { x: -28, y: -96, r: 90 },
  { x: 34, y: -88, r: -160 },
  { x: 78, y: -28, r: 110 },
];

export const XpBurst: React.FC<XpBurstProps> = ({
  amount,
  trigger,
  className,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!trigger) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1050);
    return () => window.clearTimeout(timer);
  }, [trigger]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 z-20 overflow-visible',
        className,
      )}
    >
      <span className="xp-burst font-display absolute left-1/2 top-1/2 -translate-x-1/2 rounded-full border-2 border-el-border-strong bg-[var(--yt-gold)] px-3 py-1 text-sm font-extrabold text-el-ink shadow-[0_3px_0_var(--el-border)]">
        +{amount} XP
      </span>
      {PETALS.map((petal, index) => (
        <span
          key={index}
          className="petal left-1/2 top-1/2"
          style={
            {
              '--petal-x': `${petal.x}px`,
              '--petal-y': `${petal.y}px`,
              '--petal-r': `${petal.r}deg`,
              animationDelay: `${index * 30}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export default XpBurst;
