import {PanelLeftClose, PanelLeftOpen} from 'lucide-react';
import {NavLink} from 'react-router-dom';
import {BrandMark} from '@/components/layout/BrandMark';
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip';
import {APP_CONFIG, NAV_ITEMS} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import {usePreferencesStore} from '@/store/usePreferencesStore';

export function Sidebar() {
  const {t, isRtl} = useI18n();
  const collapsed = usePreferencesStore((state) => state.sidebarCollapsed);
  const toggleCollapsed = usePreferencesStore((state) => state.toggleSidebarCollapsed);

  const observatoryItems = NAV_ITEMS.filter((item) => item.section === 'observatory');
  const systemItems = NAV_ITEMS.filter((item) => item.section === 'system');

  const getItemLabel = (id: string, fallback: string) =>
    t.nav.items[id as keyof typeof t.nav.items] ?? fallback;

  const renderItem = (item: (typeof NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const label = getItemLabel(item.id, item.label);
    const link = (
      <NavLink
        key={item.id}
        to={item.path}
        end={item.path === '/'}
        className={({isActive}) =>
          cn(
            'group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
            collapsed && 'justify-center px-2',
            isActive
              ? 'bg-sidebar-accent text-foreground'
              : 'text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-foreground',
          )
        }
      >
        {({isActive}) => (
          <>
            <Icon
              className={cn(
                'h-4 w-4 shrink-0 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
              )}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{label}</span>}
          </>
        )}
      </NavLink>
    );

    if (!collapsed) return link;

    return (
      <Tooltip key={item.id}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side={isRtl ? 'left' : 'right'}>{label}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 flex-col border-e border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out lg:flex',
        collapsed ? 'w-[64px]' : 'w-[244px]',
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        <NavLink
          to="/"
          className="flex items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <BrandMark />
          {!collapsed && (
            <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
              {APP_CONFIG.name}
            </span>
          )}
        </NavLink>
      </div>

      <nav className="saqr-scroll flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 py-4">
        {!collapsed && (
          <p className="mb-1.5 px-2.5 text-[11px] font-medium text-muted-foreground">
            {t.nav.observatorySection}
          </p>
        )}
        <div className="space-y-0.5">{observatoryItems.map(renderItem)}</div>

        <div className="my-3 h-px bg-sidebar-border" />

        {!collapsed && (
          <p className="mb-1.5 px-2.5 text-[11px] font-medium text-muted-foreground">
            {t.nav.configurationSection}
          </p>
        )}
        <div className="space-y-0.5">{systemItems.map(renderItem)}</div>
      </nav>

      <div className="border-t border-sidebar-border p-2.5">
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
          className={cn(
            'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground cursor-pointer',
            collapsed && 'justify-center px-0',
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span className="whitespace-nowrap">{t.nav.collapseSidebar}</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
