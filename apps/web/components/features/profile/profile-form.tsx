'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { UPDATE_PROFILE_MUTATION } from '@zeny/api-client';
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

const profileSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').max(32),
  language: z.enum(['EN', 'ES']),
  theme: z.enum(['LIGHT', 'DARK', 'SYSTEM']),
  notificationPreferences: z.object({
    email: z.boolean(),
    push: z.boolean(),
    sms: z.boolean(),
  }),
});

type ProfileFormData = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  user: {
    email: string;
    username: string;
    language: string;
    theme: string;
    notificationPreferences: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
  };
}

export function ProfileForm({ user }: ProfileFormProps) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const NOTIFICATION_CHANNELS = [
    { key: 'email', label: t('emailNotifications') },
    { key: 'push', label: t('pushNotifications') },
    { key: 'sms', label: t('smsNotifications') },
  ] as const;

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user.username,
      language: user.language as 'EN' | 'ES',
      theme: user.theme as 'LIGHT' | 'DARK' | 'SYSTEM',
      notificationPreferences: user.notificationPreferences,
    },
  });

  const [updateProfile, { loading }] = useMutation(UPDATE_PROFILE_MUTATION, {
    onCompleted: () => {
      setSaved(true);
      setServerError(null);
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (error) => {
      setServerError(error.message || t('updateFailed'));
    },
  });

  const onSubmit = (data: ProfileFormData) => {
    setSaved(false);
    setServerError(null);
    updateProfile({ variables: { input: data } });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Email — read-only, change requires verification */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">{t('emailLabel')}</label>
          <Input value={user.email} disabled className="bg-muted text-foreground-secondary" />
          <p className="text-xs text-foreground-secondary">
            {t('emailChangeHint')}
          </p>
        </div>

        {/* Username */}
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('usernameLabel')}</FormLabel>
              <FormControl>
                <Input placeholder="your_username" autoComplete="username" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Language */}
        <FormField
          control={form.control}
          name="language"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('languageLabel')}</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="EN">English</option>
                  <option value="ES">Español</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Theme */}
        <FormField
          control={form.control}
          name="theme"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('themeLabel')}</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="LIGHT">{t('themeLight')}</option>
                  <option value="DARK">{t('themeDark')}</option>
                  <option value="SYSTEM">{t('themeSystem')}</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Notification Preferences */}
        <div className="space-y-3">
          <span className="text-sm font-medium text-foreground">{t('notifications')}</span>
          <div className="space-y-2">
            {NOTIFICATION_CHANNELS.map(({ key, label }) => (
              <FormField
                key={key}
                control={form.control}
                name={`notificationPreferences.${key}`}
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <input
                        type="checkbox"
                        id={`notif-${key}`}
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                    </FormControl>
                    <FormLabel htmlFor={`notif-${key}`} className="font-normal">
                      {label}
                    </FormLabel>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>

        {serverError && <p className="text-sm text-destructive" role="alert">{serverError}</p>}
        {saved && <p className="text-sm text-success" role="status">{tCommon('savedSuccess')}</p>}

        <Button type="submit" disabled={loading}>
          {loading ? tCommon('saving') : tCommon('save')}
        </Button>
      </form>
    </Form>
  );
}
