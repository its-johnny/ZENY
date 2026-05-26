'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import QRCode from 'qrcode';
import { TICKET_QUERY } from '@zeny/api-client';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';

interface TicketDetail {
  id: string;
  status: string;
  qrCodeHash: string;
  validatedAt: string | null;
  currentQrPayload: { payload: string; expiresAt: string } | null;
  ticketType: { id: string; name: string; price: number; currency: string };
  event: {
    id: string;
    title: string;
    startDate: string | null;
    venue: { id: string; name: string; address: string | null } | null;
  };
}

function formatPrice(price: number, currency: string): string {
  return `${(price / 100).toFixed(2)} ${currency}`;
}

export default function TicketDetailClient({ ticketId }: { ticketId: string }) {
  const { data, loading, error } = useQuery<{ ticket: TicketDetail }>(TICKET_QUERY, {
    variables: { id: ticketId },
    // The QR payload carries a rotating TOTP, so keep it fresh while the
    // ticket is active. Apollo restarts polling automatically on focus.
    pollInterval: 20000,
  });

  const ticket = data?.ticket;
  const payload = ticket?.currentQrPayload?.payload ?? null;
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!payload) {
      setQrDataUrl(null);
      return;
    }
    void QRCode.toDataURL(payload, { width: 280, margin: 2 }).then((url) => {
      if (!cancelled) setQrDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  if (loading && !ticket) {
    return (
      <div className="max-w-md space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-72 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="max-w-md space-y-4">
        <p className="text-sm text-destructive">No se pudo cargar la entrada.</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">Volver al panel</Link>
        </Button>
      </div>
    );
  }

  const isActive = ticket.status === 'ACTIVE' || ticket.status === 'VALID';

  return (
    <div className="max-w-md space-y-4">
      <Button asChild variant="outline" size="sm">
        <Link href="/dashboard">Volver al panel</Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{ticket.event.title}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {ticket.ticketType.name} · {formatPrice(ticket.ticketType.price, ticket.ticketType.currency)}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center">
            {isActive && qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="Código QR de la entrada"
                className="rounded-xl border border-glass-border bg-white p-2"
                width={280}
                height={280}
              />
            ) : (
              <div className="flex h-[280px] w-[280px] items-center justify-center rounded-xl border border-glass-border bg-foreground/5 text-center text-sm text-muted-foreground">
                {isActive ? 'Generando QR…' : 'Esta entrada no tiene un QR activo.'}
              </div>
            )}
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Estado</dt>
              <dd className="font-semibold">{ticket.status}</dd>
            </div>
            {ticket.event.venue ? (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Lugar</dt>
                <dd className="text-right font-medium">{ticket.event.venue.name}</dd>
              </div>
            ) : null}
            {ticket.validatedAt ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Validada</dt>
                <dd className="font-medium">{new Date(ticket.validatedAt).toLocaleString()}</dd>
              </div>
            ) : null}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
