'use client';

import * as React from 'react';
import Image from 'next/image';
import { MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SearchBar } from '@/components/search/search-bar';

export function LahoreHero() {
  const t = useTranslations('home');
  return (
    <section className="city-hero">
      <div className="hero-photos">
        <Image
          alt=""
          src="/lahore.webp"
          fill
          unoptimized
          priority
          className="city-photo"
          data-active="true"
        />
      </div>
      <div className="container relative">
        <h1>
          {t('heroTitle')}
          <br />
          <em>{t('heroEmphasis')}</em>
        </h1>
        <p className="mb-7 mt-4 text-base text-white/90 sm:text-lg">
          {t('heroSubtitle')}
        </p>
        <SearchBar variant="header" className="city-search" />
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="me-1 font-semibold">Try</span>
          {['Biryani', 'Coffee', 'Karahi', 'BBQ'].map((term) => (
            <Link className="quick-find" key={term} href={`/search?q=${term}`}>
              {term}
            </Link>
          ))}
        </div>
        <div className="city-controls">
          <Link
            href="/lahore"
            className="flex items-center gap-1.5 font-semibold hover:underline"
          >
            <MapPin size={16} /> Lahore, Pakistan
          </Link>
        </div>
      </div>
    </section>
  );
}
