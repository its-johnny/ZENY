'use client';

import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY } from '@zeny/api-client';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import { AvatarUpload } from '@/components/features/profile/avatar-upload';
import { ProfileForm } from '@/components/features/profile/profile-form';
import { SessionsList } from '@/components/features/profile/sessions-list';

interface CurrentUser {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  language: string;
  theme: string;
  notificationPreferences: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
}

export default function ProfilePage() {
  const t = useTranslations('profile');
  const { data, loading, error } = useQuery<{ currentUser: CurrentUser }>(CURRENT_USER_QUERY);

  if (loading) {
    return (
      <div className="max-w-2xl space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="h-32 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-96 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (error || !data?.currentUser) {
    return (
      <p className="text-sm text-destructive">
        {t('loadFailed')}
      </p>
    );
  }

  const user = data.currentUser;

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          {t('subtitle')}
        </p>
      </div>

      {/* Avatar */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('profilePhoto')}</CardTitle>
        </CardHeader>
        <CardContent>
          <AvatarUpload currentAvatarUrl={user.avatarUrl} username={user.username} />
        </CardContent>
      </Card>

      {/* Account details + preferences */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('accountDetails')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm user={user} />
        </CardContent>
      </Card>

      {/* Sessions */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('activeSessions')}</CardTitle>
        </CardHeader>
        <CardContent>
          <SessionsList />
        </CardContent>
      </Card>
    </div>
  );
}
