'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type {
  BusinessManageProfile,
  BusinessPhoto,
  BusinessReview,
} from '@biznes/shared';
import {
  ApiError,
  getBusinessPhotos,
  getBusinessReviews,
  getManageProfile,
  updateBusinessLocation,
} from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Star,
  Clock,
  Store,
  ListChecks,
  Briefcase,
  Images,
  MapPin,
  MessagesSquare,
} from 'lucide-react';
import { CoreInfoForm } from '@/components/business-owner/core-info-form';
import { HoursEditor } from '@/components/business-owner/hours-editor';
import { FeaturesEditor } from '@/components/business-owner/features-editor';
import { ServicesEditor } from '@/components/business-owner/services-editor';
import { PhotosEditor } from '@/components/business-owner/photos-editor';
import { ReviewsEditor } from '@/components/business-owner/reviews-editor';
import { LazyPinDropMap } from '@/components/business-owner/lazy-pin-drop-map';

const sections = {
  info: Store,
  hours: Clock,
  features: ListChecks,
  services: Briefcase,
  photos: Images,
  location: MapPin,
  reviews: MessagesSquare,
};
const LAHORE_FALLBACK_CENTER = { lat: 31.5204, lng: 74.3587 };

function LocationEditor({
  business,
  onSaved,
}: {
  business: BusinessManageProfile;
  onSaved: (business: BusinessManageProfile) => void;
}): React.ReactElement {
  const t = useTranslations('businessOwner');
  const [coords, setCoords] = React.useState(
    business.location ?? LAHORE_FALLBACK_CENTER,
  );
  const [pending, setPending] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(): Promise<void> {
    setPending(true);
    setSaved(false);
    setError(null);
    try {
      const { data } = await updateBusinessLocation(business.id, coords);
      onSaved(data);
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('errorGeneric'));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="max-w-xl space-y-3">
      <LazyPinDropMap value={coords} onChange={setCoords} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {saved && <p className="text-sm text-success">{t('savedSuccess')}</p>}
      <Button type="button" disabled={pending} onClick={handleSave}>
        {t('saveChanges')}
      </Button>
    </div>
  );
}

export default function BusinessManagePage(): React.ReactElement {
  const t = useTranslations('businessOwner');
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;

  const [business, setBusiness] = React.useState<BusinessManageProfile | null>(
    null,
  );
  const [photos, setPhotos] = React.useState<BusinessPhoto[]>([]);
  const [reviews, setReviews] = React.useState<BusinessReview[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      setLoading(true);
      setLoadError(null);
      try {
        const [manageResult, photosResult, reviewsResult] = await Promise.all([
          getManageProfile(businessId),
          getBusinessPhotos(businessId, 1, 50).catch(() => ({
            data: [] as BusinessPhoto[],
          })),
          getBusinessReviews(businessId, 1, 50).catch(() => ({
            data: [] as BusinessReview[],
          })),
        ]);
        if (cancelled) {
          return;
        }
        setBusiness(manageResult.data);
        setPhotos(photosResult.data);
        setReviews(reviewsResult.data);
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err instanceof ApiError) {
          setLoadError(err.message);
        } else {
          setLoadError(t('errorGeneric'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [businessId, t]);

  React.useEffect(() => {
    if (loading) return;
    const hash = window.location.hash.slice(1);
    if (Object.hasOwn(sections, hash))
      document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' });
  }, [loading, businessId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (loadError || !business) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-destructive">
        {loadError ?? t('errorGeneric')}
      </div>
    );
  }

  return (
    <div className="owner-editor space-y-5">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary"
        href="/account/businesses"
      >
        <ArrowLeft size={16} />
        All businesses
      </Link>
      <div className="owner-cover">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            {t(`status.${business.status}`)}
          </span>
          {business.status === 'PUBLISHED' && (
            <Link
              className="flex items-center gap-1 text-sm font-semibold hover:underline"
              href={`/business/${business.slug}`}
            >
              View public page
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
        <h1 className="mb-2 mt-5 text-3xl font-extrabold text-white">
          {business.name}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-white/90">
          {business.category.name} · {business.city.name}
          <Star size={15} fill="#ffc25a" stroke="#ffc25a" />
          {business.aggregates.averageRating?.toFixed(1) ?? '—'} ·{' '}
          {t('reviewCount', { count: business.aggregates.reviewCount })}
        </div>
      </div>
      <nav
        aria-label="Listing sections"
        className="flex gap-1 overflow-x-auto rounded-2xl border bg-white p-2"
      >
        {Object.entries(sections).map(([id, Icon]) => (
          <a
            key={id}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-secondary hover:text-primary"
            href={'#' + id}
          >
            <Icon size={16} />
            {t(`sections.${id}`)}
          </a>
        ))}
      </nav>

      <section id="info" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.info')}</h2>
        <CoreInfoForm business={business} onSaved={setBusiness} />
      </section>

      <section id="hours" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.hours')}</h2>
        <HoursEditor business={business} onSaved={setBusiness} />
      </section>

      <section id="features" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.features')}</h2>
        <FeaturesEditor business={business} onSaved={setBusiness} />
      </section>

      <section id="services" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.services')}</h2>
        <ServicesEditor
          businessId={business.id}
          services={business.services}
          onChange={(services) =>
            setBusiness((current) =>
              current ? { ...current, services } : current,
            )
          }
        />
      </section>

      <section id="photos" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.photos')}</h2>
        <PhotosEditor
          businessId={business.id}
          value={photos}
          onChange={setPhotos}
        />
      </section>

      <section id="location" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.location')}</h2>
        <LocationEditor business={business} onSaved={setBusiness} />
      </section>

      <section id="reviews" className="scroll-mt-44 space-y-4">
        <h2 className="text-lg font-semibold">{t('sections.reviews')}</h2>
        <ReviewsEditor
          businessId={business.id}
          reviews={reviews}
          onChange={setReviews}
        />
      </section>
    </div>
  );
}
