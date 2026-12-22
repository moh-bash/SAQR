import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {MotionConfig} from 'motion/react';
import {useEffect, useState} from 'react';
import {TooltipProvider} from '@/components/ui/tooltip';
import {APP_CONFIG} from '@/config/app.config';
import {useDocumentLanguageSync} from '@/hooks/useI18n';
import {useTheme} from '@/hooks/useTheme';

function ThemeSynchronizer({children}: {children: React.ReactNode}) {
  useTheme();
  useDocumentLanguageSync();
  return <>{children}</>;
}

export function AppProviders({children}: {children: React.ReactNode}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: APP_CONFIG.queryDefaults.staleTimeMs,
            gcTime: APP_CONFIG.queryDefaults.gcTimeMs,
            retry: APP_CONFIG.queryDefaults.retryCount,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => {
    document.documentElement.dataset.app = 'global-pulse';
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={200}>
          <ThemeSynchronizer>{children}</ThemeSynchronizer>
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
