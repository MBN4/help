'use client';

import {
  Users,
  MessagesSquare,
  Store,
  Flag,
  Images,
  ClipboardCheck,
  ArrowUpRight,
  RefreshCw,
  Star,
  CheckCircle2,
} from 'lucide-react';
import * as React from 'react';
import { ReviewCharts } from '@/components/analytics/review-charts';
import { reviewScores } from '@biznes/shared';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getAdminDashboard } from '@/lib/api';
import { useSession } from '@/lib/hooks/use-session';
import { Link } from '@/i18n/navigation';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

const colours = {
  PUBLISHED: '#0d9488',
  PENDING: '#eaa219',
  REJECTED: '#e54861',
  SUSPENDED: '#8173d6',
};

export default function AdminDashboardPage(): React.ReactElement {
  const t = useTranslations('admin');
  const { user } = useSession();
  const [chart, setChart] = React.useState<'areas' | 'ratings'>('areas');
  const { data, isFetching, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: getAdminDashboard,
  });
  if (!data)
    return isError ? (
      <div role="alert">
        Dashboard unavailable. <Button onClick={() => refetch()}>Retry</Button>
      </div>
    ) : (
      <Skeleton className="h-80 w-full" />
    );
  const status = Object.entries(data.businessesByStatus);
  const total = status.reduce((sum, [, n]) => sum + n, 0);
  const published = data.businessesByStatus.PUBLISHED;
  const queues = [
    {
      icon: ClipboardCheck,
      label: t('dashboard.pendingClaims'),
      count: data.pendingClaimsCount,
      href: '/admin/claims',
    },
    {
      icon: Flag,
      label: t('dashboard.openReports'),
      count: data.openReportsCount,
      href: '/admin/reports',
    },
    {
      icon: Images,
      label: t('dashboard.photosPending'),
      count: data.photosPendingCount,
      href: '/admin/content',
    },
  ];
  const pending = queues.reduce((sum, q) => sum + q.count, 0);
  const stats = [
    {
      icon: Store,
      label: t('nav.businesses'),
      count: total,
      href: '/admin/businesses',
    },
    {
      icon: Users,
      label: t('dashboard.totalUsers'),
      count: data.totalUsers,
      href: user?.role === 'ADMIN' ? '/admin/users' : null,
    },
    {
      icon: MessagesSquare,
      label: t('dashboard.totalReviews'),
      count: data.totalReviews,
      href: '/admin/content',
    },
    {
      icon: ClipboardCheck,
      label: 'Needs attention',
      count: pending,
      href: '#queues',
    },
  ];
  const ratings = reviewScores
    .filter(
      (score) =>
        Number.isInteger(score) ||
        data.publishedRatings.some((r) => r.rating === score),
    )
    .map((rating) => ({
      rating,
      count: data.publishedRatings.find((r) => r.rating === rating)?.count ?? 0,
    }));
  const reviews = ratings.reduce((sum, r) => sum + r.count, 0);
  const average = reviews
    ? (
        ratings.reduce((sum, r) => sum + r.rating * r.count, 0) / reviews
      ).toFixed(1)
    : '—';
  const maximum = Math.max(1, ...data.topAreas.map((c) => c.count));
  return (
    <div className="insights space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{t('dashboard.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {isError
              ? 'Refresh failed. Showing last available data.'
              : `Updated ${new Date(dataUpdatedAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' })} PKT`}
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <Button asChild>
            <Link href="/admin/businesses/new">+ Add restaurant</Link>
          </Button>
        )}
        <Button
          variant="outline"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          <RefreshCw className={isFetching ? 'motion-safe:animate-spin' : ''} />
          Refresh
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s, i) => {
          const body = (
            <>
              <span className="flex items-center justify-between">
                <s.icon size={21} />
                {s.href && <ArrowUpRight size={16} />}
              </span>
              <strong
                key={s.count}
                className="my-1 block text-3xl tracking-tight"
              >
                {s.count.toLocaleString()}
              </strong>
              <span className="text-sm font-medium">{s.label}</span>
            </>
          );
          const cls = 'metric metric-' + i;
          return s.href ? (
            <Link className={cls} key={s.label} href={s.href}>
              {body}
            </Link>
          ) : (
            <div className={cls} key={s.label}>
              {body}
            </div>
          );
        })}
      </div>
      <ReviewCharts days={data.reviewDays} />
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <Card className="p-5">
          <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-muted p-1">
            {(['areas', 'ratings'] as const).map((key) => (
              <button
                key={key}
                className="flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition aria-pressed:bg-white aria-pressed:shadow-sm"
                aria-pressed={chart === key}
                onClick={() => setChart(key)}
              >
                {key === 'areas' ? 'Top areas' : 'Star ratings'}
              </button>
            ))}
          </div>
          <div key={chart} className="bar-chart">
            {chart === 'areas' ? (
              <>
                <h2>Published businesses by area</h2>
                <p>Choose an area to see its listings.</p>
                {!data.topAreas.length && <p>No published listings yet.</p>}
                {data.topAreas.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/search?area=${c.slug}`}
                    className="chart-row hover:text-primary"
                  >
                    <span className="truncate">{c.name}</span>
                    <span>
                      <i style={{ width: `${(100 * c.count) / maximum}%` }} />
                    </span>
                    <b>{c.count}</b>
                  </Link>
                ))}
              </>
            ) : (
              <>
                <h2>{average} out of 5</h2>
                <p>{reviews} published reviews</p>
                {ratings.map((r) => (
                  <div key={r.rating} className="chart-row">
                    <span className="flex items-center gap-2">
                      {r.rating}
                      <Star size={15} fill="#f9b442" stroke="#e29214" />
                    </span>
                    <span>
                      <i
                        style={{
                          width: `${(100 * r.count) / Math.max(reviews, 1)}%`,
                          background: '#e49718',
                        }}
                      />
                    </span>
                    <b>{r.count}</b>
                  </div>
                ))}
              </>
            )}
          </div>
        </Card>
        <Card className="p-5">
          <h2>{t('dashboard.businessesByStatus')}</h2>
          <div className="relative mx-auto my-3 h-40 w-40">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 120 120"
              fill="none"
              strokeWidth="13"
              aria-hidden="true"
            >
              <circle cx="60" cy="60" r="50" stroke="#eff2f5" />
              {status.map(([key, count], i) => {
                const segment = (count * 100) / (total || 1);
                const offset =
                  (status.slice(0, i).reduce((sum, [, n]) => sum + n, 0) *
                    100) /
                  (total || 1);
                return (
                  <circle
                    className="status-ring"
                    key={key}
                    cx="60"
                    cy="60"
                    r="50"
                    pathLength="100"
                    stroke={colours[key as keyof typeof colours]}
                    strokeDasharray={`${segment} 100`}
                    strokeDashoffset={-offset}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 grid content-center text-center">
              <strong className="text-3xl">
                {total ? Math.round((published / total) * 100) + '%' : '—'}
              </strong>
              <span className="text-xs text-muted-foreground">Published</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {status.map(([key, n]) => (
              <div
                key={key}
                className="flex items-center gap-2 text-xs capitalize"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: colours[key as keyof typeof colours] }}
                />
                {key.toLowerCase()}
                <b className="ms-auto">{n}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card id="queues" className="scroll-mt-40 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2>Moderation queues</h2>
          {!pending && (
            <span className="flex items-center gap-2 text-sm text-emerald-800">
              <CheckCircle2 size={16} />
              All clear
            </span>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {queues.map((q) => (
            <Link
              className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm transition hover:bg-secondary"
              key={q.label}
              href={q.href}
            >
              <q.icon size={17} />
              {q.label}
              <b className="ms-auto">{q.count}</b>
              <ArrowUpRight size={14} />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
