'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { UPLOAD_AVATAR_MUTATION, CURRENT_USER_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';

interface AvatarUploadProps {
  currentAvatarUrl: string | null;
  username: string;
}

export function AvatarUpload({ currentAvatarUrl, username }: AvatarUploadProps) {
  const t = useTranslations('profile');
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadAvatar, { loading }] = useMutation(UPLOAD_AVATAR_MUTATION, {
    refetchQueries: [{ query: CURRENT_USER_QUERY }],
    onCompleted: () => {
      setPreview(null);
      setUploadError(null);
    },
    onError: (error) => {
      setUploadError(error.message || t('uploadingPhoto'));
      setPreview(null);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploadError(null);
    uploadAvatar({ variables: { file } });

    // Reset input so the same file can be re-selected if needed
    e.target.value = '';
  };

  const displayUrl = preview ?? currentAvatarUrl;
  const initial = username.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-muted">
        {displayUrl ? (
          <Image
            src={displayUrl}
            alt={`${username} avatar`}
            fill
            className="object-cover"
            unoptimized={!!preview} // blob URLs don't go through Next image optimisation
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-muted-foreground">
            {initial}
          </div>
        )}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <span className="text-xs text-foreground">...</span>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          aria-label={loading ? t('uploadingPhotoLabel') : t('changePhotoLabel')}
        >
          {loading ? t('uploadingPhoto') : t('changePhoto')}
        </Button>
        <p className="text-xs text-foreground-secondary" id="avatar-hint">
          {t('photoHint')}
        </p>
        {uploadError && (
          <p className="text-xs text-destructive" role="alert">{uploadError}</p>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
        aria-label={t('uploadPhotoLabel')}
        aria-describedby="avatar-hint"
      />
    </div>
  );
}
