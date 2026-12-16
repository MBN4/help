'use client';

import * as React from 'react';
import { MapPin, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useCategoryTree } from '@/lib/hooks/use-categories';
import { useCities } from '@/lib/hooks/use-cities';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { useQuery } from '@tanstack/react-query';
import { searchBusinesses } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface SearchBarProps {
  /** `hero` = large, on the homepage hero photo. `header` = compact, sits in the sticky white bar. */
  variant?: 'hero' | 'header';
  className?: string;
}

/**
 * Dual-field ("Find" / "Near") search — docs/17-design-overhaul.md's adopted layout pattern. Same
 * `/search?q=&category=&city=` navigation as before this redesign; only the visual container changed.
 */
export function SearchBar({
  variant = 'hero',
  className,
}: SearchBarProps): React.ReactElement {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const { data: categories } = useCategoryTree();
  const { data: cities } = useCities();
  const hydrated = useHydrated();

  const [q, setQ] = React.useState('');
  const [category, setCategory] = React.useState<string>();
  const [selectedCity, setCity] = React.useState<string>();
  const isHeader = variant === 'header';
  // The header search is "Find" + "Near" (Yelp-style) and replaces the old standalone nav city picker on
  // desktop, so it starts on the city in the URL; the hero keeps its own category + city selects.
  const [firstSegment] = pathname.split('/').filter(Boolean);
  const urlCity = cities?.find((c) => c.slug === firstSegment)?.slug;
  const city = (selectedCity ?? (isHeader ? urlCity : undefined)) || undefined;

  const listId = React.useId();
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [highlight, setHighlight] = React.useState(-1);
  const [term, setTerm] = React.useState('');
  React.useEffect(() => {
    if (!showSuggestions) return;
    const id = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q, showSuggestions]);
  const ready = showSuggestions && term.length >= 3 && term === q.trim();
  const matches = useQuery({
    queryKey: ['business-suggestions', term, city, category],
    enabled: ready,
    queryFn: () => searchBusinesses({ q: term, city, category, perPage: 4 }),
    staleTime: 60000,
    retry: false,
  });
  const suggestions = ready ? (matches.data?.data ?? []) : [];
  function visit(slug: string) {
    setShowSuggestions(false);
    setHighlight(-1);
    router.push(`/business/${slug}`);
  }

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'flex w-full flex-col gap-2 sm:flex-row sm:items-center',
        isHeader
          ? 'rounded-pill border border-border bg-white p-1 text-foreground shadow-sm transition-shadow focus-within:shadow-md hover:shadow-md sm:gap-0 sm:divide-x sm:divide-border'
          : 'rounded-2xl border border-border bg-card p-3 text-foreground shadow-lg sm:gap-0 sm:divide-x sm:divide-border',
        className,
      )}
    >
      <div className="relative flex-1">
        <Search
          className={cn(
            'pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground',
            isHeader && 'start-4',
          )}
        />
        <Input
          value={q}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls={suggestions.length ? listId : undefined}
          aria-activedescendant={
            suggestions[highlight] ? `${listId}-${highlight}` : undefined
          }
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => {
            setShowSuggestions(false);
            setHighlight(-1);
          }}
          onChange={(event) => {
            setQ(event.target.value);
            setHighlight(-1);
            setShowSuggestions(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setShowSuggestions(false);
              setHighlight(-1);
              return;
            }
            if (!suggestions.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setHighlight(
                event.key === 'ArrowDown'
                  ? (highlight + 1) % suggestions.length
                  : highlight <= 0
                    ? suggestions.length - 1
                    : highlight - 1,
              );
            }
            const selected = suggestions[highlight];
            if (event.key === 'Enter' && selected) {
              event.preventDefault();
              visit(selected.slug);
            }
          }}
          placeholder={t('common.searchPlaceholder')}
          aria-label={t('common.searchPlaceholder')}
          className={cn(
            'border-none bg-transparent shadow-none focus-visible:ring-0',
            isHeader ? 'h-9 ps-10' : 'h-11 ps-9',
          )}
        />
        {suggestions.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Matching businesses"
            className="search-suggestions"
          >
            {suggestions.map((business, i) => (
              <li
                key={business.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={highlight === i}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => visit(business.slug)}
              >
                <MapPin size={18} className="shrink-0 text-primary" />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{business.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {business.category.name} · {business.city.name}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!isHeader && (
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger
            className={cn(
              'border-none bg-transparent shadow-none focus:ring-0 sm:w-44',
              isHeader ? 'h-9' : 'h-11',
            )}
            aria-label={t('search.allCategories')}
          >
            <SelectValue placeholder={t('search.allCategories')} />
          </SelectTrigger>
          <SelectContent>
            {categories?.map((node) => (
              <SelectItem key={node.id} value={node.slug}>
                {node.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={city ?? 'all'}
        onValueChange={(value) => setCity(value === 'all' ? '' : value)}
      >
        <SelectTrigger
          className={cn(
            'border-none bg-transparent shadow-none focus:ring-0',
            isHeader ? 'h-9 gap-1.5 sm:w-44' : 'h-11 sm:w-40',
          )}
          aria-label={t('search.allCities')}
        >
          {isHeader && (
            <MapPin
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <SelectValue placeholder={t('search.allCities')}>
            {(hydrated
              ? cities?.find((c) => c.slug === city)?.name
              : undefined) ?? t('search.allCities')}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="[--menu-min:14rem]">
          <SelectItem value="all">{t('search.allCities')}</SelectItem>
          {cities?.map((c) => (
            <SelectItem key={c.id} value={c.slug}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="submit"
        size={isHeader ? 'icon' : 'lg'}
        variant="accent"
        aria-label={t('home.searchCta')}
        className={cn(
          'rounded-pill shrink-0',
          !isHeader && 'sm:w-auto sm:px-6',
        )}
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        {!isHeader && t('home.searchCta')}
      </Button>
    </form>
  );
}
