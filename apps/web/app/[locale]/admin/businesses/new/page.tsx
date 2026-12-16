'use client';
import { useQueryClient } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import { useSession } from '@/lib/hooks/use-session';
import { AdminBusinessEditForm } from '@/components/admin/admin-business-edit-form';
export default function NewRestaurant() {
  const { user } = useSession();
  const router = useRouter();
  const cache = useQueryClient();
  if (user?.role !== 'ADMIN') return null;
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-12">
      <Link href="/admin/businesses" className="text-sm hover:underline">
        ← All businesses
      </Link>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <header
          className="bg-cover bg-center p-6 text-white"
          style={{
            backgroundImage:
              'linear-gradient(90deg, #100d0bf5, #100d0ba6),url(/lahore.webp)',
          }}
        >
          <p className="flex items-center gap-1 text-sm font-medium text-amber-200">
            <MapPin size={16} /> Lahore · Restaurant visit
          </p>
          <h1 className="mt-3 text-3xl font-bold">Add restaurant</h1>
          <p className="mt-2 max-w-md text-sm">
            Save the basics first. Add photos, hours and a menu before you
            publish. No owner account is needed.
          </p>
        </header>
        <div className="p-4 sm:p-6">
          <AdminBusinessEditForm
            onSaved={(id) => {
              void cache.invalidateQueries({ queryKey: ['admin'] });
              router.replace('/admin/businesses/' + id);
            }}
          />
        </div>
      </div>
    </div>
  );
}
