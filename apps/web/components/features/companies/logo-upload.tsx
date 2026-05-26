'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useMutation } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { UPLOAD_COMPANY_LOGO_MUTATION, COMPANY_WITH_MANAGERS_QUERY } from '@zeny/api-client';
import { Button } from '@zeny/ui';

interface LogoUploadProps {
  companyId: string;
  currentLogoUrl: string | null;
  companyName: string;
}

export function LogoUpload({ companyId, currentLogoUrl, companyName }: LogoUploadProps) {
  const t = useTranslations('companies');
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadLogo, { loading }] = useMutation(UPLOAD_COMPANY_LOGO_MUTATION, {
    refetchQueries: [{ query: COMPANY_WITH_MANAGERS_QUERY, variables: { id: companyId } }],
    onCompleted: () => {
      setPreview(null);
      setUploadError(null);
    },
    onError: (error) => {
      setUploadError(error.message || t('uploadFailed'));
      setPreview(null);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploadError(null);
    uploadLogo({ variables: { companyId, file } });

    e.target.value = '';
  };

  const displayUrl = preview ?? currentLogoUrl;
  const initial = companyName.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
        {displayUrl ? (
          <Image
            src={displayUrl}
            alt={`${companyName} logo`}
            fill
            className="object-cover"
            unoptimized={!!preview}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-muted-foreground">
            {initial}
          </div>
        )}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40">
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
        >
          {loading ? t('uploadingLogo') : t('changeLogo')}
        </Button>
        <p className="text-xs text-foreground-secondary">{t('logoHint')}</p>
        {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
