'use client';

import * as React from 'react';
import { MapPin, Search, UtensilsCrossed } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useCategoryTree } from '@/lib/hooks/use-categories';
import { useAreas } from '@/lib/hooks/use-areas';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import { useDiscoveryArea } from '@/lib/stores/discovery-area-store';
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

/** Popular Lahore dishes offered as instant completions while typing — no request needed. */
const POPULAR_TERMS = [
  'Biryani',
  'Karahi',
  'BBQ',
  'Nihari',
  'Haleem',
  'Halwa Puri',
  'Paratha',
  'Chai',
  'Coffee',
  'Burgers',
  'Pizza',
  'Shawarma',
  'Tikka',
  'Seekh Kebab',
  'Kulfi',
  'Ice Cream',
  'Desserts',
  'Breakfast',
  'Bakery',
  'Fast Food',
];

type Suggestion =
  | { kind: 'term'; key: string; label: string }
  | {
      kind: 'business';
      key: string;
      label: string;
      slug: string;
      detail: string;
    };

export interface SearchBarProps {
  /** `hero` = large, on the homepage hero photo. `header` = compact, sits in the sticky white bar. */
  variant?: 'hero' | 'header';
  className?: string;
}

/**
 * Dual-field ("Find" / "Near") search — docs/17-design-overhaul.md's adopted layout pattern. Same
 * `/search?q=&category=&area=` navigation as before this redesign; only the visual container changed.
 */
export function SearchBar({
  variant = 'hero',
  className,
}: SearchBarProps): React.ReactElement {
  const t = useTranslations();
  const router = useRouter();

  const { data: categories } = useCategoryTree();
  const { data: areas } = useAreas('lahore');
  const hydrated = useHydrated();

  const [q, setQ] = React.useState('');
  const [category, setCategory] = React.useState<string>();
  const selectedArea = useDiscoveryArea((s) => s.area);
  const setArea = useDiscoveryArea((s) => s.setArea);
  const isHeader = variant === 'header';
  const area = selectedArea || undefined;
  const listId = React.useId();
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [highlight, setHighlight] = React.useState(-1);
  const [term, setTerm] = React.useState('');
  React.useEffect(() => {
    if (!showSuggestions) return;
    const id = setTimeout(() => setTerm(q.trim()), 200);
    return () => clearTimeout(id);
  }, [q, showSuggestions]);
  const typed = q.trim();
  const ready = showSuggestions && term.length >= 2 && term === typed;
  const matches = useQuery({
    queryKey: ['business-suggestions', term, area, category],
    enabled: ready,
    queryFn: () => searchBusinesses({ q: term, area, category, perPage: 4 }),
    staleTime: 60000,
    retry: false,
  });
  // Dish and category completions update on every keystroke; matching places follow after the debounce.
  const termSuggestions = React.useMemo<Suggestion[]>(() => {
    const needle = typed.toLowerCase();
    if (!showSuggestions || needle.length < 2) return [];
    const names = new Set<string>(POPULAR_TERMS);
    for (const node of categories ?? []) {
      names.add(node.name);
      for (const child of node.children ?? []) names.add(child.name);
    }
    return [...names]
      .filter(
        (name) =>
          name
            .toLowerCase()
            .split(/[\s&]+/)
            .some((word) => word.startsWith(needle)) ||
          name.toLowerCase().startsWith(needle),
      )
      .sort((a, b) => a.length - b.length)
      .slice(0, 4)
      .map((name) => ({ kind: 'term', key: 'term:' + name, label: name }));
  }, [typed, showSuggestions, categories]);
  const suggestions: Suggestion[] = [
    ...termSuggestions,
    ...(ready ? (matches.data?.data ?? []) : []).map(
      (business): Suggestion => ({
        kind: 'business',
        key: business.id,
        label: business.name,
        slug: business.slug,
        detail: `${business.category.name} · ${business.area?.name ?? business.city.name}`,
      }),
    ),
  ];
  function choose(item: Suggestion) {
    setShowSuggestions(false);
    setHighlight(-1);
    if (item.kind === 'business') {
      router.push(`/business/${item.slug}`);
      return;
    }
    setQ(item.label);
    const params = new URLSearchParams({ q: item.label });
    if (area) params.set('area', area);
    router.push(`/search?${params.toString()}`);
  }

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category) params.set('category', category);
    if (area) params.set('area', area);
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
              choose(selected);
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
            aria-label="Search suggestions"
            className="search-suggestions"
          >
            {suggestions.map((item, i) => (
              <li
                key={item.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={highlight === i}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                {item.kind === 'term' ? (
                  <UtensilsCrossed
                    size={18}
                    className="shrink-0 text-muted-foreground"
                  />
                ) : (
                  <MapPin size={18} className="shrink-0 text-primary" />
                )}
                <div className="min-w-0">
                  <div className="truncate">
                    <HighlightMatch text={item.label} query={typed} />
                  </div>
                  {item.kind === 'business' && (
                    <div className="truncate text-xs text-muted-foreground">
                      {item.detail}
                    </div>
                  )}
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
        value={area ?? 'all'}
        onValueChange={(value) => setArea(value === 'all' ? '' : value)}
      >
        <SelectTrigger
          className={cn(
            'border-none bg-transparent shadow-none focus:ring-0',
            isHeader ? 'h-9 gap-1.5 sm:w-44' : 'h-11 sm:w-40',
          )}
          aria-label={t('search.allAreas')}
        >
          {isHeader && (
            <MapPin
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <SelectValue placeholder={t('search.allAreas')}>
            {(hydrated
              ? areas?.find((c) => c.slug === area)?.name
              : undefined) ?? t('search.allAreas')}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="[--menu-min:14rem]">
          <SelectItem value="all">{t('search.allAreas')}</SelectItem>
          {areas?.map((c) => (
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

/** Bolds the part the user still has to type, Google-style: "bir" → bir<b>yani</b>. */
function HighlightMatch({ text, query }: { text: string; query: string }) {
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || start < 0) return <span className="font-semibold">{text}</span>;
  const end = start + query.length;
  return (
    <span>
      <span className="font-semibold">{text.slice(0, start)}</span>
      {text.slice(start, end)}
      <span className="font-semibold">{text.slice(end)}</span>
    </span>
  );
}
