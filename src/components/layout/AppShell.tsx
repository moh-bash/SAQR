import {motion} from 'motion/react';
import {useEffect} from 'react';
import {Outlet, useLocation} from 'react-router-dom';
import {GlobalSearchDialog} from '@/components/layout/GlobalSearchDialog';
import {Header} from '@/components/layout/Header';
import {MobileNavDrawer} from '@/components/layout/MobileNavDrawer';
import {PreferencesDialog} from '@/components/layout/PreferencesDialog';
import {Sidebar} from '@/components/layout/Sidebar';
import {ErrorBoundary} from '@/components/shared/ErrorBoundary';
import {useI18n} from '@/hooks/useI18n';
import {useAppStore} from '@/store/useAppStore';

export function AppShell() {
  const {t} = useI18n();
  const {pathname} = useLocation();
  const setSearchOpen = useAppStore((state) => state.setSearchOpen);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchOpen]);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {t.common.skipToContent}
      </a>

      <Sidebar />
      <MobileNavDrawer />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main id="main-content" className="flex-1 focus:outline-none">
          <ErrorBoundary>
            <motion.div
              key={pathname}
              initial={{opacity: 0, y: 4}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            >
              <Outlet />
            </motion.div>
          </ErrorBoundary>
        </main>
      </div>

      <GlobalSearchDialog />
      <PreferencesDialog />
    </div>
  );
}
