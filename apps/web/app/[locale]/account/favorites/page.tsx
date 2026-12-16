'use client';

import { useSession } from '@/lib/hooks/use-session';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getMyFavorites } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import { BusinessCard } from '@/components/business/business-card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AccountFavoritesPage(): React.ReactElement {
  const t = useTranslations('account');
  const { user } = useSession();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-favorites', user?.id],
    queryFn: async () => (await getMyFavorites(1, 50)).data,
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
      <h1 className="text-2xl font-bold">{t('favoritesTitle')}</h1>
      {isLoading && <Skeleton className="h-32 w-full" />}
      {!isLoading && data?.length === 0 && (
        <div className="space-y-4 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">{t('favoritesEmpty')}</p>
          <Button asChild>
            <Link href="/search">Explore Lahore restaurants</Link>
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {data?.map((business) => (
          <BusinessCard key={business.id} business={business} />
        ))}
      </div>
    </div>
  );
}
