import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  Download,
  Expand,
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getBannerHdPhotosData, type BannerHdPhotosData, type BannerHdPhotoItem } from '@/lib/api';
import { DEFAULT_BANNER_HD_PHOTOS_DATA } from '@/lib/pageDataDefaults';
import { downloadGalleryImage } from '@/lib/downloadImage';
import LotusIcon from '@/components/ui/LotusIcon';

const CATEGORY_OPTIONS = [
  { id: 'all', en: 'All Photos', mr: 'सर्व फोटो' },
  { id: 'banner', en: 'Banner Portraits', mr: 'बॅनर पोर्ट्रेट्स' },
  { id: 'leadership', en: 'Leadership & Office', mr: 'नेतृत्व व कार्यालय' },
  { id: 'event', en: 'Public Events', mr: 'सार्वजनिक कार्यक्रम' },
] as const;

export function BannerHdPhotosPage() {
  const { isMarathi } = useLanguage();
  const [data, setData] = useState<BannerHdPhotosData>(DEFAULT_BANNER_HD_PHOTOS_DATA);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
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

  const allItems = data.items || [];
  const filteredItems =
    selectedCategory === 'all'
      ? allItems
      : allItems.filter((item) => item.category === selectedCategory);

  const handleDownload = async (item: BannerHdPhotoItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setDownloadingId(item.id);
    try {
      await downloadGalleryImage(item.image_url, item.title_en || item.id);
      setDownloadedId(item.id);
      setTimeout(() => setDownloadedId((cur) => (cur === item.id ? null : cur)), 2000);
    } finally {
      setDownloadingId((cur) => (cur === item.id ? null : cur));
    }
  };

  const openLightbox = (idx: number) => setLightboxIndex(idx);
  const closeLightbox = () => setLightboxIndex(null);

  const handleNext = useCallback(() => {
    if (lightboxIndex === null || filteredItems.length === 0) return;
    setLightboxIndex((lightboxIndex + 1) % filteredItems.length);
  }, [lightboxIndex, filteredItems.length]);

  const handlePrev = useCallback(() => {
    if (lightboxIndex === null || filteredItems.length === 0) return;
    setLightboxIndex((lightboxIndex - 1 + filteredItems.length) % filteredItems.length);
  }, [lightboxIndex, filteredItems.length]);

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

  const activeLightboxItem = lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

  return (
    <div className="min-h-screen bg-warm-50 pb-24">
      <Helmet>
        <title>
          {isMarathi ? `${data.title_mr} | बाळा भेगडे` : `${data.title_en} | Bala Bhegade`}
        </title>
        <meta
          name="description"
          content={isMarathi ? data.subtitle_mr : data.subtitle_en}
        />
      </Helmet>

      {/* Hero Header */}
      <section className="relative bg-white border-b border-charcoal-200/80 pt-12 pb-10 sm:pt-16 sm:pb-14 overflow-hidden">
        <div className="absolute -top-20 right-10 w-80 h-80 bg-saffron-100/50 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-20 left-10 w-72 h-72 bg-green-100/40 rounded-full blur-[110px] pointer-events-none" />
        <div className="container-xl relative z-10 text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-200 text-xs font-bold uppercase tracking-wider mb-4">
            <LotusIcon variant="bjp" className="w-4 h-4" />
            {isMarathi ? 'प्रिंट व बॅनर मीडिया कक्ष' : 'Official Print & Banner Media Kit'}
          </span>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-charcoal-950 tracking-tight mb-4">
            {isMarathi ? data.title_mr : data.title_en}
          </h1>

          <p className="text-sm sm:text-base text-charcoal-600 leading-relaxed mb-6">
            {isMarathi ? data.subtitle_mr : data.subtitle_en}
          </p>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {CATEGORY_OPTIONS.map((cat) => {
              const count =
                cat.id === 'all'
                  ? allItems.length
                  : allItems.filter((item) => item.category === cat.id).length;
              if (cat.id !== 'all' && count === 0) return null;
              const active = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setLightboxIndex(null);
                  }}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-saffron-500 to-green-500 text-white shadow-md'
                      : 'bg-charcoal-100 text-charcoal-700 hover:bg-green-50 hover:text-green-700'
                  }`}
                >
                  {isMarathi ? cat.mr : cat.en} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grid Section */}
      <section className="container-xl pt-10 sm:pt-14">
        {filteredItems.length === 0 ? (
          <div className="text-center py-20 rounded-2xl border border-dashed border-charcoal-200 bg-white">
            <ImageIcon className="w-12 h-12 text-charcoal-300 mx-auto mb-3" />
            <p className="text-charcoal-600 font-medium">
              {isMarathi
                ? 'या विभागात कोणतेही फोटो उपलब्ध नाहीत.'
                : 'No Banner HD photos found in this category.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map((item, idx) => {
              const title = isMarathi ? item.title_mr : item.title_en;
              const isDownloading = downloadingId === item.id;
              const wasDownloaded = downloadedId === item.id;

              return (
                <div
                  key={item.id}
                  className="group rounded-2xl bg-white border border-charcoal-200/90 shadow-xs hover:shadow-xl hover:border-saffron-300 transition-all duration-300 flex flex-col overflow-hidden"
                >
                  {/* Uncropped container for all orientations */}
                  <div
                    onClick={() => openLightbox(idx)}
                    className="relative aspect-[3/4] w-full bg-gradient-to-b from-charcoal-50 to-warm-50 overflow-hidden cursor-pointer flex items-center justify-center p-2.5"
                  >
                    <img
                      src={item.thumbnail_url || item.image_url}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />

                    {/* Resolution badge */}
                    {item.width && item.height ? (
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-charcoal-950/80 text-white backdrop-blur-sm">
                        {item.width}×{item.height} HD
                      </span>
                    ) : (
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-saffron-600 text-white">
                        HD Banner
                      </span>
                    )}

                    {/* Expand icon */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLightbox(idx);
                      }}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 text-charcoal-800 shadow-sm flex items-center justify-center hover:bg-saffron-500 hover:text-white transition-colors"
                      aria-label={isMarathi ? 'मोठा फोटो पहा' : 'View full size'}
                      title={isMarathi ? 'मोठा फोटो पहा' : 'View full size'}
                    >
                      <Expand className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Card details & Download button */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-charcoal-100">
                    <div>
                      <h2 className="text-sm font-semibold text-charcoal-900 line-clamp-2 leading-snug">
                        {title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleDownload(item, e)}
                      disabled={isDownloading}
                      className={`w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-70 ${
                        wasDownloaded
                          ? 'bg-emerald-600 text-white'
                          : 'bg-saffron-500 hover:bg-saffron-600 text-white'
                      }`}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : wasDownloaded ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>
                        {isDownloading
                          ? isMarathi
                            ? 'डाउनलोड होत आहे...'
                            : 'Downloading...'
                          : wasDownloaded
                            ? isMarathi
                              ? 'डाउनलोड पूर्ण'
                              : 'Downloaded'
                            : isMarathi
                              ? 'एचडी फोटो डाउनलोड करा'
                              : 'Download HD'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {activeLightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-charcoal-950/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-fade-in"
          onClick={closeLightbox}
        >
          <div
            className="flex items-center justify-between text-white pb-2 max-w-6xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm font-medium text-charcoal-300 flex items-center gap-2.5">
              <span>
                {(lightboxIndex ?? 0) + 1} / {filteredItems.length}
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-saffron-500 hover:bg-saffron-600 text-white text-xs sm:text-sm font-semibold transition-colors shadow-lg cursor-pointer"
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

          <div className="relative flex-1 flex items-center justify-center max-w-5xl w-full mx-auto min-h-0 my-2">
            {filteredItems.length > 1 && (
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

            {filteredItems.length > 1 && (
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
    </div>
  );
}

export default BannerHdPhotosPage;
