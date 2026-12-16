'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SearchBar } from '@/components/search/search-bar';

/**
 * Rotating Yelp-style hero. Each slide pairs a Lahore photo with a link into the matching search, so the
 * banner doubles as discovery. Photos are illustrative (Unsplash License), never presented as a listing's own.
 */
const SLIDES = [
  {
    src: '/lahore.webp',
    title: 'Dinner with a view of Old Lahore',
    cta: 'Explore Fort Road',
    href: '/search?area=fort-road',
    credit: null,
  },
  {
    src: '/hero/bbq.webp',
    title: 'Charcoal BBQ, straight off the grill',
    cta: 'BBQ in Gawalmandi',
    href: '/search?q=BBQ&area=gawalmandi',
    credit: 'Hamid Roshaan',
  },
  {
    src: '/hero/badshahi.webp',
    title: 'Badshahi Mosque & the Walled City',
    cta: 'Eat near Anarkali',
    href: '/search?area=anarkali',
    credit: 'Dr Muhammad Amer',
  },
  {
    src: '/hero/karahi.webp',
    title: 'Chicken karahi, cooked to order',
    cta: 'Find karahi',
    href: '/search?q=Karahi',
    credit: 'Raman',
  },
  {
    src: '/hero/fort.webp',
    title: 'Lahore Fort, through the arches',
    cta: 'Cafés in the old city',
    href: '/search?q=Cafe&area=fort-road',
    credit: 'Naeem Ad',
  },
] as const;

const INTERVAL_MS = 6500;

export function LahoreHero() {
  const t = useTranslations('home');
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);

  React.useEffect(() => {
    // Respect reduced-motion users: start paused, they can still step through manually.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPaused(true);
    }
  }, []);

  React.useEffect(() => {
    if (paused || hovering) return;
    const id = setTimeout(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      INTERVAL_MS,
    );
    return () => clearTimeout(id);
  }, [index, paused, hovering]);

  const go = (step: number) =>
    setIndex((i) => (i + step + SLIDES.length) % SLIDES.length);
  const slide = SLIDES[index]!;

  return (
    <section
      className="city-hero"
      aria-roledescription="carousel"
      aria-label="Lahore highlights"
    >
      <div className="hero-photos">
        {SLIDES.map((s, i) => (
          <Image
            key={s.src}
            alt=""
            src={s.src}
            fill
            unoptimized
            priority={i === 0}
            loading={i === 0 ? undefined : 'eager'}
            className="city-photo"
            data-active={i === index}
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
          {['Biryani', 'Coffee', 'Karahi', 'BBQ'].map((term) => (
            <Link className="quick-find" key={term} href={`/search?q=${term}`}>
              {term}
            </Link>
          ))}
        </div>
        <div
          className="city-controls"
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
        >
          <Link
            href="/lahore"
            className="me-auto flex items-center gap-1.5 font-semibold hover:underline"
          >
            <MapPin size={16} /> Lahore, Pakistan
          </Link>
          <div
            key={slide.src}
            className="hero-caption"
            aria-live={paused ? 'polite' : 'off'}
          >
            <span className="font-semibold">{slide.title}</span>
            <Link href={slide.href} className="hero-caption-link">
              {slide.cta} →
            </Link>
            {slide.credit && (
              <span className="text-xs text-white/60">
                Photo: {slide.credit} / Unsplash
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
            >
              <ChevronLeft />
            </button>
            {SLIDES.map((s, i) => (
              <button
                type="button"
                key={s.src}
                className="city-dot"
                aria-label={`Show photo ${i + 1}: ${s.title}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
              />
            ))}
            <button type="button" aria-label="Next photo" onClick={() => go(1)}>
              <ChevronRight />
            </button>
            <button
              type="button"
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
