'use client';

import Image from 'next/image';
import { useLinkStatus } from 'next/link';
import { ArrowUpRight, LoaderCircle, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { Heart, Camera, MessagesSquare } from 'lucide-react';
import { getMyPhotos, getMyReviews } from '@/lib/api';
import { useFavoriteIds } from '@/lib/hooks/use-favorites';
import { useSession } from '@/lib/hooks/use-session';
import { Link } from '@/i18n/navigation';

function CardAction() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span role="status">
      <LoaderCircle className="motion-safe:animate-spin" size={17} />
      <span className="sr-only">Opening…</span>
    </span>
  ) : (
    <ArrowUpRight size={17} />
  );
}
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
      <div className="flex flex-wrap items-center gap-4">
        {user?.avatarUrl ? (
          <Image
            unoptimized
            src={user.avatarUrl}
            width={76}
            height={76}
            className="size-[76px] rounded-full object-cover"
            alt="Profile photo"
          />
        ) : (
          <span className="grid size-[76px] place-items-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700">
            {user?.name.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold sm:text-3xl">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          {user && (
            <Link
              href={`/reviewers/${user.id}`}
              className="text-sm text-muted-foreground hover:underline"
            >
              View public profile
            </Link>
          )}
        </div>
        <Button asChild variant="outline">
          <Link href="/account/edit">
            <Pencil />
            Edit profile
          </Link>
        </Button>
      </div>
      {user?.bio && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm">
          {user.bio}
        </p>
      )}
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map((s, i) => (
          <Link
            prefetch={true}
            key={s.path}
            href={`/account/${s.path}`}
            className={`metric metric-${i}`}
          >
            <span className="flex justify-between">
              <s.icon size={20} />
              <CardAction />
            </span>
            <strong className="mt-2 block text-2xl">{s.value ?? '—'}</strong>
            <span className="text-xs font-medium sm:text-sm">{s.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
