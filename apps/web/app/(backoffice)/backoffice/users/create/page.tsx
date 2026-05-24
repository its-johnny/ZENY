'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { REGISTER_MUTATION } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { AdminFormField } from '@/components/backoffice/form-field';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import {
  createUserSchema,
  type CreateUserInput,
} from '@/lib/backoffice/validation/schemas';

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CreateUserPage() {
  const t = useTranslations('users.create');
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      email: '',
      username: '',
      password: '',
    },
  });

  const [registerUser, { loading }] = useMutation<{
    register: {
      accessToken: string;
      refreshToken: string;
      user: { id: string; email: string; username: string; globalRole: string };
    };
  }>(REGISTER_MUTATION, {
    onCompleted: (data) => {
      const userId = data?.register?.user?.id;
      addToast({ type: 'success', message: t('success'), duration: 5000 });
      router.push(`/backoffice/users/${userId}`);
    },
    onError: (error) => {
      // Map known server errors to user-friendly messages
      const message = error.message.toLowerCase();
      if (message.includes('email') && (message.includes('taken') || message.includes('already'))) {
        setServerError(t('emailTaken'));
        addToast({ type: 'error', message: t('emailTaken') });
      } else if (message.includes('username') && (message.includes('taken') || message.includes('already'))) {
        setServerError(t('usernameTaken'));
        addToast({ type: 'error', message: t('usernameTaken') });
      } else {
        setServerError(error.message);
        addToast({ type: 'error', message: error.message });
      }
    },
  });

  const onSubmit = async (data: CreateUserInput) => {
    setServerError(null);
    await registerUser({
      variables: {
        input: {
          email: data.email,
          username: data.username,
          password: data.password,
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with back link */}
      <div>
        <Link
          href="/backoffice/users"
          className="text-sm text-foreground-secondary hover:text-foreground transition-colors"
        >
          ← {t('title')}
        </Link>
        <h1 className="text-2xl font-bold text-foreground mt-2">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      {/* Server error display */}
      {serverError && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {serverError}
        </div>
      )}

      {/* Form */}
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="max-w-lg space-y-5"
          noValidate
        >
          <AdminFormField<CreateUserInput>
            name="email"
            label={t('emailLabel')}
            type="email"
            placeholder={t('emailPlaceholder')}
          />

          <AdminFormField<CreateUserInput>
            name="username"
            label={t('usernameLabel')}
            placeholder={t('usernamePlaceholder')}
          />

          <AdminFormField<CreateUserInput>
            name="password"
            label={t('passwordLabel')}
            type="password"
            placeholder={t('passwordPlaceholder')}
          />

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? t('creating') : t('submitButton')}
          </Button>
        </form>
      </FormProvider>
    </div>
  );
}
