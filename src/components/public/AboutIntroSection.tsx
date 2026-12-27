import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { HomepageSection } from '@/types/database';
import { useLanguage, useAutoTranslate } from '@/lib/i18n/LanguageContext';
import { mockHomepageSections, mockSiteSettings } from '@/lib/mock-data';
import { getLeaderProfile, getAboutPageData } from '@/lib/api';
import SectionHeading from '@/components/ui/SectionHeading';
import LotusIcon from '@/components/ui/LotusIcon';

export interface CommunityPhotoItem {
  image_url: string;
  caption_en: string;
  caption_mr: string;
  location_en?: string;
  location_mr?: string;
  year?: string;
}

export interface AboutIntroSectionProps {
  section?: HomepageSection | null;
}

interface MilestoneItem {
  year_en: string;
  year_mr: string;
  title_en: string;
  title_mr: string;
  desc_en: string;
  desc_mr: string;
}

const toMarathiYear = (y: string): string => {
  const digits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return y
    .replace(/\bDec\b/g, 'डिसें')
    .replace(/\bJan\b/g, 'जाने')
    .replace(/RSS & BJP/g, 'संघ व भाजपा')
    .replace(/\d/g, (d) => digits[Number(d)]);
};

const VERIFIED_MILESTONES: MilestoneItem[] = [
  {
    year_en: '2004–2009',
    year_mr: '२००४–२००९',
    title_en: 'President, BJP Yuva Morcha (Maval)',
    title_mr: 'भाजपा युवा मोर्चा अध्यक्ष — मावळ तालुका',
    desc_en: 'Built youth networks across Maval villages before serving as State BJYM Vice President & BJP Maharashtra General Secretary.',
    desc_mr: 'मावळ तालुका युवा मोर्चा अध्यक्ष, नंतर महाराष्ट्र प्रदेश युवा मोर्चा उपाध्यक्ष (२०१०) व भाजप प्रदेश सरचिटणीस (२०१३).',
  },
  {
    year_en: '2009 & 2014',
    year_mr: '२००९ व २०१४',
    title_en: 'Two-Term MLA (Maval) & Party Whip',
    title_mr: 'सलग दोन वेळा मावळ आमदार व पक्षप्रतोद',
    desc_en: 'Won Maval Assembly in 2009 (15,000 margin) & 2014 (28,001 margin), later named Party Whip & Pune District BJP President.',
    desc_mr: '२००९ (१५,०००) व २०१४ (२८,००१ मताधिक्य) मध्ये आमदार; डिसेंबर २०१४ मध्ये भाजप पक्षप्रतोद व २०१६ मध्ये पुणे जिल्हाध्यक्ष.',
  },
  {
    year_en: '2019',
    year_mr: '२०१९',
    title_en: 'Minister of State, Maharashtra',
    title_mr: 'महाराष्ट्र शासन राज्यमंत्रिपद',
    desc_en: 'Served as Minister of State (Labour, Environment, Relief & Rehab) and elected President of Nutan Maharashtra Vidya Prasarak Mandal.',
    desc_mr: 'महाराष्ट्र राज्यमंत्री म्हणून जबाबदारी आणि नूतन महाराष्ट्र विद्या प्रसारक मंडळाच्या अध्यक्षपदी (२०१९ व २०२४) निवड.',
  },
  {
    year_en: '2021–2023',
    year_mr: '२०२१–२०२३',
    title_en: 'Prabhari, State Convenor & VP (BJP)',
    title_mr: 'जिल्हा प्रभारी, संयोजक व प्रदेश उपाध्यक्ष',
    desc_en: 'Served as Solapur District Prabhari, Sanquelim (Goa) Prabhari, Lok Sabha Pravas Convenor, and BJP Maharashtra Vice President.',
    desc_mr: 'सोलापूर प्रभारी, गोवा साखळी प्रभारी, लोकसभा प्रवास राज्य संयोजक व भारतीय जनता पार्टी महाराष्ट्र प्रदेश उपाध्यक्ष.',
  },
  {
    year_en: '2025–2026',
    year_mr: '२०२५–२०२६',
    title_en: 'State Council & Jaipur Poll Duty',
    title_mr: 'राज्य परिषद सदस्य व जयपूर निवडणूक जबाबदारी',
    desc_en: 'Elected BJP Maharashtra State Council Member (2025) and successfully led Jaipur Municipal Corporation election duties (2026).',
    desc_mr: '२०२५ मध्ये भाजप महाराष्ट्र प्रदेश राज्य परिषद सदस्य म्हणून निवड व २०२६ मध्ये जयपूर महानगरपालिका निवडणूक जबाबदारी पार पाडली.',
  },
];

const defaultSection = mockHomepageSections.find((s) => s.section_key === 'about_intro');

export function AboutIntroSection({ section }: AboutIntroSectionProps) {
  const { isMarathi } = useLanguage();
  const current = section || defaultSection;

  const defaultPortrait = '/images/curated/about/bala-bhegade-podium-portrait.jpg';

  const [resolvedImageUrl, setResolvedImageUrl] = useState<string>(() => {
    const raw = current?.image_url;
    if (raw && !raw.includes('placeholder-profile')) return raw;
    const settingsImg = mockSiteSettings.profile.profile_image;
    if (settingsImg && !settingsImg.includes('placeholder-profile')) return settingsImg;
    return defaultPortrait;
  });

  const [timelineItems, setTimelineItems] = useState<MilestoneItem[]>(VERIFIED_MILESTONES);

  useEffect(() => {
    if (current?.image_url && !current.image_url.includes('placeholder-profile')) {
      setResolvedImageUrl(current.image_url);
    } else {
      getLeaderProfile().then((profile) => {
        if (profile?.profile_image && !profile.profile_image.includes('placeholder-profile')) {
          setResolvedImageUrl(profile.profile_image);
        } else {
          setResolvedImageUrl(defaultPortrait);
        }
      });
    }

    getAboutPageData().then((aboutData) => {
      if (aboutData?.milestones && aboutData.milestones.length > 0) {
        // Feature representative milestones up to 2026 when displaying the homepage summary
        const list = aboutData.milestones;
        const picked =
          list.length > 6
            ? [list[1], list[2], list[5], list[8], list[13], list[list.length - 1]].filter(Boolean)
            : list.slice(0, 6);
        const mapped: MilestoneItem[] = picked.map((m) => ({
          year_en: m.year,
          year_mr: toMarathiYear(m.year),
          title_en: m.title_en,
          title_mr: m.title_mr,
          desc_en: m.description_en,
          desc_mr: m.description_mr,
        }));
        setTimelineItems(mapped);
      }
    });
  }, [current?.image_url]);

  // Filter out any placeholder text from bio
  const sanitizeBio = (content?: string | null): string => {
    if (!content) return '';
    if (content.toLowerCase().includes('placeholder') || content.includes('[Placeholder')) {
      return '';
    }
    return content.trim();
  };

  const defaultTitleEn = 'About Sanjay (Bala) Bhegade';
  const defaultTitleMr = 'संजय (बाळा) भेगडे यांच्याबद्दल';
  const defaultSubtitleEn = 'Former Minister of State, Maharashtra | Former MLA, Maval (2009–2019)';
  const defaultSubtitleMr = 'माजी राज्यमंत्री, महाराष्ट्र शासन | माजी आमदार, मावळ (२००९–२०१९)';

  const rawTitleEn = current?.title_en?.trim();
  const rawTitleMr = current?.title_mr?.trim();
  const title = useAutoTranslate(
    rawTitleEn || defaultTitleEn,
    rawTitleMr || (rawTitleEn ? undefined : defaultTitleMr)
  );

  const rawSubtitleEn = current?.subtitle_en?.trim();
  const rawSubtitleMr = current?.subtitle_mr?.trim();
  const subtitle = useAutoTranslate(
    rawSubtitleEn || defaultSubtitleEn,
    rawSubtitleMr || (rawSubtitleEn ? undefined : defaultSubtitleMr)
  );

  const rawBioEn = sanitizeBio(current?.content_en);
  const rawBioMr = sanitizeBio(current?.content_mr);

  // Auto-translate custom English bio to Marathi when Marathi version is not explicitly provided
  const customBio = useAutoTranslate(rawBioEn, rawBioMr);

  const defaultBioPara1 = isMarathi
    ? 'संजय (बाळा) विश्वनाथराव भेगडे हे पुणे जिल्ह्यातील मावळ परिसरातील ज्येष्ठ राजकीय नेते आहेत. तळागाळातील युवा संघटनात्मक कार्यातून सार्वजनिक जीवनाची सुरुवात करून त्यांनी २००९ आणि २०१४ अशा सलग दोन विधानसभा निवडणुकांमध्ये मावळ मतदारसंघाचे प्रतिनिधित्व केले.'
    : 'Sanjay (Bala) Vishwanathrao Bhegade is a seasoned political leader from Maval taluka in Pune district, Maharashtra. Commencing his public journey through grassroots youth organisation, he was elected to represent the Maval constituency in the Maharashtra Legislative Assembly for two consecutive terms (2009–2019).';

  const defaultBioPara2 = isMarathi
    ? 'जून २०१९ मध्ये त्यांची महाराष्ट्र शासनाच्या राज्यमंत्रीपदी नियुक्ती झाली; या काळात त्यांनी कामगार, पर्यावरण, मदत व पुनर्वसन तसेच भूकंप पुनर्वसन खात्यांची जबाबदारी सांभाळली. आपल्या संपूर्ण सार्वजनिक वाटचालीत त्यांनी मावळ परिसरातील खेड्यापाड्यांशी, शहरांशी आणि नागरिकांशी निरंतर संवाद जपला आहे.'
    : 'In June 2019, he was appointed Minister of State in the Government of Maharashtra, overseeing key portfolios including Labour, Environment, Relief and Rehabilitation, and Earthquake Rehabilitation. Throughout his public life, he has maintained direct engagement with the villages, towns, and communities across Maval.';

  // Authentic community photos (from admin config if present)
  // Per instructions: "If suitable assets are unavailable, leave this element hidden until an administrator adds them."
  const communityPhotos = Array.isArray(current?.config?.community_photos)
    ? (current?.config?.community_photos as CommunityPhotoItem[])
    : [];

  return (
    <section
      id="about_intro"
      className="py-16 md:py-24 lg:py-28 bg-[#FFFDF9] border-y border-charcoal-200/70 relative overflow-hidden"
    >
      <div className="container-xl">
        {/* Main Two-Column Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 xl:gap-16 items-start">
          {/* ========================================================= */}
          {/* Left Column: Portrait Photograph & Editorial Caption      */}
          {/* ========================================================= */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col items-center lg:items-start"
          >
            <div className="w-full max-w-md lg:max-w-none">
              {/* Refined Photographic Frame with Orange & Green accent bar */}
              <div className="relative rounded-xl overflow-hidden bg-warmWhite-200 border border-charcoal-200 shadow-md aspect-[4/5] w-full">
                <div className="absolute top-0 inset-x-0 h-1.5 flex z-10">
                  <div className="w-1/2 bg-saffron-500" />
                  <div className="w-1/2 bg-green-500" />
                </div>
                <img
                  src={resolvedImageUrl}
                  alt={isMarathi ? 'संजय (बाळा) भेगडे' : 'Sanjay (Bala) Bhegade'}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.02]"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== defaultPortrait) {
                      img.src = defaultPortrait;
                    }
                  }}
                />
              </div>

              {/* Verified Editorial Caption below photograph */}
              <div className="mt-4 pt-3.5 border-t border-charcoal-200 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-green-50 border border-green-200 text-[11px] font-semibold text-green-700 mb-2">
                  <LotusIcon variant="bjp" className="w-3.5 h-3.5" />
                  <span>{isMarathi ? 'भारतीय जनता पक्ष • मावळ' : 'Bharatiya Janata Party • Maval'}</span>
                </div>
                <h3 className="font-heading font-bold text-base sm:text-lg text-charcoal-900 leading-snug">
                  {isMarathi ? 'संजय (बाळा) विश्वनाथराव भेगडे' : 'Sanjay (Bala) Vishwanathrao Bhegade'}
                </h3>
                <p className="text-xs sm:text-sm text-charcoal-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-relaxed">
                  <span className="font-semibold text-saffron-700">
                    {isMarathi ? 'माजी राज्यमंत्री, महाराष्ट्र शासन' : 'Former Minister of State, Maharashtra'}
                  </span>
                  <span className="text-charcoal-400 hidden sm:inline" aria-hidden="true">•</span>
                  <span>
                    {isMarathi ? 'माजी आमदार, मावळ (२००९–२०१९)' : 'Former MLA, Maval (2009–2019)'}
                  </span>
                </p>
              </div>
            </div>
          </motion.div>

          {/* ========================================================= */}
          {/* Right Column: Editorial Biography, Milestones & Actions   */}
          {/* ========================================================= */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col items-start"
          >
            {/* Section Heading */}
            <SectionHeading
              align="left"
              badge={isMarathi ? 'परिचय व कार्यप्रवास' : 'Public Journey & Service'}
              title={title}
              subtitle={subtitle}
              className="mb-6 !items-start w-full"
            />

            {/* Factual Editorial Biography */}
            <div className="space-y-4 text-charcoal-700 text-base sm:text-[17px] leading-relaxed mb-8">
              {customBio ? (
                <div className="space-y-4">
                  {customBio.split('\n\n').map((paragraph, idx) => (
                    <p key={idx} className="whitespace-pre-line leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              ) : (
                <>
                  <p>{defaultBioPara1}</p>
                  <p className="text-charcoal-600 text-sm sm:text-base leading-relaxed">
                    {defaultBioPara2}
                  </p>
                </>
              )}
            </div>

            {/* ======================================================= */}
            {/* Political Journey Timeline (Replacing stat cards)       */}
            {/* ======================================================= */}
            <div className="w-full mb-9 pt-6 border-t border-charcoal-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-saffron-500 to-green-500" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-700">
                    {isMarathi ? 'राजकीय व संघटनात्मक टप्पे (२००४–२०२६)' : 'Political & Party Milestones (2004–2026)'}
                  </h4>
                </div>
                <Link
                  to="/about#timeline"
                  className="text-xs font-semibold text-green-700 hover:text-saffron-600 inline-flex items-center gap-1 transition-colors"
                >
                  <span>{isMarathi ? 'संपूर्ण प्रवास पहा' : 'Full 17-Step Timeline'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Desktop Grid Milestone Sequence */}
              <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-6 relative">
                {timelineItems.map((m, idx) => {
                  const isGreen = idx % 2 === 1;
                  return (
                    <div
                      key={idx}
                      className={`relative z-10 flex flex-col items-start rounded-xl bg-white p-4 border border-charcoal-200/80 border-t-2 ${
                        isGreen ? 'border-t-green-500' : 'border-t-saffron-500'
                      } shadow-2xs`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`w-6 h-6 rounded-full bg-white border-2 flex items-center justify-center shadow-2xs ${
                            isGreen ? 'border-green-500' : 'border-saffron-500'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isGreen ? 'bg-green-600' : 'bg-saffron-600'
                            }`}
                          />
                        </span>
                        <span
                          className={`font-heading font-bold text-base lg:text-lg tracking-tight ${
                            isGreen ? 'text-green-700' : 'text-saffron-600'
                          }`}
                        >
                          {isMarathi ? m.year_mr : m.year_en}
                        </span>
                      </div>

                      <h5 className="font-heading font-semibold text-sm text-charcoal-900 leading-snug mt-0.5">
                        {isMarathi ? m.title_mr : m.title_en}
                      </h5>
                      <p className="text-xs text-charcoal-600 mt-1 leading-relaxed line-clamp-3">
                        {isMarathi ? m.desc_mr : m.desc_en}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Vertical Timeline */}
              <div className="sm:hidden space-y-5 relative pl-6 border-l-2 border-green-500/80 ml-2 py-1">
                {timelineItems.map((m, idx) => {
                  const isGreen = idx % 2 === 1;
                  return (
                    <div key={idx} className="relative">
                      <span
                        className={`absolute -left-[31px] top-0.5 w-5 h-5 rounded-full bg-white border-2 flex items-center justify-center shadow-xs ${
                          isGreen ? 'border-green-500' : 'border-saffron-500'
                        }`}
                        aria-hidden="true"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isGreen ? 'bg-green-600' : 'bg-saffron-600'
                          }`}
                        />
                      </span>

                      <span
                        className={`font-heading font-bold text-base ${
                          isGreen ? 'text-green-700' : 'text-saffron-600'
                        }`}
                      >
                        {isMarathi ? m.year_mr : m.year_en}
                      </span>
                      <h5 className="font-heading font-semibold text-sm text-charcoal-900 leading-snug mt-0.5">
                        {isMarathi ? m.title_mr : m.title_en}
                      </h5>
                      <p className="text-xs text-charcoal-600 mt-1 leading-relaxed">
                        {isMarathi ? m.desc_mr : m.desc_en}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ======================================================= */}
            {/* Calls to Action: Single Primary Action & Subtle Link    */}
            {/* ======================================================= */}
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/public-work"
                className="btn-primary"
              >
                <span>{isMarathi ? 'विकासकामे पहा →' : 'Explore Public Work →'}</span>
              </Link>

              <Link
                to="/about"
                state={{ profileImage: resolvedImageUrl }}
                className="inline-flex items-center text-sm font-medium text-charcoal-700 hover:text-saffron-600 underline-offset-4 hover:underline transition-colors py-2 px-1"
              >
                <span>{isMarathi ? 'सविस्तर परिचय वाचा' : 'Read Full Biography'}</span>
                <ChevronRight className="w-4 h-4 ml-1 text-charcoal-400" />
              </Link>
            </div>
          </motion.div>
        </div>

        {/* =========================================================== */}
        {/* Authentic Public-Service Element: "Connected with Maval"    */}
        {/* Rendered ONLY when verified genuine community photos exist   */}
        {/* =========================================================== */}
        {communityPhotos.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6 }}
            className="mt-16 md:mt-20 pt-12 border-t border-charcoal-200"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h4 className="font-heading text-xl md:text-2xl font-bold text-charcoal-900">
                  {isMarathi ? 'मावळशी जोडलेली नाळ' : 'Connected with Maval'}
                </h4>
                <p className="text-xs sm:text-sm text-charcoal-600 mt-1">
                  {isMarathi
                    ? 'मतदारसंघातील गावे, वाड्या आणि जनसंपर्क'
                    : 'Constituency visits and direct citizen engagement across Maval'}
                </p>
              </div>
            </div>

            {/* Photographic Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {communityPhotos.map((photo, pIdx) => (
                <div
                  key={pIdx}
                  className="group bg-white rounded-lg border border-charcoal-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-300"
                >
                  <div className="aspect-[3/2] overflow-hidden bg-charcoal-100">
                    <img
                      src={photo.image_url}
                      alt={isMarathi ? photo.caption_mr : photo.caption_en}
                      className="w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="text-xs sm:text-sm font-medium text-charcoal-800 leading-snug">
                      {isMarathi ? photo.caption_mr : photo.caption_en}
                    </p>
                    {(photo.location_en || photo.year) && (
                      <p className="text-[11px] text-charcoal-500 mt-1">
                        {isMarathi ? photo.location_mr || photo.location_en : photo.location_en}
                        {photo.year && ` • ${photo.year}`}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}

export default AboutIntroSection;
