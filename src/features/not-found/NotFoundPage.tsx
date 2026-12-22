import {ArrowLeft} from 'lucide-react';
import {Link} from 'react-router-dom';
import {PageContainer} from '@/components/shared/PageContainer';
import {Button} from '@/components/ui/button';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';

export function NotFoundPage() {
  const {t} = useI18n();
  useDocumentTitle(t.common.notFoundTitle);

  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground">
        {t.common.notFoundTitle}
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{t.common.notFoundDescription}</p>
      <Button asChild variant="outline" size="sm" className="mt-6">
        <Link to="/">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t.common.returnToOverview}
        </Link>
      </Button>
    </PageContainer>
  );
}
