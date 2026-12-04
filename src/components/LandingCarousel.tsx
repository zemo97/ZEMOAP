import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MousePointerClick,
  Palette,
  Ship,
  TrendingUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface CarouselSlide {
  id: string;
  title: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  visual: React.ReactNode;
}

const SLIDES: CarouselSlide[] = [
  {
    id: 'transit',
    title: 'Commandes suivies jusqu’au Bénin',
    tagline: 'Suivez vos lots en transit depuis la Chine, le Nigeria ou le local.',
    icon: Ship,
    visual: (
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-[#e6d5b7]/90">
        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-[#e6d5b7]/15">
          Expédié
        </span>
        <span className="h-[1.5px] w-4 bg-[#f54f1b]/80 rounded-full" aria-hidden="true" />
        <span className="px-2.5 py-0.5 rounded-md bg-[#f54f1b]/18 border border-[#f54f1b]/40 text-[#f7f2e8]">
          En transit
        </span>
        <span className="h-[1.5px] w-4 bg-[#e6d5b7]/30 rounded-full" aria-hidden="true" />
        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-[#e6d5b7]/15">
          Reçu Bénin
        </span>
      </div>
    ),
  },
  {
    id: 'profit',
    title: 'Coût rendu et bénéfice réel',
    tagline: 'Prix d’achat, cargo, douane et pub calculés au franc près.',
    icon: TrendingUp,
    visual: (
      <div className="flex items-center justify-center gap-2.5 text-[11px] font-mono-num">
        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-[#e6d5b7]/15 text-[#e6d5b7]">
          Coût rendu u.
        </span>
        <span className="px-2.5 py-0.5 rounded-md bg-[#f54f1b]/18 border border-[#f54f1b]/40 text-[#f7f2e8] font-semibold">
          + Bénéfice net
        </span>
      </div>
    ),
  },
  {
    id: 'branding',
    title: 'Votre boutique à votre image',
    tagline: 'Espace privé isolé avec votre logo et vos propres couleurs.',
    icon: Palette,
    visual: (
      <div className="flex items-center justify-center gap-2">
        <span
          className="w-4 h-4 rounded-full ring-2 ring-white/20"
          style={{ backgroundColor: '#f54f1b' }}
          aria-hidden="true"
        />
        <span
          className="w-4 h-4 rounded-full ring-2 ring-[#e6d5b7]/40"
          style={{ backgroundColor: '#1e223d' }}
          aria-hidden="true"
        />
        <span
          className="w-4 h-4 rounded-full ring-2 ring-white/20"
          style={{ backgroundColor: '#e6d5b7' }}
          aria-hidden="true"
        />
        <span className="text-[11px] text-[#e6d5b7]/85 pl-1">Logo & thème sur mesure</span>
      </div>
    ),
  },
  {
    id: 'speed',
    title: 'Saisie rapide au clic',
    tagline: 'Enregistrez stock, ventes et trésorerie sans friction au quotidien.',
    icon: MousePointerClick,
    visual: (
      <div className="flex items-center justify-center gap-2 text-[11px] text-[#e6d5b7]/90">
        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-[#e6d5b7]/15">
          1 clic · Stock
        </span>
        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-[#e6d5b7]/15">
          1 clic · Caisse
        </span>
      </div>
    ),
  },
];

const AUTO_INTERVAL_MS = 4500;

export function LandingCarousel() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, AUTO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const goTo = (nextIdx: number) => {
    const normalized = (nextIdx + SLIDES.length) % SLIDES.length;
    setDirection(normalized > index || (index === SLIDES.length - 1 && normalized === 0) ? 1 : -1);
    setIndex(normalized);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX;
    if (start !== null && end !== undefined) {
      const delta = end - start;
      if (delta > 36) goTo(index - 1);
      else if (delta < -36) goTo(index + 1);
    }
    touchStartX.current = null;
    setPaused(false);
  };

  const current = SLIDES[index];
  const Icon = current.icon;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="w-full max-w-lg mx-auto md:mx-0 rounded-2xl bg-white/[0.05] border border-[#e6d5b7]/18 p-5 sm:p-6 space-y-4 backdrop-blur-xs select-none text-center zemoap-card-pad"
      aria-roledescription="carousel"
      aria-label="Aperçu des atouts ZEMOAP"
    >
      <div className="min-h-[126px] sm:min-h-[132px] flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: direction * 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -14 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex flex-col items-center text-center space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-[#f54f1b]/18 border border-[#f54f1b]/35 flex items-center justify-center text-[#f54f1b]">
              <Icon className="w-4 h-4" />
            </div>

            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-sm sm:text-base font-semibold text-white leading-snug">
                {current.title}
              </h2>
              <p className="text-xs text-[#e6d5b7]/85 leading-relaxed line-clamp-2 sm:line-clamp-1">
                {current.tagline}
              </p>
            </div>

            <div className="pt-0.5">{current.visual}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Contrôles discrets & pagination centrée */}
      <div className="grid grid-cols-3 items-center pt-3 border-t border-[#e6d5b7]/10">
        <div />

        <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Slides">
          {SLIDES.map((slide, idx) => {
            const active = idx === index;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Afficher ${slide.title}`}
                onClick={() => goTo(idx)}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active
                    ? 'w-6 bg-[#f54f1b]'
                    : 'w-1.5 bg-[#e6d5b7]/30 hover:bg-[#e6d5b7]/65'
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Slide précédente"
            className="w-7 h-7 rounded-lg border border-[#e6d5b7]/20 bg-white/[0.04] text-[#e6d5b7]/85 hover:text-white hover:bg-[#f54f1b]/20 hover:border-[#f54f1b]/45 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Slide suivante"
            className="w-7 h-7 rounded-lg border border-[#e6d5b7]/20 bg-white/[0.04] text-[#e6d5b7]/85 hover:text-white hover:bg-[#f54f1b]/20 hover:border-[#f54f1b]/45 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
