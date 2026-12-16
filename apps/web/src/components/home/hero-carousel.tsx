'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SearchBar } from '@/components/search/search-bar';

const cities = ['Lahore', 'Karachi', 'Islamabad'];

export function HeroCarousel(): React.ReactElement {
  const t = useTranslations('home');
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(true);
  React.useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPaused(motion.matches);
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);
  React.useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setIndex((index + 1) % cities.length), 9000);
    return () => clearTimeout(timer);
  }, [index, paused]);
  function select(i: number) {
    setPaused(true);
    setIndex((i + cities.length) % cities.length);
  }
  return (
    <section
      className="city-hero"
      aria-roledescription="carousel"
      aria-label={t('carouselLabel')}
    >
      <div className="hero-photos">
        {cities.map((city, i) => (
          <Image
            key={city}
            src={`/${city.toLowerCase()}.webp`}
            alt=""
            fill
            unoptimized
            priority={i === 0}
            className="city-photo"
            data-active={index === i}
            style={{ animationPlayState: paused ? 'paused' : 'running' }}
          />
        ))}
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
          {['Biryani', 'Coffee', 'Dental', 'Pharmacy'].map((term) => (
            <Link className="quick-find" key={term} href={`/search?q=${term}`}>
              {term}
            </Link>
          ))}
        </div>
        <div className="city-controls" role="group" aria-label="Explore cities">
          <button aria-label="Previous city" onClick={() => select(index - 1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next city" onClick={() => select(index + 1)}>
            <ChevronRight />
          </button>
          {cities.map((city, i) => (
            <button
              key={city}
              className="city-dot"
              aria-current={index === i}
              aria-label={t('slideDot', { n: i + 1 })}
              onClick={() => select(i)}
            />
          ))}
          <button
            aria-label={paused ? t('slidePlay') : t('slidePause')}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <Link
            onFocus={() => setPaused(true)}
            className="ms-auto flex items-center gap-1.5 font-semibold hover:underline"
            href={`/${(cities[index] ?? 'Lahore').toLowerCase()}`}
          >
            <MapPin size={16} />
            {cities[index]}, Pakistan
          </Link>
        </div>
      </div>
    </section>
  );
}
