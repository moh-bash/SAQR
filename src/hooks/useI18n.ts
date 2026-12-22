import {useEffect} from 'react';
import {TRANSLATIONS} from '@/i18n/translations';
import {usePreferencesStore} from '@/store/usePreferencesStore';

export function useI18n() {
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  const isRtl = language === 'ar';
  const dir: 'rtl' | 'ltr' = isRtl ? 'rtl' : 'ltr';
  const t = TRANSLATIONS[language];

  return {
    language,
    setLanguage,
    isRtl,
    dir,
    t,
  };
}

export function useDocumentLanguageSync(): void {
  const language = usePreferencesStore((state) => state.language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);
}
