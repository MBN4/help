'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UploadedPhoto, BusinessManageProfile } from '@biznes/shared';
import {
  getAdminBusiness,
  getManageProfile,
  updateBusinessStatus,
} from '@/lib/api';
import { useSession } from '@/lib/hooks/use-session';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AdminBusinessEditForm,
  type AdminBusinessDetail,
} from '@/components/admin/admin-business-edit-form';
import { PhotosEditor } from '@/components/business-owner/photos-editor';
import { ServicesEditor } from '@/components/business-owner/services-editor';
import { FeaturesEditor } from '@/components/business-owner/features-editor';
import { HoursEditor } from '@/components/business-owner/hours-editor';

type Listing = AdminBusinessDetail & {
  status: string;
  slug: string;
  deletedAt: string | null;
  photos: UploadedPhoto[];
};

function VisitDetails({ listing }: { listing: Listing }) {
  const id = listing.id;
  const [photos, setPhotos] = React.useState(listing.photos);
  const cache = useQueryClient();
  const queryKey = ['admin', 'visit', id];
  const { data: profile, isError } = useQuery({
    queryKey,
    queryFn: async () => (await getManageProfile(id)).data,
  });
  function saveProfile(next: BusinessManageProfile) {
    cache.setQueryData(queryKey, next);
  }
  return (
    <>
      <details className="rounded-xl border bg-card p-4" open>
        <summary className="cursor-pointer font-semibold">
          Restaurant photos
        </summary>
        <div className="pt-4">
          <PhotosEditor businessId={id} value={photos} onChange={setPhotos} />
        </div>
      </details>
      {isError && (
        <p role="alert">
          Could not load the menu and hours. Reload to try again.
        </p>
      )}
      {profile && (
        <>
          <details className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer font-semibold">
              Menu and prices · {profile.services.length} items
            </summary>
            <div className="pt-4">
              <ServicesEditor
                businessId={id}
                services={profile.services}
                onChange={(services) => saveProfile({ ...profile, services })}
              />
            </div>
          </details>
          <details className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer font-semibold">
              Opening hours
            </summary>
            <div className="pt-4">
              <HoursEditor business={profile} onSaved={saveProfile} />
            </div>
          </details>
          <details className="rounded-xl border bg-card p-4">
            <summary className="cursor-pointer font-semibold">
              Amenities
            </summary>
            <div className="pt-4">
              <FeaturesEditor business={profile} onSaved={saveProfile} />
            </div>
          </details>
        </>
      )}
    </>
  );
}

export default function AdminBusinessDetailPage() {
  const { businessId } = useParams<{ businessId: string }>();
  const { user } = useSession();
  const cache = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ['admin', 'businesses', businessId],
    queryFn: async () =>
      (await getAdminBusiness(businessId)) as unknown as Listing,
  });
  const refresh = () => cache.invalidateQueries({ queryKey: ['admin'] });
  const publish = useMutation({
    mutationFn: () => updateBusinessStatus(businessId, { status: 'PUBLISHED' }),
    onSuccess: refresh,
  });
  if (isError) return <p role="alert">Could not load this listing.</p>;
  if (!data) return <Skeleton className="h-64" />;
  const draft = data.status === 'PENDING';
  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-12">
      <Link className="text-sm hover:underline" href="/admin/businesses">
        ← All businesses
      </Link>
      <section className="rounded-2xl border bg-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {draft ? 'Private draft' : data.status} · {data.category.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{data.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{data.addressLine}</p>
        {!data.deletedAt && data.status === 'PUBLISHED' && (
          <Button className="mt-4" asChild variant="outline">
            <Link href={'/business/' + data.slug}>View public listing</Link>
          </Button>
        )}
      </section>
      {user?.role === 'ADMIN' && !data.deletedAt && (
        <>
          <VisitDetails key={businessId} listing={data} />
          <details className="rounded-xl border bg-card p-4" open={!draft}>
            <summary className="cursor-pointer font-semibold">
              Restaurant details and location
            </summary>
            <div className="pt-4">
              <AdminBusinessEditForm business={data} onSaved={refresh} />
            </div>
          </details>
          {draft && (
            <section className="space-y-3 rounded-2xl border bg-card p-5">
              <h2 className="text-lg font-bold">Ready to publish?</h2>
              <p className="text-sm text-muted-foreground">
                Check the address and save any edits first. Publishing makes
                this listing visible to everyone.
              </p>
              {publish.isError && (
                <p role="alert">
                  Could not publish. Review the listing and try again.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={publish.isPending}
                  onClick={() => publish.mutate()}
                >
                  {publish.isPending ? 'Publishing…' : 'Publish restaurant'}
                </Button>
                <Button asChild variant="outline">
                  <Link href="/admin/businesses">Keep as draft</Link>
                </Button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
