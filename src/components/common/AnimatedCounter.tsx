import React, { useEffect, useState } from "react";
import { formatMoney } from "../../lib/currencies";

interface AnimatedCounterProps {
  value: number;
  currency: string;
  stealth?: boolean;
  prefix?: string;
  duration?: number;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  currency,
  stealth = false,
  prefix = "",
  duration = 800,
}) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = displayValue;
    const endValue = value;

    if (startValue === endValue) return;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Ease out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startValue + (endValue - startValue) * easeProgress);
      setDisplayValue(current);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    const animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, [value, duration]);

  if (stealth) {
    return <span>••••••</span>;
  }

  return (
    <span>
      {prefix}
      {formatMoney(displayValue, currency, false)}
    </span>
  );
};
