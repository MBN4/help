'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import {
  MapPin,
  Shuffle,
  Star,
  Sparkles,
  ArrowUpRight,
  Megaphone,
  Pause,
  Play,
} from 'lucide-react';
import type { BusinessSummary } from '@biznes/shared';
import { Link } from '@/i18n/navigation';
import { searchBusinesses } from '@/lib/api';
import { useSession } from '@/lib/hooks/use-session';
import { useAreas } from '@/lib/hooks/use-areas';
import { useDiscoveryArea } from '@/lib/stores/discovery-area-store';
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
const ROTATE_MS = 6000;
/** One sponsored "feature your business" slot after every this many places. */
const AD_EVERY = 3;

type Slot = { kind: 'place'; place: BusinessSummary } | { kind: 'ad' };

export function DailyPick() {
  const { user } = useSession();
  const areas = useAreas('lahore');
  const areaSlug = useDiscoveryArea((s) => s.area);
  const setAreaSlug = useDiscoveryArea((s) => s.setArea);
  const area = areaSlug || 'all';
  const [interest, setInterest] = React.useState(0);
  const [step, setStep] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [holding, setHolding] = React.useState(false);
  const storageKey = 'biznes:lahore-food:' + (user?.id ?? 'guest');
  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      if (typeof saved?.area === 'string') setAreaSlug(saved.area);
      setInterest(
        Number.isInteger(saved?.interest) && interests[saved.interest]
          ? saved.interest
          : 0,
      );
    } catch {
      /* Preferences are optional when storage is disabled. */
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPaused(true);
    }
  }, [storageKey, setAreaSlug]);
  // Persist whichever control changed the area (this card or the hero search bar).
  React.useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ area, interest }));
    } catch {
      /* In-memory selection still works. */
    }
    setStep(0);
  }, [area, interest, storageKey]);

  const { data, isError, refetch } = useQuery({
    queryKey: ['daily-picks', area, interest],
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

  // Start from a different place each day (Pakistan time), then rotate through the rest.
  const day = Math.floor((Date.now() + 5 * 3600000) / 86400000);
  const slots = React.useMemo<Slot[]>(() => {
    if (!data?.length) return [];
    const ordered = data.map((_, i) => data[(day + i) % data.length]!);
    const out: Slot[] = [];
    ordered.forEach((place, i) => {
      out.push({ kind: 'place', place });
      if (data.length >= AD_EVERY && (i + 1) % AD_EVERY === 0) {
        out.push({ kind: 'ad' });
      }
    });
    return out;
  }, [data, day]);

  React.useEffect(() => {
    if (paused || holding || slots.length < 2) return;
    const id = setTimeout(() => setStep((s) => s + 1), ROTATE_MS);
    return () => clearTimeout(id);
  }, [step, paused, holding, slots.length]);

  const slot = slots.length ? slots[step % slots.length] : undefined;
  const areaName = areas.data?.find((a) => a.slug === area)?.name;

  return (
    <section aria-label="Featured spot" className="daily-pick">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="text-primary" size={22} />
          Featured spot{areaName ? ` in ${areaName}` : ''}
        </h2>
        <Select value={area} onValueChange={setAreaSlug}>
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
            onClick={() => setInterest(i)}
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
      ) : !slot ? (
        <div className="rounded-2xl border p-6">
          No matches right now.{' '}
          <button
            className="font-semibold text-primary"
            onClick={() => {
              setAreaSlug('all');
              setInterest(0);
            }}
          >
            Explore all areas
          </button>
        </div>
      ) : (
        <div
          className="pick-stage"
          onMouseEnter={() => setHolding(true)}
          onMouseLeave={() => setHolding(false)}
          onFocus={() => setHolding(true)}
          onBlur={() => setHolding(false)}
        >
          {slot.kind === 'ad' ? (
            <FeatureYourBusiness areaName={areaName} />
          ) : (
            <PlaceSlide place={slot.place} />
          )}
          {slots.length > 1 && (
            <div className="pick-nav">
              <div className="pick-progress" aria-hidden>
                {slots.map((s, i) => (
                  <span
                    key={i}
                    data-ad={s.kind === 'ad' || undefined}
                    data-active={i === step % slots.length || undefined}
                    data-running={
                      (i === step % slots.length && !paused && !holding) ||
                      undefined
                    }
                    style={{ animationDuration: ROTATE_MS + 'ms' }}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label={
                  paused ? 'Play featured spots' : 'Pause featured spots'
                }
                onClick={() => setPaused(!paused)}
                className="rounded-lg p-2 hover:bg-white/10"
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold hover:bg-white/10"
              >
                <Shuffle size={16} />
                Show another
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function PlaceSlide({ place }: { place: BusinessSummary }) {
  return (
    <>
      <div key={place.id} className="pick-photo">
        {place.thumbnailUrl ? (
          <Image
            src={listingImage(place.thumbnailUrl)}
            fill
            sizes="(max-width: 640px) 100vw, 45vw"
            alt={place.name}
            className="object-cover"
          />
        ) : (
          <MapPin size={56} />
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-4 p-5 pb-16 md:p-8 md:pb-16">
        <div
          aria-live="polite"
          aria-atomic="true"
          key={place.slug}
          className="pick-copy"
        >
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-white/80">
            <MapPin size={16} />
            {[place.area?.name, place.city.name].filter(Boolean).join(', ')}
          </div>
          <h3 className="text-2xl font-bold text-white md:text-3xl">
            <Link href={`/business/${place.slug}`} className="hover:underline">
              {place.name}
            </Link>
          </h3>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {place.averageRating !== null && (
              <>
                <Star size={16} fill="#ffc353" stroke="#ffc353" />
                {place.averageRating.toFixed(1)} ({place.reviewCount}) ·{' '}
              </>
            )}
            {place.category.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm">
            <Link href={`/business/${place.slug}`}>
              View place <ArrowUpRight />
            </Link>
          </Button>
          <span className="text-ink">
            <FavoriteButton
              key={place.id}
              businessId={place.id}
              variant="full"
            />
          </span>
        </div>
      </div>
    </>
  );
}

/** House ad shown in the rotation, inviting owners to promote their listing. */
function FeatureYourBusiness({ areaName }: { areaName?: string }) {
  return (
    <>
      <div className="pick-photo pick-ad-art" aria-hidden>
        <Megaphone size={64} />
      </div>
      <div className="pick-copy flex min-w-0 flex-col justify-center gap-4 p-5 pb-16 md:p-8 md:pb-16">
        <div>
          <span className="mb-2 inline-block rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-900">
            Sponsored spot available
          </span>
          <h3 className="text-2xl font-bold text-white md:text-3xl">
            Feature your business here
          </h3>
          <p className="mt-2 text-sm text-white/80">
            Get in front of people looking for food
            {areaName ? ` in ${areaName}` : ' across Lahore'}. Claim your
            listing and promote it in this spot.
          </p>
        </div>
        <div>
          <Button asChild size="sm">
            <Link href="/account/businesses">
              Feature my business <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
