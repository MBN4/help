'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { loginRequestSchema } from '@biznes/shared';
import { login as loginRequest } from '@/lib/api';
import { useInvalidateSession, useSession } from '@/lib/hooks/use-session';
import { authErrorKey } from '@/lib/utils/api-error-message';
import { Link, useRouter } from '@/i18n/navigation';
import { AuthCard } from '@/components/auth/auth-card';
import { OAuthButtons, OrDivider } from '@/components/auth/oauth-buttons';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function LoginPage(): React.ReactElement {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm(): React.ReactElement {
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const invalidateSession = useInvalidateSession();
  const returnTo = searchParams.get('returnTo');
  const adminLogin = returnTo === '/admin' || returnTo?.startsWith('/admin/');
  const { user } = useSession();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);

    const parsed = loginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(t('errorGeneric'));
      return;
    }

    setPending(true);
    try {
      const { data } = await loginRequest(parsed.data);
      if (adminLogin && returnTo) {
        if (data.user.role === 'ADMIN' || data.user.role === 'MODERATOR') {
          // Start the new session without any cached data from the previous account.
          window.location.replace(returnTo);
          return;
        }
        await invalidateSession();
        setError(t('adminDenied'));
        setPending(false);
        return;
      }
      await invalidateSession();
      const home =
        data.user.role === 'BUSINESS_OWNER'
          ? '/account/businesses'
          : data.user.role === 'ADMIN'
            ? '/admin'
            : '/';
      router.push(
        returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')
          ? returnTo
          : home,
      );
    } catch (err) {
      setError(t(authErrorKey(err)));
      setPending(false);
    }
  }

  return (
    <AuthCard
      title={adminLogin ? t('adminTitle') : t('loginTitle')}
      subtitle={
        adminLogin
          ? user
            ? t('adminSwitch', { email: user.email })
            : t('adminPrompt')
          : returnTo
            ? t('returnToNotice')
            : t('loginSubtitle')
      }
    >
      {!adminLogin && (
        <>
          <OAuthButtons />
          <OrDivider />
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('emailLabel')}</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t('emailPlaceholder')}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{t('passwordLabel')}</Label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <div className="text-end">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              {t('forgotPasswordLink')}
            </Link>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {t('loginCta')}
        </Button>
      </form>

      {adminLogin ? (
        <Link
          className="block text-center text-sm font-semibold text-brand-700 hover:underline"
          href={user ? '/account' : '/'}
        >
          {user ? t('backAccount') : t('backHome')}
        </Link>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          {t('noAccount')}{' '}
          <Link
            href="/register"
            className="font-medium text-brand-700 hover:underline"
          >
            {t('signupLink')}
          </Link>
        </p>
      )}
    </AuthCard>
  );
}
