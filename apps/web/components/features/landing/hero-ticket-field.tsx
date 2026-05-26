'use client';

import { motion } from 'framer-motion';
import { Ticket } from 'lucide-react';
import { useMemo } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

interface TicketSeed {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  rotate: number;
  mode: 'fall' | 'float';
  top?: string;
}

function buildTickets(count: number): TicketSeed[] {
  return Array.from({ length: count }, (_, id) => {
    const mode: TicketSeed['mode'] = id % 3 === 0 ? 'float' : 'fall';

    return {
      id,
      left: `${4 + ((id * 17) % 90)}%`,
      size: 28 + (id % 6) * 8,
      mode,
      top: mode === 'float' ? `${8 + ((id * 13) % 78)}%` : undefined,
      duration: mode === 'fall' ? 7 + (id % 5) * 1.4 : 14 + (id % 4) * 3,
      delay: (id % 12) * 0.55,
      drift: (id % 2 === 0 ? 1 : -1) * (22 + (id % 5) * 12),
      rotate: (id % 2 === 0 ? 1 : -1) * (12 + (id % 4) * 9),
    };
  });
}

function TicketStub({ size, className = '' }: { size: number; className?: string }) {
  const height = Math.round(size * 0.58);

  return (
    <div
      className={`relative flex items-center justify-center rounded-lg border border-white/20 bg-gradient-to-br from-primary/30 via-violet/20 to-magenta/25 shadow-[0_0_24px_-4px_rgba(192,38,211,0.55)] backdrop-blur-sm ${className}`}
      style={{ width: size, height }}
    >
      <div
        aria-hidden
        className="absolute left-1.5 top-1 bottom-1 w-px border-l border-dashed border-white/30"
      />
      <Ticket className="h-[42%] w-[42%] text-neon-cyan" aria-hidden />
    </div>
  );
}

interface HeroTicketFieldProps {
  className?: string;
}

export function HeroTicketField({ className = '' }: HeroTicketFieldProps) {
  const reducedMotion = usePrefersReducedMotion();
  const tickets = useMemo(() => buildTickets(reducedMotion ? 8 : 26), [reducedMotion]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      {tickets.map((ticket) => {
        if (reducedMotion) {
          return (
            <div
              key={ticket.id}
              className="absolute opacity-20"
              style={{ left: ticket.left, top: ticket.top ?? `${(ticket.id * 11) % 80}%` }}
            >
              <TicketStub size={ticket.size} />
            </div>
          );
        }

        if (ticket.mode === 'float') {
          return (
            <motion.div
              key={ticket.id}
              className="absolute will-change-transform"
              style={{ left: ticket.left, top: ticket.top, width: ticket.size }}
              animate={{
                x: [0, ticket.drift * 0.6, -ticket.drift * 0.4, ticket.drift * 0.25, 0],
                y: [0, -28, 18, -12, 0],
                rotate: [-ticket.rotate, ticket.rotate * 0.8, -ticket.rotate * 0.5, ticket.rotate * 0.3],
                opacity: [0.22, 0.38, 0.32, 0.36, 0.22],
              }}
              transition={{
                duration: ticket.duration,
                delay: ticket.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <TicketStub size={ticket.size} />
            </motion.div>
          );
        }

        return (
          <motion.div
            key={ticket.id}
            className="absolute will-change-transform"
            style={{ left: ticket.left, width: ticket.size }}
            initial={{ top: '-14%', opacity: 0 }}
            animate={{
              top: ['-14%', '108%'],
              x: [0, ticket.drift, -ticket.drift * 0.45, ticket.drift * 0.2, 0],
              rotate: [-ticket.rotate, ticket.rotate * 0.9, -ticket.rotate * 0.4],
              opacity: [0, 0.45, 0.4, 0.38, 0.15, 0],
            }}
            transition={{
              duration: ticket.duration,
              delay: ticket.delay,
              repeat: Infinity,
              ease: 'linear',
              times: [0, 0.04, 0.35, 0.72, 0.96, 1],
            }}
          >
            <TicketStub size={ticket.size} />
          </motion.div>
        );
      })}
    </div>
  );
}
