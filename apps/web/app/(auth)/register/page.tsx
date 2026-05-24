'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { REGISTER_MUTATION, setAuthToken } from '@zeny/api-client';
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

export default function RegisterPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [serverError, setServerError] = useState<string | null>(null);

  const registerSchema = z.object({
    email: z.string().email(t('errors.invalidEmail')),
    username: z.string().min(3, t('errors.usernameMin')).max(50),
    password: z
      .string()
      .min(8, t('errors.weakPassword'))
      .regex(/[A-Z]/, t('errors.passwordUppercase'))
      .regex(/[a-z]/, t('errors.passwordLowercase'))
      .regex(/[0-9]/, t('errors.passwordNumber')),
  });

  type RegisterFormData = z.infer<typeof registerSchema>;

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', username: '', password: '' },
  });

  const [register, { loading }] = useMutation(REGISTER_MUTATION, {
    onCompleted: async (data: any) => {
      try {
        const { accessToken, refreshToken, user } = data.register;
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
        router.push('/dashboard');
      } catch {
        setServerError(t('registrationSessionFailed'));
      }
    },
    onError: (error: { message?: string }) => {
      setServerError(error.message || t('registrationFailed'));
    },
  });

  const onSubmit = (data: RegisterFormData) => {
    setServerError(null);
    register({ variables: { input: data } });
  };

  return (
    <Card className="w-full max-w-md bg-background-card border-border">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">{t('createAccount')}</CardTitle>
        <CardDescription className="text-foreground-secondary">
          {t('joinZeny')}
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
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('username')}</FormLabel>
                  <FormControl>
                    <Input placeholder="yourname" autoComplete="username" {...field} />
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
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Always-present live region so screen readers and Playwright
                can reliably target it. Empty when there is no error. */}
            <p
              className="text-sm text-destructive"
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
            >
              {serverError ?? ''}
            </p>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t('creatingAccount') : t('createAccount')}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="text-sm text-foreground-secondary">
        {t('hasAccount')}{' '}
        <Link href="/login" className="ml-1 text-primary hover:underline">
          {t('signIn')}
        </Link>
      </CardFooter>
    </Card>
  );
}
