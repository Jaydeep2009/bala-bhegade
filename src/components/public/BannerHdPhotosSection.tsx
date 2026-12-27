import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Download,
  Expand,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getBannerHdPhotosData, type BannerHdPhotosData, type BannerHdPhotoItem } from '@/lib/api';
import { DEFAULT_BANNER_HD_PHOTOS_DATA } from '@/lib/pageDataDefaults';
import { downloadGalleryImage } from '@/lib/downloadImage';
import SectionHeading from '@/components/ui/SectionHeading';
import LotusIcon from '@/components/ui/LotusIcon';

export function BannerHdPhotosSection() {
  const { isMarathi } = useLanguage();
  const [data, setData] = useState<BannerHdPhotosData>(DEFAULT_BANNER_HD_PHOTOS_DATA);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    getBannerHdPhotosData().then((res) => {
      if (mounted && res) {
        setData(res);
      }
    });

    const handleUpdated = (e: Event) => {
      const custom = e as CustomEvent<BannerHdPhotosData>;
      if (custom.detail && Array.isArray(custom.detail.items)) {
        setData(custom.detail);
      }
    };
    window.addEventListener('bb-banner-hd-updated', handleUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('bb-banner-hd-updated', handleUpdated);
    };
  }, []);

  const items = data.items || [];
  const previewItems = items.slice(0, 8);

  const handleDownload = async (item: BannerHdPhotoItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setDownloadingId(item.id);
    try {
      await downloadGalleryImage(item.image_url, item.title_en || item.id);
    } finally {
      setTimeout(() => setDownloadingId((cur) => (cur === item.id ? null : cur)), 500);
    }
  };

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const handleNext = useCallback(() => {
    if (lightboxIndex === null || previewItems.length === 0) return;
    setLightboxIndex((lightboxIndex + 1) % previewItems.length);
  }, [lightboxIndex, previewItems.length]);

  const handlePrev = useCallback(() => {
    if (lightboxIndex === null || previewItems.length === 0) return;
    setLightboxIndex((lightboxIndex - 1 + previewItems.length) % previewItems.length);
  }, [lightboxIndex, previewItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, handleNext, handlePrev]);

  const activeLightboxItem = lightboxIndex !== null ? previewItems[lightboxIndex] : null;

  return (
    <section
      id="banner-hd-photos"
      className="py-20 lg:py-28 bg-white text-charcoal-900 border-b border-charcoal-200/80 relative overflow-hidden"
    >
      {/* Subtle saffron glow backdrop */}
      <div className="absolute -top-24 right-0 w-[480px] h-[480px] bg-saffron-100/40 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-amber-50/70 rounded-full blur-[120px] pointer-events-none" />

      <div className="container-xl relative z-10">
        <SectionHeading
          badge={isMarathi ? 'बॅनर एचडी फोटो' : 'Banner HD Photos'}
          title={isMarathi ? data.title_mr : data.title_en}
          subtitle={isMarathi ? data.subtitle_mr : data.subtitle_en}
          align="center"
        />

        {/* Quick stats & print-ready callout */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10 -mt-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-saffron-50 text-saffron-800 border border-saffron-200 text-xs sm:text-sm font-semibold">
            <LotusIcon variant="bjp" className="w-4 h-4 flex-shrink-0" />
            {isMarathi
              ? `${items.length} अल्ट्रा-एचडी बॅनर फोटो उपलब्ध`
              : `${items.length} Ultra-HD Photos Available`}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-200 text-xs sm:text-sm font-semibold">
            <Download className="w-4 h-4 text-green-600" />
            {isMarathi ? 'फ्लेक्स, बॅनर व पोस्टरसाठी मोफत डाउनलोड' : 'Free One-Click Full Resolution Download'}
          </span>
        </div>

        {previewItems.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border border-dashed border-charcoal-200 bg-charcoal-50/60">
            <ImageIcon className="w-10 h-10 text-charcoal-400 mx-auto mb-3" />
            <p className="text-sm text-charcoal-600 font-medium">
              {isMarathi
                ? 'सध्या कोणतेही बॅनर एचडी फोटो उपलब्ध नाहीत.'
                : 'No Banner HD Photos are currently listed.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6 mb-12">
            {previewItems.map((item, index) => {
              const title = isMarathi ? item.title_mr : item.title_en;
              const isDownloading = downloadingId === item.id;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.3) }}
                  className={`group rounded-2xl bg-white border border-charcoal-200/90 border-t-2 ${
                    index % 2 === 1
                      ? 'border-t-green-500 hover:border-green-400'
                      : 'border-t-saffron-500 hover:border-saffron-400'
                  } shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden`}
                >
                  {/* Uncropped image frame for both portrait and landscape HD assets */}
                  <div
                    onClick={() => openLightbox(index)}
                    className="relative aspect-[3/4] w-full bg-gradient-to-b from-charcoal-50 to-warm-50 overflow-hidden cursor-pointer flex items-center justify-center p-2"
                  >
                    <img
                      src={item.thumbnail_url || item.image_url}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />

                    {/* Resolution badge */}
                    {item.width && item.height ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-charcoal-950/75 text-white backdrop-blur-sm">
                        {item.width}×{item.height} HD
                      </span>
                    ) : (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-saffron-600/90 text-white backdrop-blur-sm">
                        HD
                      </span>
                    )}

                    {/* Expand icon */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLightbox(index);
                      }}
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 text-charcoal-800 shadow-sm flex items-center justify-center hover:bg-saffron-500 hover:text-white transition-colors"
                      aria-label={isMarathi ? 'मोठा फोटो पहा' : 'Preview full photo'}
                      title={isMarathi ? 'मोठा फोटो पहा' : 'Preview full photo'}
                    >
                      <Expand className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Card Footer: Title + Always-accessible Download HD button */}
                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3 bg-white border-t border-charcoal-100">
                    <h3 className="text-xs sm:text-sm font-semibold text-charcoal-900 line-clamp-2 leading-snug">
                      {title}
                    </h3>

                    <button
                      type="button"
                      onClick={(e) => handleDownload(item, e)}
                      disabled={isDownloading}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-saffron-500 hover:bg-saffron-600 active:scale-[0.99] text-white shadow-xs transition-all cursor-pointer disabled:opacity-70"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isDownloading
                          ? isMarathi
                            ? 'डाउनलोड होत आहे...'
                            : 'Downloading...'
                          : isMarathi
                            ? 'एचडी डाउनलोड करा'
                            : 'Download HD'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* View All CTA */}
        <div className="text-center">
          <Link
            to="/banner-hd-photos"
            className="btn-green px-8 py-3.5 rounded-xl font-bold inline-flex items-center gap-2.5 shadow-lg shadow-green-700/20 group"
          >
            <ImageIcon className="w-4 h-4" />
            <span>
              {isMarathi
                ? `सर्व ${items.length} बॅनर एचडी फोटो पहा व डाउनलोड करा`
                : `View & Download All ${items.length} Banner HD Photos`}
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>

      {/* Lightbox Viewer */}
      {activeLightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-charcoal-950/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-fade-in"
          onClick={closeLightbox}
        >
          {/* Top toolbar */}
          <div
            className="flex items-center justify-between text-white pb-2 max-w-6xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm font-medium text-charcoal-300 flex items-center gap-2.5">
              <span>
                {(lightboxIndex ?? 0) + 1} / {previewItems.length}
              </span>
              {activeLightboxItem.width && activeLightboxItem.height && (
                <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-semibold text-saffron-300">
                  {activeLightboxItem.width} × {activeLightboxItem.height} px
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => handleDownload(activeLightboxItem)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-saffron-500 hover:bg-saffron-600 text-white text-xs sm:text-sm font-semibold transition-colors shadow-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isMarathi ? 'मूळ एचडी डाउनलोड करा' : 'Download Full HD'}</span>
              </button>
              <button
                type="button"
                onClick={closeLightbox}
                className="p-2 sm:p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Image display */}
          <div className="relative flex-1 flex items-center justify-center max-w-5xl w-full mx-auto min-h-0 my-2">
            {previewItems.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-0 sm:left-3 z-10 p-2.5 sm:p-3 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={activeLightboxItem.image_url}
              alt={isMarathi ? activeLightboxItem.title_mr : activeLightboxItem.title_en}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[76vh] max-w-full w-auto object-contain rounded-xl shadow-2xl border border-white/10"
            />

            {previewItems.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-0 sm:right-3 z-10 p-2.5 sm:p-3 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Caption */}
          <div
            className="text-center max-w-2xl mx-auto pt-2 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm sm:text-base font-semibold">
              {isMarathi ? activeLightboxItem.title_mr : activeLightboxItem.title_en}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default BannerHdPhotosSection;
