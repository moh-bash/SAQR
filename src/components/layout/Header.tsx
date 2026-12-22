import {Database, Menu, Moon, Search, SlidersHorizontal, Sun} from 'lucide-react';
import {Link, useLocation} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip';
import {NAV_ITEMS} from '@/config/app.config';
import {useDataSources} from '@/hooks/useDataSources';
import {useI18n} from '@/hooks/useI18n';
import {useTheme} from '@/hooks/useTheme';
import {useAppStore} from '@/store/useAppStore';

export function Header() {
  const {pathname} = useLocation();
  const {isDark, toggleTheme} = useTheme();
  const {summary} = useDataSources();
  const {t} = useI18n();

  const setMobileNavOpen = useAppStore((state) => state.setMobileNavOpen);
  const setSearchOpen = useAppStore((state) => state.setSearchOpen);
  const setPreferencesOpen = useAppStore((state) => state.setPreferencesOpen);

  const currentItem =
    NAV_ITEMS.find((item) =>
      item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
    ) ?? null;
  const pageTitle = currentItem
    ? (t.nav.items[currentItem.id as keyof typeof t.nav.items] ?? currentItem.label)
    : t.common.brandName;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileNavOpen(true)}
          aria-label={t.nav.openMenu}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
            {pageTitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t.header.openSearch}
          className="flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer sm:w-48 sm:justify-between md:w-56"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{t.header.searchPlaceholder}</span>
          </span>
          <kbd
            dir="ltr"
            className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline"
          >
            Ctrl K
          </kbd>
        </button>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="ghost" size="sm" className="hidden gap-1.5 px-2.5 md:inline-flex">
              <Link to="/#data-sources" aria-label={t.header.viewSourcesAria}>
                <Database className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {t.header.sourcesCount(summary.connected, summary.total)}
                </span>
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {t.header.sourcesTooltip(summary.connected, summary.total)}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={isDark ? t.header.switchToLight : t.header.switchToDark}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isDark ? t.header.lightTheme : t.header.darkTheme}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setPreferencesOpen(true)}
              aria-label={t.header.preferences}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t.header.preferences}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
