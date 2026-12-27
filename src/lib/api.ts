/**
 * Data API layer - reads & persists site content using Cloudflare D1 (/api/cms/* and /api/banner-hd-photos)
 * and Cloudflare KV (/api/banner-media), with graceful localStorage/default fallback for pure local preview.
 */

import { fetchCmsDoc, saveCmsDoc } from '@/lib/cms';
import { getAdminAuthToken } from '@/lib/auth/AuthContext';
import {
  mockHomepageSections,
  mockNewsArticles,
  mockGalleryItems,
  mockEvents,
  mockSocialPosts,
  mockSiteSettings,
} from '@/lib/mock-data';
import type {
  HomepageSection,
  NewsArticle,
  GalleryItem,
  EventItem,
  SocialPost,
} from '@/types/database';
import {
  AboutPageData,
  AboutHeroData,
  AboutChapterItem,
  AboutValueItem,
  AboutMilestoneItem,
  AboutBottomCtaData,
  PublicWorkPageData,
  PublicWorkItem,
  ContactPageData,
  OfficeLocation,
  PrivacyPageData,
  PrivacySectionItem,
  BannerHdPhotosData,
  BannerHdPhotoItem,
  DEFAULT_ABOUT_PAGE_DATA,
  DEFAULT_PUBLIC_WORK_PAGE_DATA,
  DEFAULT_CONTACT_PAGE_DATA,
  DEFAULT_PRIVACY_PAGE_DATA,
  DEFAULT_BANNER_HD_PHOTOS_DATA,
} from '@/lib/pageDataDefaults';

export type {
  AboutPageData,
  AboutHeroData,
  AboutChapterItem,
  AboutValueItem,
  AboutMilestoneItem,
  AboutBottomCtaData,
  PublicWorkPageData,
  PublicWorkItem,
  ContactPageData,
  OfficeLocation,
  PrivacyPageData,
  PrivacySectionItem,
  BannerHdPhotosData,
  BannerHdPhotoItem,
};

const STORAGE_KEYS = {
  homepageSections: 'bb_cms_homepage_sections_v1',
  news: 'bb_cms_news_v1',
  gallery: 'bb_cms_gallery_v1',
  events: 'bb_cms_events_v1',
  social: 'bb_cms_social_v1',
  settingsPrefix: 'bb_cms_settings_',
  about: 'bb_page_data_about_v2',
  publicWork: 'bb_page_data_public_work_v2',
  contact: 'bb_page_data_contact_v1',
  privacy: 'bb_page_data_privacy_v1',
  bannerHdPhotos: 'bb_page_data_banner_hd_photos_v1',
};

export function isValidUuid(id?: string | null): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

// ============================================================
// Homepage Sections
// ============================================================

function ensureBannerHdSectionPresent(rows: HomepageSection[]): HomepageSection[] {
  const cloned = [...rows];
  if (!cloned.some((r) => r.section_key === 'banner_hd_photos')) {
    const defaultBannerSection = mockHomepageSections.find(
      (m) => m.section_key === 'banner_hd_photos'
    );
    if (defaultBannerSection) {
      const galleryIdx = cloned.findIndex((r) => r.section_key === 'gallery');
      const insertAt = galleryIdx >= 0 ? galleryIdx + 1 : cloned.length;
      cloned.splice(insertAt, 0, defaultBannerSection);
    }
  }
  return cloned.sort((a, b) => a.display_order - b.display_order);
}

export async function getAllHomepageSections(): Promise<HomepageSection[]> {
  const remote = await fetchCmsDoc<HomepageSection[]>(
    'homepage_sections',
    STORAGE_KEYS.homepageSections
  );
  if (remote && Array.isArray(remote) && remote.length > 0) {
    return ensureBannerHdSectionPresent(remote);
  }
  return [...mockHomepageSections].sort((a, b) => a.display_order - b.display_order);
}

export async function getHomepageSections(): Promise<HomepageSection[]> {
  const all = await getAllHomepageSections();
  return all.filter((s) => s.is_visible).sort((a, b) => a.display_order - b.display_order);
}

export async function saveAllHomepageSections(
  sections: HomepageSection[]
): Promise<{ error: string | null }> {
  const res = await saveCmsDoc<HomepageSection[]>(
    'homepage_sections',
    sections,
    STORAGE_KEYS.homepageSections
  );
  if (res.error) return res;

  // Keep about_intro photo synced with leader profile settings
  const aboutSec = sections.find((s) => s.section_key === 'about_intro');
  if (aboutSec?.image_url) {
    const prevProfile = await getSiteSettings('profile');
    await updateSiteSettings('profile', {
      ...(prevProfile || mockSiteSettings.profile),
      profile_image: aboutSec.image_url,
    });
  }
  return { error: null };
}

export async function updateHomepageSection(
  id: string,
  updates: Partial<HomepageSection>
): Promise<{ error: string | null }> {
  const current = await getAllHomepageSections();
  const next = current.map((sec) =>
    sec.id === id ? { ...sec, ...updates, updated_at: new Date().toISOString() } : sec
  );
  return saveAllHomepageSections(next);
}

// ============================================================
// News Articles
// ============================================================

export async function getAllNews(): Promise<NewsArticle[]> {
  const remote = await fetchCmsDoc<NewsArticle[]>('news_articles', STORAGE_KEYS.news);
  if (remote && Array.isArray(remote)) {
    return remote;
  }
  return mockNewsArticles;
}

export async function getPublishedNews(): Promise<NewsArticle[]> {
  const all = await getAllNews();
  return all
    .filter((a) => a.status === 'published')
    .sort((a, b) => {
      const da = new Date(a.published_at || a.created_at).getTime();
      const db = new Date(b.published_at || b.created_at).getTime();
      return db - da;
    });
}

export async function getNewsBySlug(slug: string): Promise<NewsArticle | null> {
  const all = await getAllNews();
  return all.find((a) => a.slug === slug) || null;
}

export async function getNewsById(id: string): Promise<NewsArticle | null> {
  const all = await getAllNews();
  return all.find((a) => a.id === id) || null;
}

export async function saveAllNewsArticles(
  articles: NewsArticle[]
): Promise<{ error: string | null }> {
  return saveCmsDoc<NewsArticle[]>('news_articles', articles, STORAGE_KEYS.news);
}

export async function createNewsArticle(
  article: Omit<NewsArticle, 'id' | 'created_at' | 'updated_at'>
): Promise<{ data: NewsArticle | null; error: string | null }> {
  const now = new Date().toISOString();
  const created: NewsArticle = {
    ...article,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  const current = await getAllNews();
  const { error } = await saveAllNewsArticles([created, ...current]);
  return { data: error ? null : created, error };
}

export async function updateNewsArticle(
  id: string,
  updates: Partial<NewsArticle>
): Promise<{ error: string | null }> {
  const current = await getAllNews();
  const now = new Date().toISOString();
  const next = current.map((item) =>
    item.id === id ? { ...item, ...updates, updated_at: now } : item
  );
  return saveAllNewsArticles(next);
}

export async function deleteNewsArticle(id: string): Promise<{ error: string | null }> {
  const current = await getAllNews();
  return saveAllNewsArticles(current.filter((item) => item.id !== id));
}

// ============================================================
// Gallery Items
// ============================================================

export async function getAllGalleryItems(): Promise<GalleryItem[]> {
  const remote = await fetchCmsDoc<GalleryItem[]>('gallery_items', STORAGE_KEYS.gallery);
  if (remote && Array.isArray(remote)) {
    return [...remote].sort((a, b) => a.display_order - b.display_order);
  }
  return [...mockGalleryItems].sort((a, b) => a.display_order - b.display_order);
}

export async function getVisibleGalleryItems(): Promise<GalleryItem[]> {
  const all = await getAllGalleryItems();
  return all.filter((g) => g.is_visible);
}

export async function saveAllGalleryItems(
  items: GalleryItem[]
): Promise<{ error: string | null }> {
  return saveCmsDoc<GalleryItem[]>('gallery_items', items, STORAGE_KEYS.gallery);
}

export async function createGalleryItem(
  item: Omit<GalleryItem, 'id' | 'created_at' | 'updated_at'>
): Promise<{ data: GalleryItem | null; error: string | null }> {
  const now = new Date().toISOString();
  const created: GalleryItem = {
    ...item,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  const current = await getAllGalleryItems();
  const { error } = await saveAllGalleryItems([created, ...current]);
  return { data: error ? null : created, error };
}

export async function updateGalleryItem(
  id: string,
  updates: Partial<GalleryItem>
): Promise<{ error: string | null }> {
  const current = await getAllGalleryItems();
  const now = new Date().toISOString();
  const next = current.map((item) =>
    item.id === id ? { ...item, ...updates, updated_at: now } : item
  );
  return saveAllGalleryItems(next);
}

export async function deleteGalleryItem(id: string): Promise<{ error: string | null }> {
  const current = await getAllGalleryItems();
  return saveAllGalleryItems(current.filter((item) => item.id !== id));
}

// ============================================================
// Events
// ============================================================

export async function getEvents(): Promise<EventItem[]> {
  const remote = await fetchCmsDoc<EventItem[]>('events', STORAGE_KEYS.events);
  if (remote && Array.isArray(remote)) {
    return remote;
  }
  return mockEvents;
}

export async function saveAllEvents(events: EventItem[]): Promise<{ error: string | null }> {
  return saveCmsDoc<EventItem[]>('events', events, STORAGE_KEYS.events);
}

export async function createEvent(
  event: Omit<EventItem, 'id' | 'created_at' | 'updated_at'>
): Promise<{ data: EventItem | null; error: string | null }> {
  const now = new Date().toISOString();
  const created: EventItem = {
    ...event,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  const current = await getEvents();
  const { error } = await saveAllEvents([created, ...current]);
  return { data: error ? null : created, error };
}

export async function updateEvent(
  id: string,
  updates: Partial<EventItem>
): Promise<{ error: string | null }> {
  const current = await getEvents();
  const now = new Date().toISOString();
  const next = current.map((item) =>
    item.id === id ? { ...item, ...updates, updated_at: now } : item
  );
  return saveAllEvents(next);
}

export async function deleteEvent(id: string): Promise<{ error: string | null }> {
  const current = await getEvents();
  return saveAllEvents(current.filter((item) => item.id !== id));
}

// ============================================================
// Social Posts
// ============================================================

export async function getAllSocialPosts(): Promise<SocialPost[]> {
  const remote = await fetchCmsDoc<SocialPost[]>('social_posts', STORAGE_KEYS.social);
  if (remote && Array.isArray(remote)) {
    return [...remote].sort((a, b) => a.display_order - b.display_order);
  }
  return [...mockSocialPosts].sort((a, b) => a.display_order - b.display_order);
}

export async function getFeaturedSocialPosts(): Promise<SocialPost[]> {
  const all = await getAllSocialPosts();
  const featured = all.filter((p) => p.is_featured).slice(0, 8);
  return featured.length > 0 ? featured : all.slice(0, 4);
}

export async function saveAllSocialPosts(
  posts: SocialPost[]
): Promise<{ error: string | null }> {
  return saveCmsDoc<SocialPost[]>('social_posts', posts, STORAGE_KEYS.social);
}

export async function createSocialPost(
  post: Omit<SocialPost, 'id' | 'created_at' | 'updated_at'>
): Promise<{ data: SocialPost | null; error: string | null }> {
  const now = new Date().toISOString();
  const created: SocialPost = {
    ...post,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  const current = await getAllSocialPosts();
  const { error } = await saveAllSocialPosts([created, ...current]);
  return { data: error ? null : created, error };
}

export async function updateSocialPost(
  id: string,
  updates: Partial<SocialPost>
): Promise<{ error: string | null }> {
  const current = await getAllSocialPosts();
  const now = new Date().toISOString();
  const next = current.map((item) =>
    item.id === id ? { ...item, ...updates, updated_at: now } : item
  );
  return saveAllSocialPosts(next);
}

export async function deleteSocialPost(id: string): Promise<{ error: string | null }> {
  const current = await getAllSocialPosts();
  return saveAllSocialPosts(current.filter((item) => item.id !== id));
}

// ============================================================
// Site Settings
// ============================================================

export async function getSiteSettings(
  key: string,
  _language: 'en' | 'mr' = 'en'
): Promise<Record<string, unknown> | null> {
  const safeDocKey = `site_settings_${key}`;
  const remote = await fetchCmsDoc<Record<string, unknown>>(
    safeDocKey,
    `${STORAGE_KEYS.settingsPrefix}${key}`
  );
  if (remote) return remote;
  const settingsMap: Record<string, unknown> = mockSiteSettings;
  return (settingsMap[key] as Record<string, unknown>) || null;
}

export async function updateSiteSettings(
  key: string,
  value: Record<string, unknown>,
  _language: 'en' | 'mr' = 'en'
): Promise<{ error: string | null }> {
  return saveCmsDoc<Record<string, unknown>>(
    `site_settings_${key}`,
    value,
    `${STORAGE_KEYS.settingsPrefix}${key}`
  );
}

export interface LeaderProfile {
  name_en: string;
  name_mr: string;
  title_en: string;
  title_mr: string;
  bio_en: string;
  bio_mr: string;
  profile_image: string;
}

export async function getLeaderProfile(): Promise<LeaderProfile> {
  const defaultProfile: LeaderProfile = {
    name_en: mockSiteSettings.profile.name_en,
    name_mr: mockSiteSettings.profile.name_mr,
    title_en: mockSiteSettings.profile.title_en,
    title_mr: mockSiteSettings.profile.title_mr,
    bio_en: mockSiteSettings.profile.bio_en,
    bio_mr: mockSiteSettings.profile.bio_mr,
    profile_image: mockSiteSettings.profile.profile_image || '/images/placeholder-profile.jpg',
  };

  try {
    const [settingsVal, sections] = await Promise.all([
      getSiteSettings('profile'),
      getAllHomepageSections(),
    ]);

    const val = (settingsVal as Record<string, string>) || {};
    const aboutIntro = sections.find((s) => s.section_key === 'about_intro');

    const candidateImages = [val.profile_image, aboutIntro?.image_url].filter(Boolean) as string[];
    const customImage = candidateImages.find((img) => img && !img.includes('placeholder-profile'));
    const resolvedImage =
      customImage || val.profile_image || aboutIntro?.image_url || defaultProfile.profile_image;

    const isPlaceholder = (str?: string) =>
      !str || str.startsWith('[Placeholder') || str.startsWith('[प्लेसहोल्डर');

    return {
      name_en: !isPlaceholder(val.name_en) ? val.name_en : defaultProfile.name_en,
      name_mr: !isPlaceholder(val.name_mr) ? val.name_mr : defaultProfile.name_mr,
      title_en: !isPlaceholder(val.title_en) ? val.title_en : defaultProfile.title_en,
      title_mr: !isPlaceholder(val.title_mr) ? val.title_mr : defaultProfile.title_mr,
      bio_en: !isPlaceholder(val.bio_en)
        ? val.bio_en
        : !isPlaceholder(aboutIntro?.content_en ?? undefined)
          ? (aboutIntro?.content_en as string)
          : defaultProfile.bio_en,
      bio_mr: !isPlaceholder(val.bio_mr)
        ? val.bio_mr
        : !isPlaceholder(aboutIntro?.content_mr ?? undefined)
          ? (aboutIntro?.content_mr as string)
          : defaultProfile.bio_mr,
      profile_image: resolvedImage || '/images/placeholder-profile.jpg',
    };
  } catch (err) {
    console.error('Error fetching leader profile:', err);
    return defaultProfile;
  }
}

// ============================================================
// File Upload (Cloudflare KV via /api/banner-media + ObjectURL fallback)
// ============================================================

export async function uploadFile(
  file: File,
  _path: string
): Promise<{ url: string | null; error: string | null }> {
  const token = getAdminAuthToken();
  if (token && token !== 'local-dev-token') {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/banner-media', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        const data = (await res.json()) as { url: string };
        return { url: data.url, error: null };
      }
      if (res.status === 401) {
        return { url: null, error: 'Admin session expired. Please sign in again.' };
      }
    } catch {
      // fall back below in local Vite preview
    }
  }

  return { url: URL.createObjectURL(file), error: null };
}

// ============================================================
// Page Data APIs (About, Public Work, Contact, Privacy)
// ============================================================

// 1. About Page Data
export async function getAboutPageData(): Promise<AboutPageData> {
  const remote = await fetchCmsDoc<Partial<AboutPageData>>('about_page', STORAGE_KEYS.about);
  if (remote && remote.hero) {
    return { ...DEFAULT_ABOUT_PAGE_DATA, ...remote };
  }
  return DEFAULT_ABOUT_PAGE_DATA;
}

export async function updateAboutPageData(
  data: AboutPageData
): Promise<{ error: string | null }> {
  const res = await saveCmsDoc<AboutPageData>('about_page', data, STORAGE_KEYS.about);
  if (res.error) return res;

  // Keep leader profile settings synced as well
  await updateSiteSettings('profile', {
    name_en: data.hero.name_en,
    name_mr: data.hero.name_mr,
    title_en: data.hero.title_en,
    title_mr: data.hero.title_mr,
    bio_en: data.hero.bio_summary_en,
    bio_mr: data.hero.bio_summary_mr,
    profile_image: data.hero.profile_image,
  });

  return { error: null };
}

// 2. Public Work Page Data
function mergeInitiativesWithDefaults(
  initiatives: PublicWorkItem[] | undefined
): PublicWorkItem[] {
  if (!initiatives || !Array.isArray(initiatives)) {
    return DEFAULT_PUBLIC_WORK_PAGE_DATA.initiatives;
  }
  const existingMap = new Map(initiatives.map((item) => [item.id, item]));
  const merged: PublicWorkItem[] = [];
  const handledIds = new Set<string>();

  for (const defItem of DEFAULT_PUBLIC_WORK_PAGE_DATA.initiatives) {
    if (existingMap.has(defItem.id)) {
      const existing = existingMap.get(defItem.id)!;
      const useDefaultImage =
        !existing.image_url || existing.image_url.includes('placeholder-work');
      merged.push({
        ...defItem,
        ...existing,
        image_url: useDefaultImage ? defItem.image_url : existing.image_url,
      });
    } else {
      merged.push(defItem);
    }
    handledIds.add(defItem.id);
  }

  for (const item of initiatives) {
    if (!handledIds.has(item.id)) {
      merged.push(item);
    }
  }

  return merged;
}

export async function getPublicWorkPageData(): Promise<PublicWorkPageData> {
  const remote = await fetchCmsDoc<Partial<PublicWorkPageData>>(
    'public_work',
    STORAGE_KEYS.publicWork
  );
  if (remote && Array.isArray(remote.initiatives)) {
    return {
      ...DEFAULT_PUBLIC_WORK_PAGE_DATA,
      ...remote,
      initiatives: mergeInitiativesWithDefaults(remote.initiatives),
    };
  }
  return DEFAULT_PUBLIC_WORK_PAGE_DATA;
}

export async function updatePublicWorkPageData(
  data: PublicWorkPageData
): Promise<{ error: string | null }> {
  return saveCmsDoc<PublicWorkPageData>('public_work', data, STORAGE_KEYS.publicWork);
}

// 3. Contact Page Data
export async function getContactPageData(): Promise<ContactPageData> {
  const remote = await fetchCmsDoc<Partial<ContactPageData>>(
    'contact_page',
    STORAGE_KEYS.contact
  );
  if (remote && Array.isArray(remote.offices)) {
    return { ...DEFAULT_CONTACT_PAGE_DATA, ...remote };
  }
  return DEFAULT_CONTACT_PAGE_DATA;
}

export async function updateContactPageData(
  data: ContactPageData
): Promise<{ error: string | null }> {
  const res = await saveCmsDoc<ContactPageData>('contact_page', data, STORAGE_KEYS.contact);
  if (res.error) return res;

  const primaryOffice = data.offices.find((o) => o.is_primary) || data.offices[0];
  if (primaryOffice) {
    await updateSiteSettings('contact', {
      office_address_en: primaryOffice.address_en,
      office_address_mr: primaryOffice.address_mr,
      phone: primaryOffice.phone,
      email: primaryOffice.email,
    });
  }

  return { error: null };
}

// 4. Privacy Page Data
export async function getPrivacyPageData(): Promise<PrivacyPageData> {
  const remote = await fetchCmsDoc<Partial<PrivacyPageData>>(
    'privacy_page',
    STORAGE_KEYS.privacy
  );
  if (remote && Array.isArray(remote.sections)) {
    return { ...DEFAULT_PRIVACY_PAGE_DATA, ...remote };
  }
  return DEFAULT_PRIVACY_PAGE_DATA;
}

export async function updatePrivacyPageData(
  data: PrivacyPageData
): Promise<{ error: string | null }> {
  return saveCmsDoc<PrivacyPageData>('privacy_page', data, STORAGE_KEYS.privacy);
}

// 5. Banner HD Photos Data (Cloudflare D1 via /api/banner-hd-photos + localStorage fallback)
export async function getBannerHdPhotosData(): Promise<BannerHdPhotosData> {
  try {
    const res = await fetch('/api/banner-hd-photos', { cache: 'no-store' });
    if (res.ok) {
      const apiData = (await res.json()) as Partial<BannerHdPhotosData>;
      if (apiData && Array.isArray(apiData.items)) {
        const merged: BannerHdPhotosData = {
          ...DEFAULT_BANNER_HD_PHOTOS_DATA,
          ...apiData,
          items: apiData.items,
        };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(STORAGE_KEYS.bannerHdPhotos, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
        return merged;
      }
    }
  } catch {
    // API unavailable (e.g. local vite dev); fall back below
  }

  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(STORAGE_KEYS.bannerHdPhotos);
      if (local) {
        const parsed = JSON.parse(local) as Partial<BannerHdPhotosData>;
        if (parsed && Array.isArray(parsed.items)) {
          return {
            ...DEFAULT_BANNER_HD_PHOTOS_DATA,
            ...parsed,
            items: parsed.items,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  return DEFAULT_BANNER_HD_PHOTOS_DATA;
}

export async function addBannerHdPhotoItem(
  item: BannerHdPhotoItem
): Promise<{ item?: BannerHdPhotoItem; error: string | null }> {
  const token = getAdminAuthToken();
  try {
    const res = await fetch('/api/banner-hd-photos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(item),
    });

    if (res.ok) {
      const body = (await res.json()) as { item: BannerHdPhotoItem };
      const fresh = await getBannerHdPhotosData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bb-banner-hd-updated', { detail: fresh }));
      }
      return { item: body.item, error: null };
    }

    if (res.status === 401) {
      return { error: 'Admin session expired. Please log out and sign in again to save to database.' };
    }

    if (res.status !== 404 && res.status !== 405) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      return { error: errBody?.error || 'Failed to save photo to database.' };
    }
  } catch {
    // /api unavailable in local vite dev; fall back to localStorage below
  }

  const current = await getBannerHdPhotosData();
  const nextData: BannerHdPhotosData = {
    ...current,
    items: [item, ...current.items],
  };
  const { error } = await updateBannerHdPhotosData(nextData);
  return { item, error };
}

export async function deleteBannerHdPhotoItem(id: string): Promise<{ error: string | null }> {
  const token = getAdminAuthToken();
  try {
    const res = await fetch(`/api/banner-hd-photos?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (res.ok) {
      const fresh = await getBannerHdPhotosData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bb-banner-hd-updated', { detail: fresh }));
      }
      return { error: null };
    }

    if (res.status === 401) {
      return { error: 'Admin session expired. Please log out and sign in again to delete from database.' };
    }

    if (res.status !== 404 && res.status !== 405) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      return { error: errBody?.error || 'Failed to delete photo from database.' };
    }
  } catch {
    // /api unavailable in local vite dev; fall back to localStorage below
  }

  const current = await getBannerHdPhotosData();
  const nextData: BannerHdPhotosData = {
    ...current,
    items: current.items.filter((i) => i.id !== id),
  };
  return updateBannerHdPhotosData(nextData);
}

export async function updateBannerHdPhotosData(
  data: BannerHdPhotosData
): Promise<{ error: string | null }> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEYS.bannerHdPhotos, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent('bb-banner-hd-updated', { detail: data }));
    } catch {
      return { error: 'Browser storage limit reached. Try removing older custom uploads or using smaller files.' };
    }
  }

  return { error: null };
}
