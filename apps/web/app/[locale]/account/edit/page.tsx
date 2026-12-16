'use client';

import * as React from 'react';
import Image from 'next/image';
import { Camera } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { updateProfileRequestSchema, type AuthUser } from '@biznes/shared';
import { ApiError, updateProfile } from '@/lib/api';
import { useSession, SESSION_QUERY_KEY } from '@/lib/hooks/use-session';
import { usePhotoUpload } from '@/lib/hooks/use-photo-upload';
import { useRouter, Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function EditProfilePage() {
  const { user } = useSession();
  return user ? <ProfileForm key={user.id} user={user} /> : null;
}

function ProfileForm({ user }: { user: AuthUser }) {
  const router = useRouter();
  const cache = useQueryClient();
  const { upload, stage } = usePhotoUpload();
  const input = React.useRef<HTMLInputElement>(null);
  const [name, setName] = React.useState(user.name);
  const [bio, setBio] = React.useState(user.bio ?? '');
  const [phone, setPhone] = React.useState(user.phone ?? '');
  const [avatar, setAvatar] = React.useState(user.avatarUrl);
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState('');
  const [error, setError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const src = URL.createObjectURL(file);
    setPreview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  const photo = preview || avatar;
  function choose(next?: File) {
    if (!next) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(next.type) ||
      next.size > 10 * 1024 * 1024
    ) {
      setError('Choose a JPG, PNG or WebP image up to 10 MB.');
      return;
    }
    setError('');
    setFile(next);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = updateProfileRequestSchema.safeParse({
      name,
      bio: bio.trim() || null,
      phone: phone.trim() || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your details.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      let avatarUrl = avatar;
      if (file) {
        const result = await upload(file);
        avatarUrl = result.cardUrl ?? result.url;
        setAvatar(avatarUrl);
        setFile(null);
      }
      const { data } = await updateProfile({ ...parsed.data, avatarUrl });
      cache.setQueryData(SESSION_QUERY_KEY, data);
      router.replace('/account');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not save your profile. Check the image and try again.',
      );
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} className="max-w-2xl space-y-5 pb-16">
      <h1 className="text-3xl font-bold">Edit profile</h1>
      <fieldset
        disabled={saving}
        className="min-w-0 space-y-5 rounded-2xl border bg-card p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-4">
          {photo ? (
            <Image
              src={photo}
              unoptimized
              alt="Profile preview"
              width={88}
              height={88}
              className="size-[88px] rounded-full object-cover"
            />
          ) : (
            <span className="grid size-[88px] place-items-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700">
              {name.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => input.current?.click()}
              >
                <Camera />
                {photo ? 'Change photo' : 'Add photo'}
              </Button>
              {photo && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFile(null);
                    setAvatar(null);
                    setError('');
                  }}
                >
                  Remove photo
                </Button>
              )}
            </div>
            <input
              ref={input}
              type="file"
              aria-label="Profile photo"
              hidden
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                choose(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              JPG, PNG or WebP · up to 10 MB
            </p>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="What do you love eating in Lahore?"
          />
          <p className="text-xs text-muted-foreground">
            Your photo, name and bio are public. · {bio.length}/500
          </p>
        </div>
        <div className="space-y-3 border-t pt-4">
          <h2 className="font-semibold">Private details</h2>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone number</Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              maxLength={50}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX XXXXXXX"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Sign-in email</Label>
            <Input
              id="email"
              value={user.email}
              readOnly
              className="bg-muted"
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <Button type="submit">
            {saving
              ? stage === 'uploading'
                ? 'Uploading…'
                : 'Saving…'
              : 'Save changes'}
          </Button>
          <Button asChild variant="outline">
            <Link href="/account">Cancel</Link>
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
