'use client';

import * as React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export function StarRatingInput({
  value,
  onChange,
  label,
  size = 'md',
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  const buttons = React.useRef<Array<HTMLButtonElement | null>>([]);
  function navigate(event: React.KeyboardEvent, score: number) {
    const keys: Record<string, number> = {
      ArrowUp: score + 0.5,
      ArrowRight: score + 0.5,
      ArrowDown: score - 0.5,
      ArrowLeft: score - 0.5,
      Home: 0.5,
      End: 5,
    };
    const next = keys[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    const selected = Math.max(0.5, Math.min(5, next));
    setHover(0);
    buttons.current[selected * 2 - 1]?.focus();
    onChange(selected);
  }
  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div
        role="radiogroup"
        aria-label={label}
        className="flex"
        onPointerLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.max(0, Math.min(1, shown - star + 1));
          return (
            <div
              key={star}
              className={cn(
                'relative flex transition-transform motion-reduce:transition-none',
                size === 'sm' ? 'h-9 w-8' : 'h-11 w-10',
                hover && Math.ceil(hover) === star && 'scale-110',
              )}
            >
              <Star
                aria-hidden
                className="absolute inset-0 m-auto h-full w-full p-0.5 text-muted-foreground/40"
              />
              <Star
                aria-hidden
                className="absolute inset-0 h-full w-full fill-star-gold p-0.5 text-star-gold"
                style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
              />
              {[star - 0.5, star].map((score) => (
                <button
                  type="button"
                  key={score}
                  role="radio"
                  aria-checked={value === score}
                  aria-label={`${score} star${score === 1 ? '' : 's'}`}
                  tabIndex={score === (value || 0.5) ? 0 : -1}
                  ref={(button) => {
                    buttons.current[score * 2 - 1] = button;
                  }}
                  className="relative h-full w-1/2 touch-manipulation rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') setHover(score);
                  }}
                  onKeyDown={(e) => navigate(e, score)}
                  onClick={() => {
                    setHover(0);
                    onChange(score);
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
      <span
        aria-hidden
        className="min-w-8 text-sm font-bold tabular-nums text-ink"
      >
        {shown ? shown.toFixed(1) : '—'}
      </span>
    </div>
  );
}
