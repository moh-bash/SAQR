import * as RadixDialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
import {NavLink} from 'react-router-dom';
import {BrandMark} from '@/components/layout/BrandMark';
import {APP_CONFIG, NAV_ITEMS} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import {useAppStore} from '@/store/useAppStore';

export function MobileNavDrawer() {
  const {t} = useI18n();
  const open = useAppStore((state) => state.mobileNavOpen);
  const setOpen = useAppStore((state) => state.setMobileNavOpen);

  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/60 lg:hidden" />
        <RadixDialog.Content
          aria-label={t.nav.mobileNavTitle}
          className="fixed inset-y-0 start-0 z-50 flex w-[272px] max-w-[82vw] flex-col border-e border-sidebar-border bg-sidebar lg:hidden focus:outline-none"
        >
          <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
            <NavLink
              to="/"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 whitespace-nowrap"
            >
              <BrandMark />
              <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
                {APP_CONFIG.name}
              </span>
            </NavLink>
            <RadixDialog.Close
              aria-label={t.nav.closeMenu}
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </RadixDialog.Close>
          </div>

          <RadixDialog.Title className="sr-only">{t.nav.mobileNavTitle}</RadixDialog.Title>
          <RadixDialog.Description className="sr-only">
            {t.nav.mobileNavDescription}
          </RadixDialog.Description>

          <nav className="saqr-scroll flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const label = t.nav.items[item.id as keyof typeof t.nav.items] ?? item.label;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setOpen(false)}
                  className={({isActive}) =>
                    cn(
                      'flex min-h-[44px] items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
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
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-primary' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-sidebar-border px-4 py-3 text-xs text-muted-foreground">
            {t.common.phaseLabel}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
