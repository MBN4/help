'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { User } from 'lucide-react';
import { logout } from '@/lib/api';
import { useSession, useInvalidateSession } from '@/lib/hooks/use-session';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function UserMenu(): React.ReactElement {
  const t = useTranslations('nav');
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useSession();
  const invalidateSession = useInvalidateSession();

  async function handleLogout(): Promise<void> {
    await logout().catch(() => undefined);
    await invalidateSession();
    router.push('/');
  }

  if (isLoading) {
    return (
      <Skeleton className="h-9 w-20 group-data-[overlay=true]/hdr:bg-white/20" />
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-3 text-sm font-medium text-ink/80 group-data-[overlay=true]/hdr:text-white">
        <Button
          asChild
          size="sm"
          variant="outline"
          className="group-data-[overlay=true]/hdr:border-white group-data-[overlay=true]/hdr:bg-transparent group-data-[overlay=true]/hdr:text-white group-data-[overlay=true]/hdr:hover:bg-white/15"
        >
          <Link href="/login">{t('login')}</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/register">{t('signup')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm font-medium text-ink/80 group-data-[overlay=true]/hdr:text-white">
      {(user?.role === 'ADMIN' || user?.role === 'MODERATOR') && (
        <Link className="font-semibold hover:underline" href="/admin">
          Admin
        </Link>
      )}
      <Link
        href={
          user?.role === 'BUSINESS_OWNER' ? '/account/businesses' : '/account'
        }
        className="flex items-center gap-1.5 hover:text-ink"
      >
        {user?.avatarUrl ? (
          <Image
            unoptimized
            src={user.avatarUrl}
            alt=""
            width={30}
            height={30}
            className="size-[30px] rounded-full object-cover"
          />
        ) : (
          <User className="h-4 w-4" aria-hidden="true" />
        )}
        <span className="max-w-28 truncate">{user?.name}</span>
      </Link>
      <Button
        variant="ghost"
        size="sm"
        className="text-ink/80 group-data-[overlay=true]/hdr:text-white group-data-[overlay=true]/hdr:hover:bg-white/15 group-data-[overlay=true]/hdr:hover:text-white"
        onClick={handleLogout}
      >
        {t('logout')}
      </Button>
    </div>
  );
}
