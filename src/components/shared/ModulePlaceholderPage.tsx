import {ArrowLeft, ExternalLink, Layers} from 'lucide-react';
import {Link} from 'react-router-dom';
import {EmptyState} from '@/components/shared/EmptyState';
import {PageContainer} from '@/components/shared/PageContainer';
import {CorsStatusText, SourceStatusText} from '@/components/shared/SourceStatusText';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';
import {getSourceById} from '@/services/sources/source-registry';
import type {ModulePlaceholderSpec} from '@/types/navigation';

interface ModulePlaceholderPageProps {
  spec: ModulePlaceholderSpec;
}

export function ModulePlaceholderPage({spec}: ModulePlaceholderPageProps) {
  const {t} = useI18n();
  const localized = t.modules[spec.id as keyof typeof t.modules];
  const title = localized?.title ?? spec.title;
  const subtitle = localized?.subtitle ?? spec.subtitle;
  const summary = localized?.summary ?? spec.summary;
  const plannedCapabilities = localized?.plannedCapabilities ?? spec.plannedCapabilities;
  const architectureNotes = localized?.architectureNotes ?? spec.architectureNotes;

  useDocumentTitle(title);

  const candidateSources = spec.candidateSourceIds
    .map((id) => getSourceById(id))
    .filter((source): source is NonNullable<typeof source> => Boolean(source));

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>{spec.phase}</span>
            <span aria-hidden="true">·</span>
            <span>{t.placeholder.moduleScaffold}</span>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
          <Link to="/">
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            {t.common.backToOverview}
          </Link>
        </Button>
      </div>

      <EmptyState
        icon={Layers}
        title={t.placeholder.pendingTitle(title, spec.phase)}
        description={summary}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t.placeholder.capabilitiesTitle}</CardTitle>
            <CardDescription>{t.placeholder.capabilitiesDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border text-sm">
              {plannedCapabilities.map((item, idx) => (
                <li key={item} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{t.placeholder.candidateSourcesTitle}</CardTitle>
            <CardDescription>{t.placeholder.candidateSourcesDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {candidateSources.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.placeholder.noCandidateSources}</p>
            ) : (
              candidateSources.map((source) => (
                <div
                  key={source.id}
                  className="space-y-1.5 border-b border-border pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{source.name}</span>
                    <SourceStatusText status={source.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{source.provider}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>{source.license}</span>
                    <span aria-hidden="true">·</span>
                    <CorsStatusText cors={source.corsCompatibility} />
                  </div>
                  <a
                    href={source.documentationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs text-primary hover:underline"
                  >
                    {t.common.documentation}
                    <ExternalLink className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                  </a>
                </div>
              ))
            )}
            <p className="border-t border-border pt-3 text-xs text-muted-foreground">
              {architectureNotes}
            </p>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
