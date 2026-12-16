'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useSession } from '@/lib/hooks/use-session';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { Skeleton } from '@/components/ui/skeleton';

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const t = useTranslations('account');
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useSession();

  const owner = user?.role === 'BUSINESS_OWNER';
  const ownerHome = owner && pathname === '/account';
  React.useEffect(() => {
    if (ownerHome) {
      router.replace('/account/businesses');
      return;
    }
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [ownerHome, isLoading, isAuthenticated, pathname, router]);

  if (ownerHome || isLoading || !isAuthenticated) {
    return (
      <div className="container space-y-4 py-10">
        <h1 className="sr-only">Loading your account…</h1>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const navItems = owner
    ? [
        { href: '/account/businesses', label: 'Owner dashboard' },
        { href: '/account/edit', label: 'Edit profile' },
        { href: '/account/businesses#listings', label: 'Manage listings' },
        { href: '/account/businesses#analytics', label: 'Analytics' },
      ]
    : [
        { href: '/account', label: t('nav.profile') },
        { href: '/account/edit', label: 'Edit profile' },
        { href: '/account/reviews', label: t('nav.reviews') },
        { href: '/account/photos', label: t('nav.photos') },
        { href: '/account/favorites', label: t('nav.favorites') },
        { href: '/account/businesses', label: t('nav.businesses') },
      ];

  return (
    <div className="container workspace grid gap-6 py-8 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'shrink-0 rounded-xl px-4 py-3 text-sm font-medium',
              pathname === item.href
                ? 'bg-secondary text-brand-700'
                : 'text-muted-foreground hover:bg-secondary',
            )}
          >
            {item.label}
          </Link>
        ))}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
