import {useEffect} from 'react';
import {APP_CONFIG} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';

export function useDocumentTitle(pageTitle: string): void {
  const {t} = useI18n();
  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} · ${APP_CONFIG.name}`
      : `${APP_CONFIG.name} — ${t.common.tagline}`;
  }, [pageTitle, t.common.tagline]);
}
