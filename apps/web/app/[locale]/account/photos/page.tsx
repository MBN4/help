'use client';

import { listingImage } from '@/lib/utils/listing-image';
import Image from 'next/image';
import { useSession } from '@/lib/hooks/use-session';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getMyPhotos } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { ModerationStatusBanner } from '@/components/moderation/moderation-status-banner';

export default function AccountPhotosPage(): React.ReactElement {
  const t = useTranslations('account');
  const { user } = useSession();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-photos', user?.id],
    queryFn: async () => (await getMyPhotos(1, 50)).data,
  });

  return (
    <div className="space-y-4">
      <Link className="text-sm font-medium hover:underline" href="/account">
        ← Back to profile
      </Link>
      {isError && (
        <div role="alert">
          Could not load this section.{' '}
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}
      <h1 className="text-2xl font-bold">{t('photosTitle')}</h1>
      {isLoading && <Skeleton className="h-32 w-full" />}
      {!isLoading && data?.length === 0 && (
        <div className="space-y-4 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">{t('photosEmpty')}</p>
          <Button asChild>
            <Link href="/search">Explore Lahore restaurants</Link>
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {data?.map((photo) => {
          const image = (
            <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              <Image
                src={listingImage(photo.cardUrl ?? photo.url)}
                alt={photo.caption ?? ''}
                fill
                sizes="(min-width: 640px) 20vw, 33vw"
                className="object-cover"
              />
            </div>
          );
          return (
            <div key={photo.id} className="space-y-1.5">
              {photo.business ? (
                <Link href={`/business/${photo.business.slug}`}>{image}</Link>
              ) : (
                image
              )}
              <ModerationStatusBanner
                targetType="PHOTO"
                targetId={photo.id}
                status={photo.status}
                moderationReason={photo.moderationReason}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
