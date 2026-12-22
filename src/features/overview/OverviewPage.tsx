import {Clock, PlugZap, Settings2} from 'lucide-react';
import {Link} from 'react-router-dom';
import {EmptyState} from '@/components/shared/EmptyState';
import {MetricPlaceholderCard} from '@/components/shared/MetricPlaceholderCard';
import {ObservatoryMap} from '@/components/shared/ObservatoryMap';
import {PageContainer} from '@/components/shared/PageContainer';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {DataSourceRegistryTable} from '@/features/overview/DataSourceRegistryTable';
import {useDataSources} from '@/hooks/useDataSources';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';

export function OverviewPage() {
  const {t} = useI18n();
  useDocumentTitle(t.nav.items.overview);
  const {sources, summary, updateLog} = useDataSources();

  return (
    <PageContainer>
      <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">
            {t.common.phaseLabel} · {t.common.architectureLabel}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.overview.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {t.overview.description}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="#data-sources">{t.overview.inspectRegistry}</a>
          </Button>
          <Button asChild size="sm">
            <Link to="/settings">
              <Settings2 className="h-3.5 w-3.5" />
              {t.overview.preferencesButton}
            </Link>
          </Button>
        </div>
      </section>

      <section
        aria-label={t.overview.title}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricPlaceholderCard
          label={t.overview.metrics.countries}
          statusNote={t.common.notConnected}
          sourceNote="Phase 02"
        />
        <MetricPlaceholderCard
          label={t.overview.metrics.airports}
          statusNote={t.common.notConnected}
          sourceNote="Phase 04"
        />
        <MetricPlaceholderCard
          label={t.overview.metrics.aircraft}
          statusNote={t.common.notConnected}
          sourceNote="Phase 05"
        />
        <MetricPlaceholderCard
          label={t.overview.metrics.registeredSources}
          value={`${summary.connected} / ${summary.total}`}
          unit={t.common.active}
          statusNote={t.overview.metrics.corsCompatible(summary.corsSupported)}
          sourceNote={t.common.registry}
        />
      </section>

      <section aria-label={t.map.engineTitle} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <ObservatoryMap heightClassName="h-[380px] sm:h-[460px]" />
        </div>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <Card className="flex-1">
            <CardHeader>
              <CardTitle>{t.overview.summary.title}</CardTitle>
              <CardDescription>{t.overview.summary.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="divide-y divide-border text-sm">
                <div className="flex items-center justify-between py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">{t.overview.summary.catalogedProviders}</dt>
                  <dd className="font-mono font-medium text-foreground tabular-nums">
                    {summary.total}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted-foreground">{t.overview.summary.connectedAdapters}</dt>
                  <dd className="font-mono font-medium text-foreground tabular-nums">
                    {summary.connected}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted-foreground">{t.overview.summary.corsAllowed}</dt>
                  <dd className="font-mono font-medium text-foreground tabular-nums">
                    {summary.corsSupported}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 last:pb-0">
                  <dt className="text-muted-foreground">{t.overview.summary.noAuthRequired}</dt>
                  <dd className="font-mono font-medium text-foreground tabular-nums">
                    {summary.noAuthRequired}
                  </dd>
                </div>
              </dl>

              <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                {t.overview.summary.architectureNotePrefix}{' '}
                <code dir="ltr" className="font-mono text-foreground">
                  src/services/adapters/
                </code>{' '}
                {t.overview.summary.architectureNoteSuffix}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>{t.overview.updates.title}</CardTitle>
              <CardDescription>{t.overview.updates.description}</CardDescription>
            </CardHeader>
            <CardContent>
              {updateLog.length === 0 ? (
                <div className="flex flex-col items-start gap-2 rounded-md border border-dashed border-border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    {t.overview.updates.emptyTitle}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t.overview.updates.emptyDescription}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border text-xs">
                  {updateLog.map((entry) => (
                    <li key={entry.id} className="py-2">
                      {entry.sourceName} — {entry.message}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        id="data-sources"
        aria-label={t.overview.registrySection.title}
        className="space-y-4"
      >
        <div className="flex flex-col gap-1 border-b border-border pb-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
            {t.overview.registrySection.title}
          </h2>
          <p className="text-sm text-muted-foreground">{t.overview.registrySection.description}</p>
        </div>

        <DataSourceRegistryTable sources={sources} />
      </section>

      <section aria-label={t.overview.readiness.title}>
        <EmptyState
          icon={PlugZap}
          title={t.overview.readiness.title}
          description={t.overview.readiness.description}
        />
      </section>
    </PageContainer>
  );
}
