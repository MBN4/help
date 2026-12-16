'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Shuffle, Star, Sparkles, ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { searchBusinesses } from '@/lib/api';
import { useSession } from '@/lib/hooks/use-session';
import { useAreas } from '@/lib/hooks/use-areas';
import { listingImage } from '@/lib/utils/listing-image';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from '@/components/ui/select';
import { FavoriteButton } from '@/components/business/favorite-button';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const interests = ['Explore all', 'Cafés', 'Open now', 'Top rated'];

export function DailyPick() {
  const { user } = useSession();
  const areas = useAreas('lahore');
  const [area, setArea] = React.useState('all');
  const [interest, setInterest] = React.useState(0);
  const [step, setStep] = React.useState(0);
  const storageKey = 'biznes:lahore-food:' + user?.id;
  React.useEffect(() => {
    if (!user?.id) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      setArea(typeof saved?.area === 'string' ? saved.area : 'all');
      setInterest(
        Number.isInteger(saved?.interest) && interests[saved.interest]
          ? saved.interest
          : 0,
      );
    } catch {
      /* Preferences are optional when storage is disabled. */
    }
    setStep(0);
  }, [storageKey, user]);
  function choose(nextArea: string, nextInterest: number) {
    setArea(nextArea);
    setInterest(nextInterest);
    setStep(0);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ area: nextArea, interest: nextInterest }),
      );
    } catch {
      /* In-memory selection still works. */
    }
  }
  const { data, isError, refetch } = useQuery({
    queryKey: ['daily-picks', area, interest],
    enabled: !!user,
    queryFn: async () =>
      (
        await searchBusinesses({
          area: area === 'all' ? undefined : area,
          category: interest === 1 ? 'cafes-coffee' : undefined,
          openNow: interest === 2 ? true : undefined,
          minRating: interest === 3 ? 4 : undefined,
          sort: 'rating',
          perPage: 30,
        })
      ).data,
    staleTime: 60000,
  });
  if (!user) return null;
  // Rotate once per calendar day in Pakistan. Manual browsing stays within the current results.
  const day = Math.floor((Date.now() + 5 * 3600000) / 86400000);
  const pick = data?.length ? data[(day + step) % data.length] : undefined;
  return (
    <section aria-label="Daily discovery" className="daily-pick">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="text-primary" size={22} />
          Today’s pick
        </h2>
        <Select value={area} onValueChange={(value) => choose(value, interest)}>
          <SelectTrigger
            className="w-44 rounded-xl"
            aria-label="Discovery area"
          >
            <MapPin size={16} />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All areas</SelectItem>
            {areas.data?.map((c) => (
              <SelectItem value={c.slug} key={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="my-4 flex flex-wrap gap-2">
        {interests.map((label, i) => (
          <button
            key={label}
            aria-pressed={interest === i}
            onClick={() => choose(area, i)}
            className="rounded-full border px-3 py-2 text-sm font-medium transition hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      {isError ? (
        <Button variant="outline" onClick={() => refetch()}>
          Retry recommendations
        </Button>
      ) : !data ? (
        <Skeleton className="h-64 w-full" />
      ) : !pick ? (
        <div className="rounded-2xl border p-6">
          No matches right now.{' '}
          <button
            className="font-semibold text-primary"
            onClick={() => choose('all', 0)}
          >
            Explore all areas
          </button>
        </div>
      ) : (
        <div className="pick-stage">
          <div key={pick.id} className="pick-photo">
            {pick.thumbnailUrl ? (
              <Image
                src={listingImage(pick.thumbnailUrl)}
                fill
                sizes="(max-width: 640px) 100vw, 45vw"
                alt={pick.name}
                className="object-cover"
              />
            ) : (
              <MapPin size={56} />
            )}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-4 p-5 md:p-8">
            <div
              aria-live="polite"
              aria-atomic="true"
              key={pick.slug}
              className="pick-copy"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-white/80">
                <MapPin size={16} />
                {[pick.area?.name, pick.city.name].filter(Boolean).join(', ')}
              </div>
              <h3 className="text-2xl font-bold text-white md:text-3xl">
                <Link
                  href={`/business/${pick.slug}`}
                  className="hover:underline"
                >
                  {pick.name}
                </Link>
              </h3>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                {pick.averageRating !== null && (
                  <>
                    <Star size={16} fill="#ffc353" stroke="#ffc353" />
                    {pick.averageRating.toFixed(1)} ({pick.reviewCount}) ·{' '}
                  </>
                )}
                {pick.category.name}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm">
                <Link href={`/business/${pick.slug}`}>
                  View place <ArrowUpRight />
                </Link>
              </Button>
              <span className="text-ink">
                <FavoriteButton
                  key={pick.id}
                  businessId={pick.id}
                  variant="full"
                />
              </span>
              {data.length > 1 && (
                <button
                  onClick={() => setStep(step + 1)}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold hover:bg-white/10"
                >
                  <Shuffle size={16} />
                  Show another
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
