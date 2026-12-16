'use client';

import { useQuery } from '@tanstack/react-query';
import { Heart, Camera, MessagesSquare } from 'lucide-react';
import { getMyPhotos, getMyReviews } from '@/lib/api';
import { useFavoriteIds } from '@/lib/hooks/use-favorites';
import { useSession } from '@/lib/hooks/use-session';
import { Link } from '@/i18n/navigation';

export function ProfileOverview() {
  const { user } = useSession();
  const { favoriteIds, isLoading } = useFavoriteIds();
  const reviews = useQuery({
    queryKey: ['contribution-count', 'reviews', user?.id],
    queryFn: async () => (await getMyReviews(1, 1)).meta?.total ?? null,
    enabled: !!user,
  });
  const photos = useQuery({
    queryKey: ['contribution-count', 'photos', user?.id],
    queryFn: async () => (await getMyPhotos(1, 1)).meta?.total ?? null,
    enabled: !!user,
  });
  const stats = [
    {
      icon: Heart,
      label: 'Saved places',
      path: 'favorites',
      value: isLoading ? null : favoriteIds.size,
    },
    {
      icon: MessagesSquare,
      label: 'Reviews',
      path: 'reviews',
      value: reviews.data,
    },
    { icon: Camera, label: 'Photos', path: 'photos', value: photos.data },
  ];
  return (
    <section className="profile-overview">
      <h1 className="text-3xl font-bold">
        Welcome back, {user?.name.split(' ')[0]}
      </h1>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map((s, i) => (
          <Link
            key={s.path}
            href={`/account/${s.path}`}
            className={`metric metric-${i}`}
          >
            <s.icon size={20} />
            <strong className="mt-2 block text-2xl">{s.value ?? '—'}</strong>
            <span className="text-xs font-medium sm:text-sm">{s.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
