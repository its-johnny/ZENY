'use client';

import { Suspense, startTransition, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { LOGIN_MUTATION, setAuthToken } from '@zeny/api-client';
import {
  resolveSafePostLoginPath,
  getDefaultPostLoginPath,
} from '@zeny/auth';
import { Role } from '@zeny/types';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@zeny/ui';
import { useAuthStore } from '@/lib/auth/token-store';
import { normalizeApiBaseUrl } from '@/lib/api/health';

// API base without the `/graphql` suffix, so OAuth links resolve to
// `.../auth/google` and not `.../graphql/auth/google` when NEXT_PUBLIC_API_URL
// already includes `/graphql` (as in .env.example).
const API_BASE_URL = normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);

function LoginPageContent() {
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();
  const [serverError, setServerError] = useState<string | null>(null);

  const loginSchema = z.object({
    email: z.string().email(t('errors.invalidEmail')),
    password: z.string().min(1, t('errors.passwordRequired')),
  });

  type LoginFormData = z.infer<typeof loginSchema>;

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const [login, { loading }] = useMutation(LOGIN_MUTATION, {
    onCompleted: async (data: any) => {
      try {
        const { accessToken, refreshToken, user } = data.login;
        // Use an absolute URL so the fetch resolves correctly regardless of
        // the current page origin (important under Playwright parallel workers).
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const res = await fetch(`${origin}/api/auth/set-refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken, user }),
        });
        if (!res.ok) throw new Error('Failed to persist session');

        const mappedUser = {
          ...user,
          role: user.globalRole as Role,
        };

        setAuth(accessToken, mappedUser);
        setAuthToken(accessToken);

        const next = searchParams.get('next');
        const destination = next
          ? resolveSafePostLoginPath(mappedUser, next)
          : getDefaultPostLoginPath(mappedUser);

        startTransition(() => {
          router.push(destination);
        });
      } catch {
        setServerError(t('sessionSetupFailed'));
      }
    },
    onError: (error: { message?: string }) => {
      setServerError(error.message || t('errors.invalidCredentials'));
    },
  });

  const onSubmit = (data: LoginFormData) => {
    setServerError(null);
    login({ variables: { input: data } });
  };

  return (
    <Card className="w-full max-w-md bg-background-card border-border">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">{t('signIn')}</CardTitle>
        <CardDescription className="text-foreground-secondary">
          {t('enterCredentials')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('password')}</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Always-present live region — empty when no error.
                Screen readers and Playwright can reliably target this
                element regardless of whether an error is shown. */}
            <p
              className="text-sm text-destructive"
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
            >
              {serverError ?? ''}
            </p>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t('signingIn') : t('signIn')}
            </Button>
          </form>
        </Form>
        <div className="mt-4 space-y-2">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background-card px-2 text-foreground-secondary">
                {t('orContinueWith')}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" type="button" asChild>
              <a href={`${API_BASE_URL}/auth/google`}>{t('loginWithGoogle')}</a>
            </Button>
            <Button variant="outline" type="button" asChild>
              <a href={`${API_BASE_URL}/auth/apple`}>{t('loginWithApple')}</a>
            </Button>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 text-sm text-foreground-secondary">
        <Link href="/forgot-password" className="hover:text-foreground">
          {t('forgotPassword')}
        </Link>
        <span>
          {t('noAccount')}{' '}
          <Link href="/register" className="text-primary hover:underline">
            {t('register')}
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

function LoginPageFallback() {
  const t = useTranslations('auth');
  return (
    <Card className="w-full max-w-md bg-background-card border-border">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">{t('signIn')}</CardTitle>
        <CardDescription className="text-foreground-secondary">
          {t('enterCredentials')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-40 animate-pulse rounded-md bg-background-surface" aria-hidden="true" />
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
