'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { LOGIN_MUTATION, setAuthToken } from '@zeny/api-client';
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

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const [login, { loading }] = useMutation(LOGIN_MUTATION, {
    onCompleted: async (data: { login: { accessToken: string; refreshToken: string; user: { id: string; email: string; username: string; globalRole: string } } }) => {
      try {
        const { accessToken, refreshToken, user } = data.login;
        // Use an absolute URL so the fetch resolves correctly regardless of
        // the current page origin (important under Playwright parallel workers).
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const res = await fetch(`${origin}/api/auth/set-refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) throw new Error('Failed to persist session');
        setAuth(accessToken, user);
        setAuthToken(accessToken);
        router.push('/dashboard');
      } catch {
        setServerError('Login succeeded but session setup failed. Please try again.');
      }
    },
    onError: (error: { message?: string }) => {
      setServerError(error.message || 'Invalid email or password');
    },
  });

  const onSubmit = (data: LoginFormData) => {
    setServerError(null);
    login({ variables: { input: data } });
  };

  return (
    <Card className="w-full max-w-md bg-background-card border-border">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">Sign In</CardTitle>
        <CardDescription className="text-foreground-secondary">
          Enter your credentials to access your account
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
                  <FormLabel>Email</FormLabel>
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
                  <FormLabel>Password</FormLabel>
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
              {loading ? 'Signing in...' : 'Sign In'}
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
                Or continue with
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" type="button" asChild>
              <a href={`${process.env.NEXT_PUBLIC_API_URL}/auth/google`}>Google</a>
            </Button>
            <Button variant="outline" type="button" asChild>
              <a href={`${process.env.NEXT_PUBLIC_API_URL}/auth/apple`}>Apple</a>
            </Button>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 text-sm text-foreground-secondary">
        <Link href="/forgot-password" className="hover:text-foreground">
          Forgot your password?
        </Link>
        <span>
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-primary hover:underline">
            Sign up
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
