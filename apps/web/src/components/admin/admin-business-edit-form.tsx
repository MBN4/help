'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  whatsappNumberSchema,
  type CategoryNode,
  type CreateAdminBusinessRequest,
} from '@biznes/shared';
import {
  ApiError,
  createAdminBusiness,
  getProvinces,
  getCities,
  getAreas,
  getCategoryTree,
  updateAdminBusiness,
} from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface AdminBusinessDetail {
  id: string;
  priceTier: CreateAdminBusinessRequest['priceTier'];
  location: { lat: number; lng: number } | null;
  name: string;
  description: string | null;
  addressLine: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  category: { id: string; name: string };
  province: { id: string; name: string };
  city: { id: string; name: string; slug: string };
  area: { id: string; name: string } | null;
}

function flattenCategories(
  nodes: CategoryNode[],
  depth = 0,
): { id: string; name: string; depth: number }[] {
  return nodes.flatMap((node) => [
    { id: node.id, name: node.name, depth },
    ...flattenCategories(node.children, depth + 1),
  ]);
}

export function AdminBusinessEditForm({
  business,
  onSaved,
}: {
  business?: AdminBusinessDetail;
  onSaved: (id: string) => void;
}): React.ReactElement {
  const t = useTranslations('admin');

  const { data: categoryTree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await getCategoryTree()).data,
    staleTime: 10 * 60_000,
  });
  const flatCategories = React.useMemo(
    () => (categoryTree ? flattenCategories(categoryTree) : []),
    [categoryTree],
  );

  const [name, setName] = React.useState(business?.name ?? '');
  const [description, setDescription] = React.useState(
    business?.description ?? '',
  );
  const [categoryId, setCategoryId] = React.useState(
    business?.category.id ?? '',
  );
  const citySlug = 'lahore';
  const [areaId, setAreaId] = React.useState(business?.area?.id ?? '');
  const [addressLine, setAddressLine] = React.useState(
    business?.addressLine ?? '',
  );
  const [phone, setPhone] = React.useState(business?.phone ?? '');
  const [whatsapp, setWhatsapp] = React.useState(business?.whatsapp ?? '');
  const [email, setEmail] = React.useState(business?.email ?? '');
  const [website, setWebsite] = React.useState(business?.website ?? '');

  const [priceTier, setPriceTier] = React.useState<
    NonNullable<CreateAdminBusinessRequest['priceTier']> | ''
  >(business?.priceTier ?? '');
  const [lat, setLat] = React.useState(
    business?.location?.lat.toString() ?? '',
  );
  const [lng, setLng] = React.useState(
    business?.location?.lng.toString() ?? '',
  );
  const [locating, setLocating] = React.useState(false);
  const [gps, setGps] = React.useState('');
  function locate() {
    if (!navigator.geolocation) {
      setGps('Enter coordinates manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLat(coords.latitude.toFixed(6));
        setLng(coords.longitude.toFixed(6));
        setLocating(false);
        setGps(
          `Accuracy within ${Math.round(coords.accuracy)} m. Check the pin before saving.`,
        );
      },
      () => {
        setLocating(false);
        setGps('Location unavailable. Enter coordinates or leave both blank.');
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  const [pending, setPending] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const { data: areasData } = useQuery({
    queryKey: ['areas', citySlug],
    queryFn: async () => (await getAreas(citySlug)).data,
    enabled: !!citySlug,
  });

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setPending(true);
    setSaved(false);
    setError(null);
    try {
      if (!categoryId || name.trim().length < 2 || !addressLine.trim()) {
        setError('Enter the restaurant name, category and address.');
        return;
      }
      if (
        whatsapp.trim() &&
        !whatsappNumberSchema.safeParse(whatsapp).success
      ) {
        setError('Enter a valid Pakistani WhatsApp number.');
        return;
      }
      if (Boolean(lat) !== Boolean(lng)) {
        setError('Enter both latitude and longitude.');
        return;
      }
      const details = {
        name: name.trim(),
        categoryId,
        addressLine: addressLine.trim(),
        areaId: areaId || null,
        priceTier: priceTier || null,
        location: lat && lng ? { lat: Number(lat), lng: Number(lng) } : null,
      };
      if (!business) {
        const [cities, provinces] = await Promise.all([
          getCities(),
          getProvinces(),
        ]);
        const city = cities.data.find((c) => c.slug === 'lahore');
        const province = provinces.data.find((p) => p.slug === 'punjab');
        if (!city || !province) {
          setError('Lahore is unavailable. Reload and try again.');
          return;
        }
        const created = await createAdminBusiness({
          ...details,
          cityId: city.id,
          provinceId: province.id,
          description: description.trim() || undefined,
          phone: phone.trim() || undefined,
          whatsapp: whatsapp.trim() || undefined,
          email: email.trim() || undefined,
          website: website.trim() || undefined,
        });
        setSaved(true);
        onSaved(String(created.id));
        return;
      }
      await updateAdminBusiness(business.id, {
        ...details,
        description: description.trim() || null,
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
      });
      setSaved(true);
      onSaved(business.id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('businesses.errorGeneric'),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="admin-business-name">{t('businesses.nameLabel')}</Label>
        <Input
          id="admin-business-name"
          minLength={2}
          maxLength={200}
          placeholder="Restaurant or stall name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-business-description">
          {t('businesses.descriptionLabel')}
        </Label>
        <Textarea
          id="admin-business-description"
          placeholder="Cuisine, signature dishes and what to order. For example, Desi breakfast, nihari and fresh naan."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
        />
      </div>

      <div className="space-y-1.5">
        <Label>{t('businesses.categoryLabel')}</Label>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger aria-label={t('businesses.categoryLabel')}>
            <SelectValue placeholder="Choose a food category">
              {flatCategories.find((c) => c.id === categoryId)?.name}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {flatCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {' '.repeat(c.depth * 2)}
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Lahore · {t('businesses.areaLabel')}</Label>
          <Select
            value={areaId || '__none__'}
            onValueChange={(value) =>
              setAreaId(value === '__none__' ? '' : value)
            }
          >
            <SelectTrigger aria-label={t('businesses.areaLabel')}>
              <SelectValue>
                {areaId
                  ? (areasData ?? []).find((a) => a.id === areaId)?.name
                  : t('businesses.noAreaOption')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">
                {t('businesses.noAreaOption')}
              </SelectItem>
              {(areasData ?? []).map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <label className="space-y-1.5 text-sm font-medium">
          Price range
          <select
            className="block h-10 w-full rounded-xl border bg-background px-3"
            value={priceTier}
            onChange={(e) => setPriceTier(e.target.value as typeof priceTier)}
          >
            <option value="">Not recorded</option>
            <option value="ONE">Budget</option>
            <option value="TWO">Moderate</option>
            <option value="THREE">Premium</option>
            <option value="FOUR">Luxury</option>
          </select>
        </label>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="admin-business-address">
          {t('businesses.addressLabel')}
        </Label>
        <Input
          id="admin-business-address"
          maxLength={500}
          placeholder="Street, landmark and neighbourhood in Lahore"
          value={addressLine}
          onChange={(event) => setAddressLine(event.target.value)}
          required
        />
      </div>

      <div className="rounded-xl bg-muted p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong>Map pin · optional</strong>
          <Button
            type="button"
            variant="outline"
            disabled={locating}
            onClick={locate}
          >
            {locating ? 'Locating…' : 'Use my location'}
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {gps || 'Use GPS only at the restaurant. This pin will be public.'}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Latitude
            <Input
              type="number"
              step="any"
              min="-90"
              max="90"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Longitude
            <Input
              type="number"
              step="any"
              min="-180"
              max="180"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
          </label>
        </div>
        {lat && lng && (
          <a
            href={`https://www.google.com/maps?q=${Number(lat)},${Number(lng)}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm underline"
          >
            Check pin on Google Maps
          </a>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="admin-business-phone">
            {t('businesses.phoneLabel')}
          </Label>
          <Input
            id="admin-business-phone"
            type="tel"
            maxLength={50}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-business-whatsapp">
            {t('businesses.whatsappLabel')}
          </Label>
          <Input
            id="admin-business-whatsapp"
            type="tel"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-business-email">
            {t('businesses.emailLabel')}
          </Label>
          <Input
            id="admin-business-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-business-website">
            {t('businesses.websiteLabel')}
          </Label>
          <Input
            id="admin-business-website"
            type="url"
            pattern="https?://.+"
            placeholder="https://"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && business && (
        <p className="text-sm text-success">{t('businesses.savedSuccess')}</p>
      )}

      <Button
        type="submit"
        disabled={pending || locating || (!business && saved)}
      >
        {pending
          ? 'Saving…'
          : business
            ? t('businesses.saveChanges')
            : 'Save draft and continue'}
      </Button>
    </form>
  );
}
