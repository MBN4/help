'use client';

import * as React from 'react';
import { ChartNoAxesCombined, Star } from 'lucide-react';
import type { ReviewDay } from '@biznes/shared';
import { Card } from '@/components/ui/card';

const formatDay = (date: string) =>
  new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
export function ReviewCharts({ days }: { days: ReviewDay[] }) {
  const [period, setPeriod] = React.useState(7);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [score, setScore] = React.useState<number | null>(null);
  const gradient = React.useId().replaceAll(':', '');
  const totals = Array<number>(10).fill(0);
  let total = 0;
  const points = days.slice(-period).map(({ day, scores }, index) => {
    const count = scores.reduce((n, v, i) => {
      totals[i] = (totals[i] ?? 0) + v;
      return n + v;
    }, 0);
    total += count;
    return { day, count, total, index };
  });
  // Space points by how many days actually exist, so a short history still spans the full width.
  const last = Math.max(1, points.length - 1);
  const plotted = points.map((p) => ({ ...p, x: (100 * p.index) / last }));
  const active = plotted[selected ?? plotted.length - 1];
  if (!active) return null;
  const height = (count: number) => 100 - (96 * count) / Math.max(1, total);
  const line = plotted.map((p) => p.x + ',' + height(p.total)).join(' ');
  const peak = Math.max(1, ...totals);
  const current = selected ?? points.length - 1;
  return (
    <section aria-label="Review analytics" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ChartNoAxesCombined className="text-teal-600" size={20} />
          Review analytics
        </h2>
        <div className="flex gap-1 rounded-xl bg-muted p-1">
          {[7, 30].map((n) => (
            <button
              key={n}
              aria-pressed={n === period}
              onClick={() => {
                setPeriod(n);
                setSelected(null);
                setScore(null);
              }}
              className="rounded-lg px-3 py-1.5 text-sm font-semibold transition aria-pressed:bg-card aria-pressed:shadow-sm"
            >
              {n} days
            </button>
          ))}
        </div>
      </div>
      <div
        key={period}
        className="review-plots grid gap-4 lg:grid-cols-[1.3fr_1fr]"
      >
        <Card className="min-w-0 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Review growth</h3>
            <span className="text-xs text-muted-foreground">Lahore time</span>
          </div>
          <div
            className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums"
            aria-live="polite"
          >
            <strong className="text-3xl">{active.total}</strong>
            <span className="text-sm text-muted-foreground">
              cumulative · +{active.count} on {formatDay(active.day)}
            </span>
          </div>
          <div className="mt-5 flex gap-3">
            <div
              aria-hidden
              className="flex flex-col justify-between text-right text-xs text-muted-foreground"
            >
              <span>{Math.max(1, total)}</span>
              <span>{total > 1 ? Math.floor(total / 2) : ''}</span>
              <span>0</span>
            </div>
            <div className="relative h-36 flex-1">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
                aria-hidden
              >
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#0d9488" stopOpacity=".3" />
                    <stop offset="1" stopColor="#14b8a6" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                {[4, 52, 100].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="100"
                    y2={y}
                    stroke="currentColor"
                    opacity=".12"
                    strokeDasharray="4 4"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <polygon
                  className="plot-fill"
                  points={'0,100 ' + line + ' 100,100'}
                  fill={`url(#${gradient})`}
                />
                <polyline
                  className="plot-line"
                  points={line}
                  vectorEffect="non-scaling-stroke"
                  stroke="#0d9488"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <div
                className="plot-marker absolute top-0 h-full border-l border-dashed border-teal-600/60"
                style={{ left: active.x + '%' }}
              >
                <span
                  className="plot-marker absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-teal-600 shadow"
                  style={{ top: height(active.total) + '%' }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={last}
                value={current}
                aria-label="Inspect review date"
                aria-valuetext={`${formatDay(active.day)}, ${active.count} new, ${active.total} cumulative`}
                onChange={(e) => setSelected(Number(e.target.value))}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse') {
                    const box = e.currentTarget.getBoundingClientRect();
                    setSelected(
                      Math.round(((e.clientX - box.left) / box.width) * last),
                    );
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setSelected(null);
                }}
                className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
              />
            </div>
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted-foreground">
            <span>{formatDay(points[0]!.day)}</span>
            <span>
              {total ? 'Published reviews' : 'No reviews in this period'}
            </span>
            <span>{formatDay(points[points.length - 1]!.day)}</span>
          </div>
        </Card>
        <Card className="min-w-0 p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Star size={17} className="fill-amber-400 text-amber-400" />
            Ratings by score
          </h3>
          <p
            className="mt-2 flex items-baseline gap-2 tabular-nums"
            aria-live="polite"
          >
            <strong className="text-3xl">
              {score === null ? total : totals[score]}
            </strong>
            <span className="text-sm text-muted-foreground">
              {score === null
                ? 'published reviews'
                : `rated ${(score + 1) / 2} / 5`}
            </span>
          </p>
          <div className="mt-5 flex h-44 gap-1">
            {totals.map((count, i) => (
              <button
                type="button"
                key={i}
                aria-label={`${(i + 1) / 2} stars, ${count} reviews`}
                aria-pressed={score === i}
                className="group flex min-w-0 flex-1 flex-col items-center gap-2 text-xs tabular-nums"
                onClick={() => setScore(score === i ? null : i)}
              >
                <span className="flex w-full max-w-8 flex-1 items-end rounded-md bg-indigo-500/5">
                  <span
                    className="plot-bar w-full rounded-md bg-indigo-500 transition-colors group-hover:bg-indigo-400 group-aria-pressed:bg-teal-600"
                    style={{
                      height: (100 * count) / peak + '%',
                      animationDelay: i * 45 + 'ms',
                    }}
                  />
                </span>
                <span>{(i + 1) / 2}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
