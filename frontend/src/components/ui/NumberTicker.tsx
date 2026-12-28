// src/components/ui/NumberTicker.tsx
import React, { useEffect, useRef, useState } from 'react';

interface NumberTickerProps {
  value: number;
  className?: string;
}

/**
 * Purposeful Magic UI style numeric transition with tabular numerals.
 */
export const NumberTicker: React.FC<NumberTickerProps> = ({ value, className = '' }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [bumping, setBumping] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    prevRef.current = end;

    setBumping(true);
    const bumpTimer = window.setTimeout(() => setBumping(false), 240);

    const diff = end - start;
    const steps = Math.min(Math.abs(diff), 12);
    if (steps <= 1) {
      setDisplayValue(end);
      return () => window.clearTimeout(bumpTimer);
    }

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + diff * eased));
      if (step >= steps) {
        window.clearInterval(interval);
        setDisplayValue(end);
      }
    }, 24);

    return () => {
      window.clearTimeout(bumpTimer);
      window.clearInterval(interval);
    };
  }, [value]);

  return (
    <span className={`number-ticker ${bumping ? 'bump' : ''} ${className}`.trim()}>
      {displayValue}
    </span>
  );
};
