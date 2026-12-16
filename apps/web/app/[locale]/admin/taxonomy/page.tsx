'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
  createArea,
  createCategory,
  createFeature,
  deleteArea,
  deleteCategory,
  deleteFeature,
  getAreas,
  getCategoryTree,
  getCities,
  getFeatures,
  updateArea,
  updateCategory,
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function CategoriesSection(): React.ReactElement {
  const t = useTranslations('admin');
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await getCategoryTree()).data,
  });
  const [name, setName] = React.useState('');

  const invalidate = (): Promise<void> =>
    queryClient
      .invalidateQueries({ queryKey: ['category-tree'] })
      .then(() => undefined);
  const createMutation = useMutation({
    mutationFn: () => createCategory({ name, slug: slugify(name) }),
    onSuccess: () => {
      setName('');
      return invalidate();
    },
  });
  const moveMutation = useMutation({
    mutationFn: ({ id, order }: { id: string; order: number }) =>
      updateCategory(id, { order }),
    onSuccess: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: invalidate,
  });

  if (isLoading) return <Skeleton className="h-40 w-full" />;

  const flat: { id: string; name: string; order: number; isChild: boolean }[] =
    (data ?? []).flatMap((node, i) => [
      { id: node.id, name: node.name, order: i, isChild: false },
      ...node.children.map((c, j) => ({
        id: c.id,
        name: c.name,
        order: j,
        isChild: true,
      })),
    ]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('taxonomy.categories')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('taxonomy.name')}
          />
          <Button
            size="sm"
            onClick={() => createMutation.mutate()}
            disabled={!name}
          >
            {t('taxonomy.add')}
          </Button>
        </div>
        <ul className="space-y-1">
          {flat.map((node) => (
            <li
              key={node.id}
              className="flex items-center justify-between text-sm"
            >
              <span className={node.isChild ? 'ps-4' : ''}>{node.name}</span>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    moveMutation.mutate({ id: node.id, order: node.order - 1 })
                  }
                >
                  ↑
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    moveMutation.mutate({ id: node.id, order: node.order + 1 })
                  }
                >
                  ↓
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteMutation.mutate(node.id)}
                >
                  {t('taxonomy.delete')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function AreasSection(): React.ReactElement {
  const t = useTranslations('admin');
  const queryClient = useQueryClient();
  const { data: citiesData } = useQuery({
    queryKey: ['cities'],
    queryFn: () => getCities(),
  });
  const selectedCity = citiesData?.data[0];
  const cityId = selectedCity?.id ?? '';
  const { data, isLoading } = useQuery({
    queryKey: ['areas', selectedCity?.slug],
    queryFn: async () => (await getAreas(selectedCity?.slug ?? '')).data,
    enabled: !!selectedCity,
  });

  const [name, setName] = React.useState('');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingName, setEditingName] = React.useState('');

  const invalidate = (): Promise<void> =>
    queryClient
      .invalidateQueries({ queryKey: ['areas', selectedCity?.slug] })
      .then(() => undefined);

  const createMutation = useMutation({
    mutationFn: () => createArea({ name, slug: slugify(name), cityId }),
    onSuccess: () => {
      setName('');
      return invalidate();
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, name: newName }: { id: string; name: string }) =>
      updateArea(id, { name: newName, slug: slugify(newName) }),
    onSuccess: () => {
      setEditingId(null);
      return invalidate();
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteArea,
    onSuccess: invalidate,
  });

  return (
    <Card data-testid="taxonomy-areas">
      <CardHeader>
        <CardTitle>{t('taxonomy.areas')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p>Lahore, Punjab</p>{' '}
        {!selectedCity ? (
          <p className="text-sm text-muted-foreground">
            {t('taxonomy.selectCityPrompt')}
          </p>
        ) : isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            <div className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('taxonomy.name')}
                data-testid="taxonomy-areas-name"
              />
              <Button
                size="sm"
                onClick={() => createMutation.mutate()}
                disabled={!name}
                data-testid="taxonomy-areas-add"
              >
                {t('taxonomy.add')}
              </Button>
            </div>
            <ul className="space-y-1">
              {(data ?? []).map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  {editingId === a.id ? (
                    <>
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="h-8"
                        data-testid="taxonomy-areas-edit-input"
                      />
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          onClick={() =>
                            updateMutation.mutate({
                              id: a.id,
                              name: editingName,
                            })
                          }
                          disabled={!editingName}
                          data-testid="taxonomy-areas-edit-save"
                        >
                          {t('taxonomy.save')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingId(null)}
                        >
                          {t('taxonomy.cancel')}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span>{a.name}</span>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(a.id);
                            setEditingName(a.name);
                          }}
                        >
                          {t('taxonomy.edit')}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteMutation.mutate(a.id)}
                        >
                          {t('taxonomy.delete')}
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function FeaturesSection(): React.ReactElement {
  const t = useTranslations('admin');
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['features'],
    queryFn: getFeatures,
  });
  const [name, setName] = React.useState('');
  const invalidate = (): Promise<void> =>
    queryClient
      .invalidateQueries({ queryKey: ['features'] })
      .then(() => undefined);
  const createMutation = useMutation({
    mutationFn: () => createFeature({ name, slug: slugify(name) }),
    onSuccess: () => {
      setName('');
      return invalidate();
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteFeature,
    onSuccess: invalidate,
  });

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  return (
    <Card data-testid="taxonomy-features">
      <CardHeader>
        <CardTitle>{t('taxonomy.features')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('taxonomy.name')}
            data-testid="taxonomy-features-name"
          />
          <Button
            size="sm"
            onClick={() => createMutation.mutate()}
            disabled={!name}
            data-testid="taxonomy-features-add"
          >
            {t('taxonomy.add')}
          </Button>
        </div>
        <ul className="space-y-1">
          {(data?.data ?? []).map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between text-sm"
            >
              <span>{f.name}</span>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => deleteMutation.mutate(f.id)}
              >
                {t('taxonomy.delete')}
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function AdminTaxonomyPage(): React.ReactElement {
  const t = useTranslations('admin');
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t('taxonomy.title')}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <CategoriesSection />

        <AreasSection />
        <FeaturesSection />
      </div>
    </div>
  );
}
