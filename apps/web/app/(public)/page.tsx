'use client';

import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { EVENTS_QUERY } from '@zeny/api-client';
import { EventCard } from '@/components/features/events/event-card';
import { Search, Calendar, Sparkles, Filter, RefreshCw } from 'lucide-react';

interface EventNode {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  startDate: string;
  endDate: string;
  company: { id: string; name: string };
  venue?: { id: string; name: string; address: string } | null;
}

interface EventEdge {
  node: EventNode;
  cursor: string;
}

interface EventsConnection {
  edges: EventEdge[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

export default function HomePage() {
  const tHome = useTranslations('home');
  const tEvents = useTranslations('events');
  const tCommon = useTranslations('common');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Categories definition
  const categories = [
    { key: 'all', label: tCommon('all') },
    { key: 'MUSIC', label: tHome('categoryMusic') },
    { key: 'SPORTS', label: tHome('categorySports') },
    { key: 'ARTS', label: tHome('categoryArts') },
    { key: 'FOOD', label: tHome('categoryFood') },
    { key: 'TECHNOLOGY', label: tHome('categoryTechnology') },
    { key: 'BUSINESS', label: tHome('categoryBusiness') },
    { key: 'OTHER', label: tHome('categoryOther') },
  ];

  // GraphQL query
  const filter: Record<string, unknown> = { visibility: 'PUBLISHED' };
  if (searchQuery.trim()) filter['search'] = searchQuery.trim();
  if (selectedCategory !== 'all') filter['category'] = selectedCategory;

  const { data, loading, error, refetch } = useQuery<{ events: EventsConnection }>(
    EVENTS_QUERY,
    {
      variables: {
        filter,
        first: 24, // High density list
      },
    }
  );

  const events = data?.events?.edges?.map((edge) => edge.node) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      
      {/* 1. Header/Discovery Hero Area */}
      <div className="text-center space-y-6 max-w-3xl mx-auto pt-6">
        
        {/* Sleek Logo Display & Premium Accent */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-neon-violet/30 bg-neon-violet/5 backdrop-blur-md text-xs font-bold uppercase tracking-wider text-neon-magenta/90 animate-pulse">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{tHome('whyZeny')}</span>
        </div>

        {/* Dynamic Typography Title */}
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
          Descubre Eventos en{' '}
          <span className="bg-gradient-to-r from-neon-violet via-neon-magenta to-neon-cyan bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(192,38,211,0.3)]">
            ZENY
          </span>
        </h1>
        
        <p className="text-lg text-foreground-secondary/90 font-light max-w-2xl mx-auto">
          Consigue entradas 100% auténticas y seguras con tecnología criptográfica de vanguardia.
        </p>

        {/* Real-time Search Input Panel */}
        <div className="mx-auto max-w-xl pt-2">
          <div className="relative glass-panel rounded-full p-1.5 border border-glass-border focus-within:border-neon-violet/50 focus-within:shadow-[0_0_20px_rgba(123,47,190,0.15)] transition-all duration-300">
            <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-secondary/80" />
            <input
              type="text"
              placeholder={tHome('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 pl-12 pr-4 py-2.5 text-sm md:text-base text-white focus:outline-none focus:ring-0 placeholder:text-foreground-secondary/50 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* 2. Sleek Horizontal Category Filters */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-foreground-secondary/80 font-semibold px-1">
          <Filter className="h-4 w-4 text-neon-violet" />
          <span>Categorías</span>
        </div>
        
        <div className="flex flex-wrap gap-2.5 pb-2 overflow-x-auto scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                  isSelected
                    ? 'bg-gradient-to-r from-neon-violet to-neon-magenta text-white border border-neon-magenta/50 shadow-[0_0_15px_rgba(192,38,211,0.3)] scale-[1.02]'
                    : 'glass-panel text-foreground-secondary hover:text-white border-glass-border hover:border-neon-violet/40 hover:scale-[1.01]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Responsive Events Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-neon-cyan" />
            <span>Eventos Disponibles</span>
          </h2>
          {events.length > 0 && (
            <span className="text-xs text-foreground-secondary/80 bg-glass-bg border border-glass-border px-3 py-1 rounded-full">
              {events.length} {events.length === 1 ? 'evento' : 'eventos'}
            </span>
          )}
        </div>

        {/* Main query rendering states */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[280px] glass-panel rounded-2xl p-6 flex flex-col justify-between animate-pulse relative overflow-hidden"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="h-5 w-16 bg-white/5 rounded-full" />
                    <div className="h-5 w-24 bg-white/5 rounded-full" />
                  </div>
                  <div className="h-7 w-3/4 bg-white/10 rounded-md" />
                  <div className="space-y-2 pt-2">
                    <div className="h-4 w-full bg-white/5 rounded-md" />
                    <div className="h-4 w-5/6 bg-white/5 rounded-md" />
                  </div>
                </div>
                <div className="space-y-2 pt-4 border-t border-glass-border">
                  <div className="h-4 w-1/2 bg-white/5 rounded-md" />
                  <div className="h-4 w-1/3 bg-white/5 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="glass-panel rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 border border-red-500/20 bg-red-500/5">
            <p className="text-red-400 font-medium">{tEvents('loadFailed')}</p>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white transition-all duration-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{tCommon('retry')}</span>
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="glass-panel rounded-2xl p-16 text-center max-w-xl mx-auto space-y-4 border border-glass-border">
            <p className="text-foreground-secondary text-lg font-light">
              No hemos encontrado ningún evento para tus filtros actuales.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-neon-violet to-neon-magenta text-white hover:shadow-[0_0_15px_rgba(123,47,190,0.25)] transition-all duration-300"
            >
              <span>Limpiar filtros</span>
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 list-none p-0">
            {events.map((event) => (
              <li key={event.id} className="h-full">
                <EventCard
                  id={event.id}
                  title={event.title}
                  description={event.description}
                  category={event.category}
                  startDate={event.startDate}
                  endDate={event.endDate}
                  companyName={event.company.name}
                  venueName={event.venue?.name}
                  venueAddress={event.venue?.address}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 4. Trust Banner (Liquid Glass Card) */}
      <div className="glass-panel rounded-2xl p-8 md:p-10 border border-glass-border flex flex-col md:flex-row items-center gap-8 md:gap-12 relative overflow-hidden liquid-highlight">
        <div className="flex-1 space-y-4 text-left">
          <span className="text-[10px] font-extrabold tracking-wider uppercase bg-gradient-to-r from-neon-violet to-neon-magenta text-transparent bg-clip-text px-2.5 py-0.5 border border-neon-violet/30 rounded-full bg-neon-violet/5">
            Canela en Rama
          </span>
          <h3 className="text-2xl md:text-3xl font-extrabold text-white">
            ¿Por qué confiar en ZENY?
          </h3>
          <p className="text-sm md:text-base text-foreground-secondary/90 font-light leading-relaxed">
            Nuestros códigos QR rotativos están vinculados a tokens de seguridad locales y se regeneran continuamente cada 30 segundos. Esto hace que sea físicamente imposible duplicar o revender entradas falsificadas. Además, puedes validar tu entrada de forma offline en cualquier recinto sin necesidad de internet.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 w-full md:w-auto flex-shrink-0">
          <div className="glass-panel p-4 rounded-xl text-center border border-glass-border bg-white/2">
            <span className="block text-xl font-extrabold text-neon-cyan">100%</span>
            <span className="text-[10px] text-foreground-secondary uppercase font-bold tracking-wider">Antifraude</span>
          </div>
          <div className="glass-panel p-4 rounded-xl text-center border border-glass-border bg-white/2">
            <span className="block text-xl font-extrabold text-neon-violet">&lt;50ms</span>
            <span className="text-[10px] text-foreground-secondary uppercase font-bold tracking-wider">Offline</span>
          </div>
        </div>
      </div>

    </div>
  );
}
