import {ArrowUpRight, Database, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {SourceStatusText} from '@/components/shared/SourceStatusText';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {NAV_ITEMS} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';
import {SOURCE_REGISTRY} from '@/services/sources/source-registry';
import {useAppStore} from '@/store/useAppStore';

export function GlobalSearchDialog() {
  const {t} = useI18n();
  const open = useAppStore((state) => state.searchOpen);
  const setOpen = useAppStore((state) => state.setSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const normalized = query.trim().toLowerCase();

  const matchingModules = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (normalized.length === 0) return true;
        const localizedLabel = t.nav.items[item.id as keyof typeof t.nav.items] ?? item.label;
        const localizedDesc =
          t.nav.descriptions[item.id as keyof typeof t.nav.descriptions] ?? item.description;
        return (
          item.label.toLowerCase().includes(normalized) ||
          localizedLabel.toLowerCase().includes(normalized) ||
          item.description.toLowerCase().includes(normalized) ||
          localizedDesc.toLowerCase().includes(normalized)
        );
      }),
    [normalized, t.nav.descriptions, t.nav.items],
  );

  const matchingSources = useMemo(
    () =>
      SOURCE_REGISTRY.filter(
        (source) =>
          normalized.length === 0 ||
          source.name.toLowerCase().includes(normalized) ||
          source.provider.toLowerCase().includes(normalized) ||
          source.category.toLowerCase().includes(normalized),
      ),
    [normalized],
  );

  const handleSelectModule = (path: string) => {
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery('');
      }}
    >
      <DialogPanel className="max-w-xl p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t.searchDialog.title}</DialogTitle>
          <DialogDescription>{t.searchDialog.description}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border px-4 py-3 pe-11">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchDialog.placeholder}
            autoFocus
            className="border-0 bg-transparent px-0 py-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <div className="saqr-scroll max-h-[380px] space-y-4 overflow-y-auto p-3">
          {matchingModules.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-xs font-medium text-muted-foreground">
                {t.searchDialog.modulesHeading}
              </p>
              <ul className="space-y-0.5">
                {matchingModules.map((item) => {
                  const Icon = item.icon;
                  const label = t.nav.items[item.id as keyof typeof t.nav.items] ?? item.label;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectModule(item.path)}
                        className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-start text-sm transition-colors hover:bg-accent cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium text-foreground">{label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                          {item.plannedPhase ?? t.common.active}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {matchingSources.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-xs font-medium text-muted-foreground">
                {t.searchDialog.sourcesHeading}
              </p>
              <ul className="space-y-0.5">
                {matchingSources.map((source) => (
                  <li key={source.id}>
                    <a
                      href={source.documentationUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between gap-3 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-accent"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Database
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="truncate text-foreground">{source.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <SourceStatusText status={source.status} />
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-muted-foreground rtl:-scale-x-100"
                          aria-hidden="true"
                        />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {matchingModules.length === 0 && matchingSources.length === 0 && (
            <p className="px-2 py-8 text-center text-sm text-muted-foreground">
              {t.searchDialog.noResults}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>{t.searchDialog.footerNote}</span>
          <span className="font-mono">{t.searchDialog.escHint}</span>
        </div>
      </DialogPanel>
    </Dialog>
  );
}
