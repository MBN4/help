'use client';

import { useSession } from '@/lib/hooks/use-session';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getMyReviews } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import { RatingBadge } from '@/components/business/rating-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ModerationStatusBanner } from '@/components/moderation/moderation-status-banner';

export default function AccountReviewsPage(): React.ReactElement {
  const t = useTranslations('account');
  const { user } = useSession();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-reviews', user?.id],
    queryFn: async () => (await getMyReviews(1, 50)).data,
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
      <h1 className="font-display text-2xl font-bold">{t('reviewsTitle')}</h1>
      {isLoading && <Skeleton className="h-32 w-full" />}
      {!isLoading && data?.length === 0 && (
        <div className="space-y-4 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">{t('reviewsEmpty')}</p>
          <Button asChild>
            <Link href="/search">Explore Lahore restaurants</Link>
          </Button>
        </div>
      )}
      <div className="space-y-4">
        {data?.map((review) => (
          <article
            key={review.id}
            className="space-y-2 rounded border border-border bg-white p-4"
          >
            <Link
              href={`/business/${review.business.slug}`}
              className="font-display text-base font-bold hover:underline"
            >
              {review.business.name}
            </Link>
            <div className="flex items-center gap-2">
              <RatingBadge rating={review.rating} />
              <strong className="text-sm">{review.rating.toFixed(1)}</strong>
              <time
                dateTime={review.createdAt}
                className="text-sm text-muted-foreground"
              >
                {new Date(review.createdAt).toLocaleDateString('en-GB', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </time>
            </div>
            {review.title && <p className="font-semibold">{review.title}</p>}
            {review.body && (
              <p className="text-sm leading-relaxed text-ink">{review.body}</p>
            )}
            <ModerationStatusBanner
              targetType="REVIEW"
              targetId={review.id}
              status={review.status}
              moderationReason={review.moderationReason}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
