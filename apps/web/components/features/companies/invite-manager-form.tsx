'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { INVITE_MANAGER_MUTATION, COMPANY_WITH_MANAGERS_QUERY } from '@zeny/api-client';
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

const inviteSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['MANAGER', 'COMPANY_ADMIN']),
});

type InviteFormData = z.infer<typeof inviteSchema>;

interface InviteManagerFormProps {
  companyId: string;
}

export function InviteManagerForm({ companyId }: InviteManagerFormProps) {
  const t = useTranslations('companies');
  const tCommon = useTranslations('common');
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const form = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'MANAGER' },
  });

  const [inviteManager, { loading }] = useMutation(INVITE_MANAGER_MUTATION, {
    refetchQueries: [{ query: COMPANY_WITH_MANAGERS_QUERY, variables: { id: companyId } }],
    onCompleted: () => {
      setSent(true);
      setServerError(null);
      form.reset();
      setTimeout(() => setSent(false), 4000);
    },
    onError: (error) => {
      setServerError(error.message || t('inviteFailed'));
    },
  });

  const onSubmit = (data: InviteFormData) => {
    setSent(false);
    setServerError(null);
    inviteManager({ variables: { input: { companyId, email: data.email, role: data.role } } });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex gap-3">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>{t('emailAddress')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="manager@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem className="w-40">
                <FormLabel>{t('role')}</FormLabel>
                <FormControl>
                  <select
                    {...field}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="MANAGER">{t('roleManager')}</option>
                    <option value="COMPANY_ADMIN">{t('roleAdmin')}</option>
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
        {sent && (
          <p className="text-sm text-green-600">{t('invitationSent')}</p>
        )}

        <Button type="submit" disabled={loading} size="sm">
          {loading ? tCommon('sending') : t('sendInvitation')}
        </Button>
      </form>
    </Form>
  );
}
