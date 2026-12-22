import {
  coreFeatures,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import {ExternalLink, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {CorsStatusText, SourceStatusText} from '@/components/shared/SourceStatusText';
import {Input} from '@/components/ui/input';
import {
  DataTableBody,
  DataTableCell,
  DataTableEl,
  DataTableFrame,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from '@/components/ui/table';
import {useI18n} from '@/hooks/useI18n';
import type {SourceMetadata} from '@/types/data-source';

const features = tableFeatures({
  ...coreFeatures,
});

interface DataSourceRegistryTableProps {
  sources: readonly SourceMetadata[];
}

export function DataSourceRegistryTable({sources}: DataSourceRegistryTableProps) {
  const {t} = useI18n();
  const [filterText, setFilterText] = useState('');
  const [corsFilter, setCorsFilter] = useState<'all' | 'supported' | 'review'>('all');

  const filteredData = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    return sources.filter((source) => {
      if (corsFilter === 'supported' && source.corsCompatibility !== 'supported') return false;
      if (corsFilter === 'review' && source.corsCompatibility === 'supported') return false;
      if (!query) return true;
      const localizedCategory = t.categories[source.category] ?? source.category;
      return (
        source.name.toLowerCase().includes(query) ||
        source.provider.toLowerCase().includes(query) ||
        source.category.toLowerCase().includes(query) ||
        localizedCategory.toLowerCase().includes(query) ||
        source.license.toLowerCase().includes(query)
      );
    });
  }, [corsFilter, filterText, sources, t.categories]);

  const columns = useMemo<ColumnDef<typeof features, SourceMetadata>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t.overview.table.columns.source,
        cell: ({row}) => (
          <div className="min-w-[200px] space-y-0.5">
            <a
              href={row.original.documentationUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary hover:underline"
            >
              <span>{row.original.name}</span>
              <ExternalLink
                className="h-3 w-3 shrink-0 text-muted-foreground rtl:-scale-x-100"
                aria-hidden="true"
              />
            </a>
            <p className="text-xs text-muted-foreground">{row.original.provider}</p>
          </div>
        ),
      },
      {
        accessorKey: 'category',
        header: t.overview.table.columns.category,
        cell: ({row}) => (
          <span className="text-xs text-muted-foreground">
            {t.categories[row.original.category]}
          </span>
        ),
      },
      {
        accessorKey: 'license',
        header: t.overview.table.columns.license,
        cell: ({row}) => (
          <span className="block max-w-[190px] text-xs text-muted-foreground">
            {row.original.license}
          </span>
        ),
      },
      {
        accessorKey: 'corsCompatibility',
        header: t.overview.table.columns.cors,
        cell: ({row}) => <CorsStatusText cors={row.original.corsCompatibility} />,
      },
      {
        accessorKey: 'plannedPhase',
        header: t.overview.table.columns.phase,
        cell: ({row}) => (
          <span dir="ltr" className="whitespace-nowrap font-mono text-xs text-muted-foreground">
            {row.original.plannedPhase}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: t.overview.table.columns.status,
        cell: ({row}) => (
          <span className="whitespace-nowrap">
            <SourceStatusText status={row.original.status} />
          </span>
        ),
      },
    ],
    [t.categories, t.overview.table.columns],
  );

  const table = useTable<typeof features, SourceMetadata>({
    features,
    data: filteredData,
    columns,
  });

  const filterButtons: {id: 'all' | 'supported' | 'review'; label: string}[] = [
    {id: 'all', label: t.overview.table.filterAll},
    {id: 'supported', label: t.overview.table.filterCorsAllowed},
    {id: 'review', label: t.overview.table.filterNeedsReview},
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder={t.overview.table.searchPlaceholder}
            aria-label={t.overview.table.searchAria}
            className="h-8 ps-8 text-xs"
          />
        </div>

        <div
          role="group"
          aria-label={t.overview.table.corsFilterAria}
          className="flex items-center self-start rounded-md border border-border bg-muted/60 p-0.5 sm:self-auto"
        >
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setCorsFilter(btn.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                corsFilter === btn.id
                  ? 'bg-card text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <DataTableFrame>
        <DataTableEl>
          <DataTableHead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <DataTableHeaderCell key={header.id}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </DataTableHeaderCell>
                ))}
              </tr>
            ))}
          </DataTableHead>
          <DataTableBody>
            {table.getRowModel().rows.length === 0 ? (
              <DataTableRow>
                <DataTableCell
                  colSpan={columns.length}
                  className="py-8 text-center text-xs text-muted-foreground"
                >
                  {t.overview.table.emptyRow}
                </DataTableCell>
              </DataTableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <DataTableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <DataTableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </DataTableCell>
                  ))}
                </DataTableRow>
              ))
            )}
          </DataTableBody>
        </DataTableEl>
      </DataTableFrame>
    </div>
  );
}
