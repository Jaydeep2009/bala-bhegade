import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useLanguage, type Language } from '@/lib/i18n/LanguageContext';

export interface LanguageSwitchProps {
  className?: string;
  theme?: 'light' | 'dark' | 'glass';
  variant?: 'pill' | 'compact' | 'select' | 'minimal' | string;
}

export const LanguageSwitch: React.FC<LanguageSwitchProps> = ({
  className = '',
  theme = 'light',
}) => {
  const { language, setLanguage } = useLanguage();
  const switchId = useId();
  const isMarathi = language === 'mr';

  const handleToggle = (lang: Language) => {
    if (language !== lang) {
      setLanguage(lang);
    }
  };

  const getContainerBg = () => {
    switch (theme) {
      case 'dark':
        return isMarathi
          ? 'bg-charcoal-900/85 backdrop-blur-md border-green-500/60 text-white shadow-sm'
          : 'bg-charcoal-900/85 backdrop-blur-md border-saffron-500/60 text-white shadow-sm';
      case 'glass':
        return isMarathi
          ? 'bg-black/35 backdrop-blur-md border-green-400/70 text-white shadow-sm'
          : 'bg-black/35 backdrop-blur-md border-saffron-400/70 text-white shadow-sm';
      case 'light':
      default:
        return isMarathi
          ? 'bg-green-50/70 border-green-300 text-charcoal-800 shadow-inner'
          : 'bg-saffron-50/70 border-saffron-300 text-charcoal-800 shadow-inner';
    }
  };

  const isLight = theme === 'light';

  return (
    <div
      role="radiogroup"
      aria-label="Language selection"
      className={`relative inline-flex items-center rounded-full p-1 border text-xs font-medium select-none transition-colors duration-300 ${getContainerBg()} ${className}`}
    >
      {/* English Option — Active BJP Saffron Orange */}
      <button
        type="button"
        role="radio"
        aria-checked={language === 'en'}
        onClick={() => handleToggle('en')}
        className={`relative z-10 px-2.5 py-1 rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500 ${
          language === 'en'
            ? 'text-white font-semibold'
            : isLight
              ? 'text-charcoal-700 hover:text-saffron-600'
              : 'text-white/85 hover:text-saffron-300'
        }`}
      >
        {language === 'en' && (
          <motion.div
            layoutId={`langPill-${switchId}`}
            className="absolute inset-0 rounded-full bg-saffron-500 shadow-sm"
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          />
        )}
        <span className="relative z-10">EN</span>
      </button>

      {/* Marathi Option — Active BJP Green */}
      <button
        type="button"
        role="radio"
        aria-checked={language === 'mr'}
        onClick={() => handleToggle('mr')}
        className={`relative z-10 px-2.5 py-1 rounded-full transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 ${
          language === 'mr'
            ? 'text-white font-semibold'
            : isLight
              ? 'text-charcoal-700 hover:text-green-600'
              : 'text-white/85 hover:text-green-300'
        }`}
      >
        {language === 'mr' && (
          <motion.div
            layoutId={`langPill-${switchId}`}
            className="absolute inset-0 rounded-full bg-green-500 shadow-sm"
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          />
        )}
        <span className="relative z-10 font-marathi">मराठी</span>
      </button>
    </div>
  );
};

export default LanguageSwitch;
