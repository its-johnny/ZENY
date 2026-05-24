'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation } from '@apollo/client/react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { CREATE_COMPANY_MUTATION } from '@zeny/api-client';
import { Button } from '@zeny/ui';
import { AdminFormField } from '@/components/backoffice/form-field';
import { useToastStore } from '@/lib/backoffice/stores/toast-store';
import {
  createCompanySchema,
  type CreateCompanyInput,
} from '@/lib/backoffice/validation/schemas';

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function CreateCompanyPage() {
  const t = useTranslations('companies.create');
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateCompanyInput>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: {
      name: '',
      contactEmail: '',
      description: '',
      website: '',
    },
  });

  const [createCompany, { loading }] = useMutation<{
    createCompany: { id: string };
  }>(CREATE_COMPANY_MUTATION, {
    onCompleted: (data) => {
      const companyId = data?.createCompany?.id;
      addToast({ type: 'success', message: t('success'), duration: 5000 });
      router.push(`/backoffice/companies/${companyId}`);
    },
    onError: (error) => {
      setServerError(error.message);
      addToast({ type: 'error', message: error.message });
    },
  });

  const onSubmit = async (data: CreateCompanyInput) => {
    setServerError(null);

    // Build input, omitting empty optional fields
    const input: Record<string, string> = {
      name: data.name,
      contactEmail: data.contactEmail,
    };

    if (data.description) {
      input.description = data.description;
    }

    if (data.website) {
      input.website = data.website;
    }

    await createCompany({ variables: { input } });
  };

  return (
    <div className="space-y-6">
      {/* Header with back link */}
      <div>
        <Link
          href="/backoffice/companies"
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
          <AdminFormField<CreateCompanyInput>
            name="name"
            label={t('nameLabel')}
            placeholder={t('namePlaceholder')}
          />

          <AdminFormField<CreateCompanyInput>
            name="contactEmail"
            label={t('contactEmailLabel')}
            type="email"
            placeholder={t('contactEmailPlaceholder')}
          />

          <AdminFormField<CreateCompanyInput>
            name="description"
            label={t('descriptionLabel')}
            render={(field) => {
              return (
                <textarea
                  name={field.name}
                  value={(field.value as string) ?? ''}
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur}
                  placeholder={t('descriptionPlaceholder')}
                  rows={3}
                  maxLength={500}
                  className="flex w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
              );
            }}
          />

          <AdminFormField<CreateCompanyInput>
            name="website"
            label={t('websiteLabel')}
            type="url"
            placeholder={t('websitePlaceholder')}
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
