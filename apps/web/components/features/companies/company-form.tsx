'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CREATE_COMPANY_MUTATION, UPDATE_COMPANY_MUTATION, CURRENT_USER_QUERY } from '@zeny/api-client';
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@zeny/ui';

const companySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  description: z.string().max(500).optional(),
  contactEmail: z.string().email('Invalid email address'),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
});

type CompanyFormData = z.infer<typeof companySchema>;

interface Company {
  id: string;
  name: string;
  description: string | null;
  contactEmail: string;
  website: string | null;
}

interface CompanyFormProps {
  company?: Company;
  onSuccess?: (companyId: string) => void;
}

export function CompanyForm({ company, onSuccess }: CompanyFormProps) {
  const t = useTranslations('companies');
  const tCommon = useTranslations('common');
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isEditing = !!company;

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: company?.name ?? '',
      description: company?.description ?? '',
      contactEmail: company?.contactEmail ?? '',
      website: company?.website ?? '',
    },
  });

  const [createCompany, { loading: creating }] = useMutation(CREATE_COMPANY_MUTATION, {
    refetchQueries: [{ query: CURRENT_USER_QUERY }],
    onCompleted: (data: any) => {
      setSaved(true);
      setServerError(null);
      onSuccess?.(data.createCompany.id);
    },
    onError: (error) => {
      setServerError(error.message || t('createFailed'));
    },
  });

  const [updateCompany, { loading: updating }] = useMutation(UPDATE_COMPANY_MUTATION, {
    onCompleted: () => {
      setSaved(true);
      setServerError(null);
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (error) => {
      setServerError(error.message || t('updateFailed'));
    },
  });

  const loading = creating || updating;

  const onSubmit = (data: CompanyFormData) => {
    setSaved(false);
    setServerError(null);

    const input = {
      name: data.name,
      description: data.description || null,
      contactEmail: data.contactEmail,
      website: data.website || null,
    };

    if (isEditing) {
      updateCompany({ variables: { id: company.id, input } });
    } else {
      createCompany({ variables: { input } });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('companyName')}</FormLabel>
              <FormControl>
                <Input placeholder="Acme Events" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('description')}</FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  placeholder=""
                  rows={3}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="contactEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('contactEmail')}</FormLabel>
              <FormControl>
                <Input type="email" placeholder="contact@acme.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="website"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('website')}</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://acme.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {serverError && <p className="text-sm text-destructive" role="alert">{serverError}</p>}
        {saved && !isEditing && (
          <p className="text-sm text-success" role="status">{t('createdSuccess')}</p>
        )}
        {saved && isEditing && (
          <p className="text-sm text-success" role="status">{tCommon('savedSuccess')}</p>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? tCommon('saving') : isEditing ? tCommon('save') : t('createCompany')}
        </Button>
      </form>
    </Form>
  );
}
