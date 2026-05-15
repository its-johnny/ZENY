'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { REQUEST_PASSWORD_RESET_MUTATION } from '@zeny/api-client';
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

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const [submitted, setSubmitted] = useState(false);

  const forgotSchema = z.object({
    email: z.string().email(t('errors.invalidEmail')),
  });

  type ForgotFormData = z.infer<typeof forgotSchema>;

  const form = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const [requestReset, { loading }] = useMutation(REQUEST_PASSWORD_RESET_MUTATION, {
    onCompleted: () => setSubmitted(true),
    onError: () => setSubmitted(true), // Don't reveal if email exists
  });

  const onSubmit = (data: ForgotFormData) => {
    requestReset({ variables: { email: data.email } });
  };

  return (
    <Card className="w-full max-w-md bg-background-card border-border">
      <CardHeader>
        <CardTitle className="text-2xl text-foreground">{t('resetPassword')}</CardTitle>
        <CardDescription className="text-foreground-secondary">
          {t('enterEmailForReset')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {submitted ? (
          <p className="text-sm text-foreground-secondary">
            {t('resetEmailSent')}
          </p>
        ) : (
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
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? t('sendingResetLink') : t('sendResetLink')}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
      <CardFooter className="text-sm text-foreground-secondary">
        <Link href="/login" className="text-primary hover:underline">
          {t('backToSignIn')}
        </Link>
      </CardFooter>
    </Card>
  );
}
