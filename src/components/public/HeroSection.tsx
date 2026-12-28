import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Pause,
  Play,
  ShieldCheck,
} from 'lucide-react';
import type { HomepageSection, HeroSlide } from '@/types/database';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { mockHomepageSections, DEFAULT_HERO_SLIDES } from '@/lib/mock-data';
import LotusIcon from '@/components/ui/LotusIcon';

export interface HeroSectionProps {
  section?: HomepageSection | null;
  data?: HomepageSection | null;
}

const defaultHero = mockHomepageSections.find((s) => s.section_key === 'hero');

export function HeroSection({ section, data }: HeroSectionProps) {
  const { isMarathi } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const current = section || data || defaultHero;

  const cfg = (current?.config as Record<string, unknown>) || {};

  // Resolve slides dynamically from admin config, falling back to verified default slides
  const configSlides =
    Array.isArray(cfg.slides) && cfg.slides.length > 0
      ? (cfg.slides as HeroSlide[])
      : null;

  const baseSlides: HeroSlide[] = configSlides && configSlides.length > 0 ? configSlides : DEFAULT_HERO_SLIDES;

  // If root current.image_url is set and differs from slide 0, sync slide 0's image
  const primaryBannerUrl =
    current?.image_url && !current.image_url.includes('placeholder-hero')
      ? current.image_url
      : null;

  const slides: HeroSlide[] = baseSlides.map((s, idx) => {
    if (idx === 0 && primaryBannerUrl && primaryBannerUrl !== s.image) {
      return { ...s, image: primaryBannerUrl, mobileImage: primaryBannerUrl };
    }
    return s;
  });

  const autoplayEnabled = cfg.autoplay !== false;
  const rawInterval = typeof cfg.autoplayInterval === 'number' ? cfg.autoplayInterval : 7;
  const autoplayInterval = Math.max(rawInterval, 3) * 1000;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalSlides = slides.length;
  const activeSlide = slides[currentIndex];

  const handleNext = useCallback(() => {
    setDirection('next');
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const handlePrev = useCallback(() => {
    setDirection('prev');
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const handleGoTo = (index: number) => {
    setDirection(index > currentIndex ? 'next' : 'prev');
    setCurrentIndex(index);
  };

  // Autoplay timer, pauses on hover, when document is hidden, or if disabled in admin
  useEffect(() => {
    if (!isPlaying || isHovered || !autoplayEnabled) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      handleNext();
    }, autoplayInterval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isHovered, autoplayEnabled, autoplayInterval, handleNext]);

  // Pause when browser tab is not visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPlaying(false);
      } else {
        setIsPlaying(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      handlePrev();
    }
  };

  const handleScrollDown = () => {
    window.scrollTo({
      top: window.innerHeight,
      behavior: 'smooth',
    });
  };

  const cinematicEase = [0.16, 1, 0.3, 1];

  return (
    <section
      role="region"
      data-slide={currentIndex + 1}
      aria-roledescription="carousel"
      aria-label={isMarathi ? 'मुख्य दालन' : 'Featured Campaign Hero Carousel'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative w-full overflow-hidden bg-charcoal-950 select-none focus:outline-none pt-16 sm:pt-[72px] lg:pt-0 lg:h-[min(100svh,880px)] lg:min-h-[620px]"
    >
      {/* ============================================================ */}
      {/* 1. RESPONSIVE IMAGE STAGE (Edge-to-edge, zero side margins)  */}
      {/* ============================================================ */}
      <div className="hero-photo relative w-full aspect-[4/3] lg:aspect-auto lg:absolute lg:inset-0 lg:h-full overflow-hidden bg-charcoal-950">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={activeSlide.id}
            custom={direction}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden"
          >
            {/* Full-bleed edge-to-edge photo with face-safe focal anchoring */}
            <img
              src={activeSlide.image}
              alt={isMarathi ? activeSlide.title_mr : activeSlide.title_en}
              style={{
                objectPosition: activeSlide.focalPointDesktop || 'center 22%',
              }}
              className="w-full h-full object-cover"
              loading="eager"
              decoding="async"
              onError={(e) => {
                e.currentTarget.src = '/images/curated/hero/01-pm-modi-welcome-hd.jpg';
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Top subtle vignette on desktop so transparent navbar text is crisp */}
        <div className="hidden lg:block absolute top-0 inset-x-0 h-36 bg-gradient-to-b from-charcoal-950/85 via-charcoal-950/35 to-transparent pointer-events-none z-10" />

        {/* Bottom gradient fade: soft blend into mobile content area, strong legibility on desktop */}
        <div className="absolute bottom-0 inset-x-0 h-20 lg:h-[58%] bg-gradient-to-t from-charcoal-950 via-charcoal-950/65 lg:via-charcoal-950/60 to-transparent pointer-events-none z-10" />
      </div>

      {/* Subtle warm saffron and green atmospheric glow on desktop edges */}
      <div className="hidden lg:block absolute -bottom-24 -left-24 w-96 h-96 bg-saffron-500/15 rounded-full blur-3xl pointer-events-none z-10" />
      <div className="hidden lg:block absolute -top-24 -right-24 w-96 h-96 bg-green-600/10 rounded-full blur-3xl pointer-events-none z-10" />

      {/* ============================================================ */}
      {/* 2. HERO CONTENT (Below image on mobile/tablet; overlay on lg+)*/}
      {/* ============================================================ */}
      <div className="relative z-20 bg-charcoal-950 lg:bg-transparent lg:absolute lg:inset-0 lg:flex lg:flex-col lg:justify-end pt-4 pb-10 sm:pt-6 sm:pb-12 lg:pt-0 lg:pb-20 lg:pointer-events-none">
        <div className="container-xl w-full lg:pointer-events-auto">
          <div className="max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.55, ease: cinematicEase }}
                className="flex flex-col items-start"
              >
                {/* Official Mandate Tagline Badge with BJP Lotus */}
                <div className="mb-3 sm:mb-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-sm font-semibold tracking-wide bg-charcoal-900/85 text-saffron-300 border border-saffron-400/50 border-r-green-400/70 backdrop-blur-md shadow-md">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white p-0.5 flex items-center justify-center flex-shrink-0 shadow-xs">
                      <LotusIcon variant="bjp" className="w-full h-full" />
                    </span>
                    <span className="leading-snug">{isMarathi ? activeSlide.badge_mr : activeSlide.badge_en}</span>
                  </span>
                </div>

                {/* Main Headline */}
                {activeSlide.hasBakedHeadline ? (
                  <div className="mb-2">
                    <p className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight drop-shadow-md">
                      {isMarathi ? 'संजय (बाळा) विश्वनाथराव भेगडे' : 'Sanjay (Bala) Vishwanathrao Bhegade'}
                    </p>
                    <p className="text-saffron-400 font-semibold text-sm sm:text-base tracking-wide flex items-center gap-2 mt-0.5">
                      <ShieldCheck className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span>{isMarathi ? 'माजी राज्यमंत्री, महाराष्ट्र शासन' : 'Former Minister of State, Maharashtra'}</span>
                    </p>
                  </div>
                ) : (
                  <h1 className="font-heading font-bold text-2xl sm:text-4xl md:text-[42px] lg:text-5xl text-white tracking-tight mb-2 leading-tight drop-shadow-md">
                    {isMarathi ? activeSlide.title_mr : activeSlide.title_en}
                  </h1>
                )}

                {/* Subtitle / Narrative Line */}
                <p className="text-warmWhite-100/90 text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed mb-5 sm:mb-6 font-light drop-shadow-sm">
                  {isMarathi ? activeSlide.subtitle_mr : activeSlide.subtitle_en}
                </p>

                {/* Interactive CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full sm:w-auto">
                  <Link
                    to={activeSlide.cta1.url}
                    className="inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base text-white bg-saffron-500 hover:bg-saffron-600 shadow-lg shadow-saffron-950/60 hover:shadow-saffron-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer group"
                  >
                    <span>{isMarathi ? activeSlide.cta1.label_mr : activeSlide.cta1.label_en}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>

                  {activeSlide.cta2 && (
                    <Link
                      to={activeSlide.cta2.url}
                      className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base text-white bg-green-500/90 hover:bg-green-600 border border-green-400/60 shadow-lg shadow-green-950/40 backdrop-blur-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
                    >
                      <span>{isMarathi ? activeSlide.cta2.label_mr : activeSlide.cta2.label_en}</span>
                    </Link>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Mobile & Tablet Carousel Controls (cleanly below CTAs, zero overlap) */}
          <div className="mt-6 pt-4 border-t border-white/10 flex lg:hidden items-center justify-between gap-3">
            <div className="flex items-center text-xs font-mono font-bold tracking-widest text-white/80 bg-charcoal-900/80 border border-white/15 px-3 py-1.5 rounded-full">
              <span className="text-saffron-400">0{currentIndex + 1}</span>
              <span className="mx-1.5 text-white/40">/</span>
              <span>0{totalSlides}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-charcoal-900/80 border border-white/15 px-2.5 py-1.5 rounded-full">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => handleGoTo(idx)}
                  className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500 ${
                    idx === currentIndex ? 'w-6 bg-saffron-500' : 'w-2 bg-white/40 hover:bg-white/80'
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === currentIndex ? 'true' : 'false'}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                className="w-8 h-8 rounded-full bg-charcoal-900/80 hover:bg-saffron-500 border border-white/20 text-white flex items-center justify-center transition-colors"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="w-8 h-8 rounded-full bg-charcoal-900/80 hover:bg-saffron-500 border border-white/20 text-white flex items-center justify-center transition-colors"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-8 h-8 rounded-full bg-charcoal-900/80 hover:bg-charcoal-800 border border-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
                aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. DESKTOP CAROUSEL CONTROLS (Lower-right corner on lg+)     */}
      {/* ============================================================ */}
      <div className="hidden lg:flex absolute bottom-10 right-10 z-30 items-center gap-3">
        <div className="flex items-center text-xs font-mono font-bold tracking-widest text-white/80 bg-charcoal-900/70 border border-white/20 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm">
          <span className="text-saffron-400">0{currentIndex + 1}</span>
          <span className="mx-1.5 text-white/40">/</span>
          <span>0{totalSlides}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-charcoal-900/70 border border-white/20 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow-sm">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => handleGoTo(idx)}
              className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500 ${
                idx === currentIndex
                  ? 'w-7 bg-saffron-500'
                  : 'w-2 bg-white/40 hover:bg-white/80'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === currentIndex ? 'true' : 'false'}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="w-9 h-9 rounded-full bg-charcoal-900/70 hover:bg-saffron-500 border border-white/20 hover:border-saffron-400 text-white flex items-center justify-center backdrop-blur-md transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="w-9 h-9 rounded-full bg-charcoal-900/70 hover:bg-saffron-500 border border-white/20 hover:border-saffron-400 text-white flex items-center justify-center backdrop-blur-md transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="w-9 h-9 rounded-full bg-charcoal-900/70 hover:bg-charcoal-800 border border-white/20 text-white/80 hover:text-white flex items-center justify-center backdrop-blur-md transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500"
            aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. DESKTOP SCROLL DOWN BUTTON                                */}
      {/* ============================================================ */}
      <motion.button
        type="button"
        onClick={handleScrollDown}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="hidden lg:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex-col items-center gap-1 text-white/70 hover:text-white transition-colors cursor-pointer group"
        aria-label="Scroll down to content"
      >
        <span className="text-[10px] uppercase tracking-widest font-semibold group-hover:text-saffron-400 transition-colors drop-shadow-sm">
          {isMarathi ? 'खाली स्क्रोल करा' : 'Scroll Down'}
        </span>
        <motion.div
          animate={shouldReduceMotion ? {} : { y: [0, 4, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="w-4 h-4 text-saffron-400" />
        </motion.div>
      </motion.button>

      {/* ============================================================ */}
      {/* 5. BJP ORANGE & GREEN ACCENT LINE AT HERO BOTTOM             */}
      {/* ============================================================ */}
      <div className="absolute bottom-0 inset-x-0 h-1.5 flex z-30 pointer-events-none">
        <div className="w-1/2 bg-saffron-500" />
        <div className="w-1/2 bg-green-500" />
      </div>
    </section>
  );
}

export default HeroSection;
