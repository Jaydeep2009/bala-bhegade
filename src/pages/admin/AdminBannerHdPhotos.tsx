import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Upload,
  Trash2,
  Plus,
  Filter,
  Image as ImageIcon,
  X,
  Check,
  Sparkles,
  ExternalLink,
  Download,
  Loader2,
} from 'lucide-react';
import {
  getBannerHdPhotosData,
  addBannerHdPhotoItem,
  deleteBannerHdPhotoItem,
  type BannerHdPhotosData,
  type BannerHdPhotoItem,
} from '@/lib/api';
import { DEFAULT_BANNER_HD_PHOTOS_DATA } from '@/lib/pageDataDefaults';
import { downloadGalleryImage } from '@/lib/downloadImage';
import { translateText } from '@/lib/translation';
import ImageUpload from '@/components/ui/ImageUpload';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

const CATEGORY_TABS = [
  { id: 'all', label: 'All Photos' },
  { id: 'banner', label: 'Banner Portraits' },
  { id: 'leadership', label: 'Leadership & Office' },
  { id: 'event', label: 'Public Events' },
] as const;

export const AdminBannerHdPhotos: React.FC = () => {
  const [data, setData] = useState<BannerHdPhotosData>(DEFAULT_BANNER_HD_PHOTOS_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<BannerHdPhotoItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  // Add photo form state
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newTitleMr, setNewTitleMr] = useState('');
  const [newCategory, setNewCategory] = useState<'banner' | 'leadership' | 'event' | 'portrait'>('banner');
  const [newWidth, setNewWidth] = useState<number | undefined>(undefined);
  const [newHeight, setNewHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    getBannerHdPhotosData().then((res) => {
      if (res) {
        setData(res);
      }
      setIsLoading(false);
    });
  }, []);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Detect uploaded/pasted image natural dimensions cleanly
  useEffect(() => {
    if (!newImageUrl) {
      setNewWidth(undefined);
      setNewHeight(undefined);
      return;
    }
    const img = new Image();
    img.onload = () => {
      setNewWidth(img.naturalWidth || undefined);
      setNewHeight(img.naturalHeight || undefined);
    };
    img.src = newImageUrl;
  }, [newImageUrl]);

  const handleAutoTranslateTitle = async () => {
    if (!newTitleEn.trim()) return;
    setIsTranslating(true);
    try {
      const translated = await translateText(newTitleEn.trim(), 'mr');
      if (translated) {
        setNewTitleMr(translated);
      }
    } finally {
      setIsTranslating(false);
    }
  };

  const resetAddForm = () => {
    setNewImageUrl('');
    setNewTitleEn('');
    setNewTitleMr('');
    setNewCategory('banner');
    setNewWidth(undefined);
    setNewHeight(undefined);
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImageUrl.trim()) {
      showNotification('Please upload a photo or provide an image URL.');
      return;
    }

    setIsSaving(true);
    const maxExistingNum = data.items.reduce((max, item) => {
      const m = item.title_en?.match(/Banner HD Photo\s+(\d+)/i);
      return m ? Math.max(max, Number(m[1])) : max;
    }, data.items.length);
    const titleEn = newTitleEn.trim() || `Banner HD Photo ${maxExistingNum + 1}`;
    const titleMr = newTitleMr.trim() || titleEn;

    const newItem: BannerHdPhotoItem = {
      id: `bhd-${Date.now()}`,
      title_en: titleEn,
      title_mr: titleMr,
      category: newCategory,
      image_url: newImageUrl.trim(),
      thumbnail_url: newImageUrl.trim(),
      width: newWidth,
      height: newHeight,
      created_at: new Date().toISOString(),
    };

    const { item: savedItem, error } = await addBannerHdPhotoItem(newItem);
    setIsSaving(false);

    if (error) {
      showNotification(error);
      return;
    }

    setData((prev) => ({
      ...prev,
      items: [savedItem || newItem, ...prev.items],
    }));
    setShowAddModal(false);
    resetAddForm();
    showNotification('Banner HD photo saved to database.');
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    setIsSaving(true);
    const { error } = await deleteBannerHdPhotoItem(itemToDelete.id);
    setIsSaving(false);

    if (error) {
      showNotification(error);
      return;
    }

    setData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemToDelete.id),
    }));
    setItemToDelete(null);
    showNotification('Banner HD photo deleted from database.');
  };

  const items = data.items || [];
  const filteredItems =
    selectedCategory === 'all'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <Helmet>
        <title>Manage Banner HD Photos | Admin Bala Bhegade</title>
      </Helmet>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-5">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-charcoal-900 flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-saffron-600" />
            Banner HD Photos Manager
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Add new high-resolution banner portraits or delete existing photos from the public Banner HD Photos section.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <Link
            to="/banner-hd-photos"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Public Page</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Banner Photo</span>
          </button>
        </div>
      </div>

      {/* Toast */}
      {toastMessage && (
        <div className="p-3.5 rounded-lg bg-emerald-800 text-white text-xs sm:text-sm font-medium flex items-center gap-2 animate-fade-in shadow-md">
          <Check className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filter & Summary Bar */}
      <div className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-charcoal-500 flex items-center gap-1 pl-1">
            <Filter className="w-3.5 h-3.5" />
            Category:
          </span>
          {CATEGORY_TABS.map((cat) => {
            const count =
              cat.id === 'all'
                ? items.length
                : items.filter((i) => i.category === cat.id).length;
            const active = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-saffron-500 text-white shadow-xs'
                    : 'bg-charcoal-100 text-charcoal-700 hover:bg-charcoal-200'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="text-xs font-semibold text-charcoal-600 whitespace-nowrap">
          Total: {items.length} HD Photos
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="py-20 text-center text-charcoal-500 flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-saffron-500" />
          <span>Loading Banner HD Photos...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="admin-card py-16 text-center">
          <ImageIcon className="w-12 h-12 text-charcoal-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-charcoal-700 mb-4">
            No Banner HD Photos found in this category.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="btn-primary inline-flex items-center gap-2 text-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Add First Banner Photo</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="admin-card overflow-hidden flex flex-col justify-between group border border-charcoal-200 bg-white"
            >
              {/* Uncropped thumbnail preview */}
              <div className="relative aspect-[3/4] bg-charcoal-50 overflow-hidden flex items-center justify-center p-2">
                <img
                  src={item.thumbnail_url || item.image_url}
                  alt={item.title_en}
                  loading="lazy"
                  className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                />

                <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-charcoal-900/80 text-white capitalize">
                    {item.category}
                  </span>
                  {item.width && item.height && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-saffron-500 text-white">
                      {item.width}×{item.height}
                    </span>
                  )}
                </div>
              </div>

              {/* Details & Actions */}
              <div className="p-3.5 flex-1 flex flex-col justify-between border-t border-charcoal-100">
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-charcoal-900 line-clamp-2">
                    {item.title_en}
                  </p>
                  <p className="text-xs text-charcoal-500 font-marathi line-clamp-1">
                    {item.title_mr}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-charcoal-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => downloadGalleryImage(item.image_url, item.title_en || item.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-charcoal-700 bg-charcoal-100 hover:bg-charcoal-200 transition-colors cursor-pointer"
                    title="Download HD file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                    title="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Photo Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-charcoal-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            setShowAddModal(false);
            resetAddForm();
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-charcoal-200 max-w-lg w-full p-6 space-y-5 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
              <h2 className="text-lg font-heading font-semibold text-charcoal-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-saffron-600" />
                Add Banner HD Photo
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  resetAddForm();
                }}
                className="p-1.5 rounded-lg text-charcoal-400 hover:text-charcoal-700 hover:bg-charcoal-100 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <ImageUpload
                label="Upload Banner Photo *"
                value={newImageUrl}
                onChange={setNewImageUrl}
                maxSizeMB={20}
                helperText="PNG, JPG, WEBP up to 20MB (kept uncropped in Banner HD section)"
              />

              <div>
                <label className="admin-label" htmlFor="bhd-image-url">
                  Or Image URL / Path
                </label>
                <input
                  id="bhd-image-url"
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://... or /images/banner-hd/..."
                  className="admin-input text-sm"
                />
                {newWidth && newHeight && (
                  <p className="text-xs text-emerald-700 mt-1 font-medium">
                    Detected resolution: {newWidth} × {newHeight} px
                  </p>
                )}
              </div>

              <div>
                <label className="admin-label" htmlFor="bhd-category">
                  Category
                </label>
                <select
                  id="bhd-category"
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(
                      e.target.value as 'banner' | 'leadership' | 'event' | 'portrait'
                    )
                  }
                  className="admin-input text-sm"
                >
                  <option value="banner">Banner Portrait</option>
                  <option value="leadership">Leadership & Office</option>
                  <option value="event">Public Event</option>
                  <option value="portrait">Formal Portrait</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="admin-label mb-0" htmlFor="bhd-title-en">
                    Title (English)
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoTranslateTitle}
                    disabled={!newTitleEn.trim() || isTranslating}
                    className="text-xs font-semibold text-saffron-600 hover:text-saffron-700 disabled:opacity-40 cursor-pointer"
                  >
                    {isTranslating ? 'Translating...' : 'Auto-translate to Marathi'}
                  </button>
                </div>
                <input
                  id="bhd-title-en"
                  type="text"
                  value={newTitleEn}
                  onChange={(e) => setNewTitleEn(e.target.value)}
                  placeholder="e.g., Official Banner Portrait (White Kurta)"
                  className="admin-input text-sm"
                />
              </div>

              <div>
                <label className="admin-label" htmlFor="bhd-title-mr">
                  Title (Marathi)
                </label>
                <input
                  id="bhd-title-mr"
                  type="text"
                  value={newTitleMr}
                  onChange={(e) => setNewTitleMr(e.target.value)}
                  placeholder="उदा. अधिकृत बॅनर छायाचित्र (शुभ्र कुर्ता)"
                  className="admin-input text-sm font-marathi"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-charcoal-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetAddForm();
                  }}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newImageUrl.trim() || isSaving}
                  className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save & Publish Photo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={isSaving}
        variant="danger"
        title="Delete Banner HD Photo"
        message={
          itemToDelete
            ? `Are you sure you want to delete "${itemToDelete.title_en}" from Banner HD Photos? This will immediately remove it from the public website.`
            : ''
        }
        confirmText="Delete Photo"
      />
    </div>
  );
};

export default AdminBannerHdPhotos;
