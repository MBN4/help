'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
  ArrowUpRight,
  Clock,
  ImagePlus,
  MessageCircle,
  MessagesSquare,
  Search,
  Settings2,
  Star,
  Store,
  Reply,
} from 'lucide-react';
import { getMyOwnedBusinesses } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import { useSession } from '@/lib/hooks/use-session';
import { listingImage } from '@/lib/utils/listing-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function AccountBusinessesPage(): React.ReactElement {
  const t = useTranslations('businessOwner');
  const { user } = useSession();
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState('All');
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-owned-businesses', user?.id],
    queryFn: async () => (await getMyOwnedBusinesses()).data,
  });
  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (!data)
    return (
      <div role="alert">
        {t('errorGeneric')} <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  const published = data.filter((b) => b.status === 'PUBLISHED').length;
  const reviews = data.reduce((sum, b) => sum + b.reviewCount, 0);
  const unanswered = data.reduce((sum, b) => sum + b.unanswered, 0);
  const rating = data.reduce(
    (sum, b) => sum + (b.averageRating ?? 0) * b.reviewCount,
    0,
  );
  const stats = [
    {
      icon: Store,
      value: `${published} / ${data.length}`,
      label: 'Published listings',
    },
    {
      icon: Star,
      value: reviews ? (rating / reviews).toFixed(1) : '—',
      label: 'Average rating',
    },
    { icon: MessagesSquare, value: reviews, label: 'Published reviews' },
    { icon: Reply, value: unanswered, label: 'Awaiting reply' },
  ];
  const visible = data.filter(
    (b) =>
      (filter === 'All' ||
        (filter === 'Awaiting reply'
          ? b.unanswered > 0
          : b.status !== 'PUBLISHED')) &&
      [b.name, b.category, b.city]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="owner-dashboard space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-brand-600">
            Biznes for owners
          </p>
          <h1 className="text-3xl font-extrabold">{t('dashboardTitle')}</h1>
        </div>
        <Button asChild variant="outline">
          <Link href="/search">
            <Search />
            Find a listing to claim
          </Link>
        </Button>
      </div>
      {data.length === 0 ? (
        <div className="space-y-4 rounded-3xl border bg-muted px-6 py-14 text-center">
          <Store className="mx-auto text-primary" size={42} />
          <p>{t('noOwnedBusinesses')}</p>
          <Button asChild>
            <Link href="/search">{t('browseToClaim')}</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((item, i) => (
              <div className={`metric metric-${i}`} key={item.label}>
                <item.icon size={21} />
                <strong className="mt-3 block text-3xl tracking-tight">
                  {item.value}
                </strong>
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            ))}
          </div>
          {reviews > 0 && (
            <div className="owner-progress">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Review replies</h2>
                  <p className="text-sm text-muted-foreground">
                    You’ve replied to {reviews - unanswered} of {reviews}{' '}
                    reviews.
                  </p>
                </div>
                <strong className="text-2xl text-emerald-800">
                  {Math.round((100 * (reviews - unanswered)) / reviews)}%
                </strong>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{
                    width: `${(100 * (reviews - unanswered)) / reviews}%`,
                  }}
                />
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
              {['All', 'Awaiting reply', 'Unpublished'].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className="rounded-lg px-3 py-2 text-sm font-medium transition aria-pressed:bg-white aria-pressed:shadow-sm"
                >
                  {f}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-64">
              <Search
                size={16}
                className="absolute left-3 top-3 text-muted-foreground"
              />
              <Input
                className="rounded-xl ps-9"
                aria-label="Search your listings"
                placeholder="Name, category or city"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          {!visible.length && (
            <p role="status" className="rounded-2xl border p-6 text-center">
              No matching listings.{' '}
              <button
                className="font-semibold text-primary"
                onClick={() => {
                  setFilter('All');
                  setSearch('');
                }}
              >
                Clear filters
              </button>
            </p>
          )}
          <div className="grid gap-4 xl:grid-cols-2">
            {visible.map((b) => {
              const path = `/account/businesses/${b.id}`;
              return (
                <article className="owner-listing card-hover" key={b.id}>
                  <div className="flex gap-3 p-4">
                    <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-primary">
                      {b.thumbnailUrl ? (
                        <Image
                          fill
                          sizes="96px"
                          className="object-cover"
                          src={listingImage(b.thumbnailUrl)}
                          alt=""
                        />
                      ) : (
                        <Store />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            b.status === 'PUBLISHED' ? 'open' : 'secondary'
                          }
                        >
                          {t(`status.${b.status}`)}
                        </Badge>
                        {b.status === 'PUBLISHED' && (
                          <Link
                            href={`/business/${b.slug}`}
                            className="flex items-center text-xs font-semibold text-muted-foreground hover:text-primary"
                            aria-label={`View ${b.name} publicly`}
                          >
                            View <ArrowUpRight size={14} />
                          </Link>
                        )}
                      </div>
                      <h2 className="text-lg font-bold leading-tight">
                        <Link className="hover:underline" href={path}>
                          {b.name}
                        </Link>
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {b.category} · {b.city}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs">
                        <Star fill="#ffba40" stroke="#d58500" size={14} />
                        <b>{b.averageRating?.toFixed(1) ?? '—'}</b> ·{' '}
                        {t('reviewCount', { count: b.reviewCount })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
                    <Button asChild size="sm">
                      <Link href={path}>
                        <Settings2 />
                        Manage
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={path + '#reviews'}>
                        <MessageCircle />
                        {b.unanswered ? `${b.unanswered} to reply` : 'Reviews'}
                      </Link>
                    </Button>
                    <Link
                      className="ms-auto rounded-lg p-2 hover:bg-muted"
                      aria-label={`Edit hours for ${b.name}`}
                      title="Edit hours"
                      href={path + '#hours'}
                    >
                      <Clock size={18} />
                    </Link>
                    <Link
                      className="rounded-lg p-2 hover:bg-muted"
                      aria-label={`Manage photos for ${b.name}`}
                      title="Photos"
                      href={path + '#photos'}
                    >
                      <ImagePlus size={18} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
