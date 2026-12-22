import type {LanguageMode} from '@/types/preferences';

export interface TranslationSchema {
  common: {
    brandName: string;
    tagline: string;
    phaseLabel: string;
    architectureLabel: string;
    skipToContent: string;
    close: string;
    done: string;
    backToOverview: string;
    returnToOverview: string;
    documentation: string;
    active: string;
    none: string;
    all: string;
    notConnected: string;
    registry: string;
    retryView: string;
    displayErrorTitle: string;
    notFoundTitle: string;
    notFoundDescription: string;
  };
  nav: {
    observatorySection: string;
    configurationSection: string;
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
    closeMenu: string;
    mobileNavTitle: string;
    mobileNavDescription: string;
    items: Record<
      | 'overview'
      | 'countries'
      | 'population'
      | 'airports'
      | 'aircraft'
      | 'surveillance'
      | 'infrastructure'
      | 'indicators'
      | 'settings',
      string
    >;
    descriptions: Record<
      | 'overview'
      | 'countries'
      | 'population'
      | 'airports'
      | 'aircraft'
      | 'surveillance'
      | 'infrastructure'
      | 'indicators'
      | 'settings',
      string
    >;
  };
  header: {
    searchPlaceholder: string;
    openSearch: string;
    sourcesCount: (connected: number, total: number) => string;
    sourcesTooltip: (connected: number, total: number) => string;
    viewSourcesAria: string;
    switchToLight: string;
    switchToDark: string;
    lightTheme: string;
    darkTheme: string;
    preferences: string;
  };
  searchDialog: {
    title: string;
    description: string;
    placeholder: string;
    modulesHeading: string;
    sourcesHeading: string;
    noResults: string;
    footerNote: string;
    escHint: string;
  };
  preferencesDialog: {
    title: string;
    description: string;
    languageLabel: string;
    appearanceLabel: string;
    unitsLabel: string;
    mapStyleLabel: string;
    coordsLabel: string;
    coordsDescription: string;
    allSettings: string;
    themes: Record<'dark' | 'light' | 'system', string>;
    units: Record<'metric' | 'imperial', string>;
    mapPresets: Record<'dark-matter' | 'positron' | 'graticule', string>;
  };
  overview: {
    title: string;
    description: string;
    inspectRegistry: string;
    preferencesButton: string;
    metrics: {
      countries: string;
      airports: string;
      aircraft: string;
      registeredSources: string;
      corsCompatible: (count: number) => string;
    };
    summary: {
      title: string;
      description: string;
      catalogedProviders: string;
      connectedAdapters: string;
      corsAllowed: string;
      noAuthRequired: string;
      architectureNotePrefix: string;
      architectureNoteSuffix: string;
    };
    updates: {
      title: string;
      description: string;
      emptyTitle: string;
      emptyDescription: string;
    };
    registrySection: {
      title: string;
      description: string;
    };
    table: {
      searchPlaceholder: string;
      searchAria: string;
      corsFilterAria: string;
      filterAll: string;
      filterCorsAllowed: string;
      filterNeedsReview: string;
      columns: {
        source: string;
        category: string;
        license: string;
        cors: string;
        phase: string;
        status: string;
      };
      emptyRow: string;
    };
    readiness: {
      title: string;
      description: string;
    };
  };
  map: {
    engineTitle: string;
    graticuleFallback: string;
    layersButton: string;
    resetView: string;
    initializing: string;
    unavailableTitle: string;
    unavailableDefault: string;
    webglUnavailable: string;
    retryMap: string;
    switchToGraticule: string;
    preparedLayersTitle: string;
    zeroActive: string;
    clusteringReady: string;
    canvasAria: string;
    presets: {
      'dark-matter': {label: string; shortLabel: string; description: string};
      positron: {label: string; shortLabel: string; description: string};
      graticule: {label: string; shortLabel: string; description: string};
    };
    layers: Record<string, string>;
  };
  status: {
    connected: string;
    connecting: string;
    empty: string;
    'rate-limited': string;
    'cors-blocked': string;
    error: string;
    unsupported: string;
    'not-configured': string;
    planned: string;
  };
  cors: {
    supported: string;
    partial: string;
    restricted: string;
    unknown: string;
  };
  categories: {
    geography: string;
    demographics: string;
    airports: string;
    aviation: string;
    surveillance: string;
    infrastructure: string;
    indicators: string;
    basemap: string;
  };
  settings: {
    title: string;
    description: string;
    resetDefaults: string;
    language: {
      title: string;
      description: string;
      options: Record<LanguageMode, {label: string; native: string; description: string}>;
    };
    appearance: {
      title: string;
      descriptionPrefix: string;
      themes: Record<'dark' | 'light' | 'system', {label: string; description: string}>;
      collapseSidebarTitle: string;
      collapseSidebarDescription: string;
    };
    mapDefaults: {
      title: string;
      description: string;
      offlineSafe: string;
      publicTiles: string;
      showCoordsTitle: string;
      showCoordsDescription: string;
    };
    units: {
      title: string;
      description: string;
      distanceLabel: string;
      metricLabel: string;
      imperialLabel: string;
      dateFormatLabel: string;
      dateFormats: Record<'medium' | 'iso' | 'relative', string>;
    };
    architecture: {
      title: string;
      description: string;
      executionModel: string;
      executionModelValue: string;
      backendProxy: string;
      databaseAuth: string;
      storage: string;
      storageValue: string;
      registeredSources: string;
      registeredSourcesValue: (total: number, connected: number) => string;
      corsCandidates: string;
      corsCandidatesValue: (supported: number, total: number) => string;
      statusBaseline: string;
      footnotePrefix: string;
      footnoteMiddle: string;
      footnoteSuffix: string;
    };
  };
  placeholder: {
    moduleScaffold: string;
    pendingTitle: (title: string, phase: string) => string;
    capabilitiesTitle: string;
    capabilitiesDescription: string;
    candidateSourcesTitle: string;
    candidateSourcesDescription: string;
    noCandidateSources: string;
  };
  modules: Record<
    | 'countries'
    | 'population'
    | 'airports'
    | 'aircraft'
    | 'surveillance'
    | 'infrastructure'
    | 'indicators',
    {
      title: string;
      subtitle: string;
      summary: string;
      plannedCapabilities: string[];
      architectureNotes: string;
    }
  >;
}

const en: TranslationSchema = {
  common: {
    brandName: 'Global Pulse',
    tagline: 'Open-Source Global Data Observatory',
    phaseLabel: 'Phase 01 · Foundation',
    architectureLabel: 'Frontend-only (zero backend)',
    skipToContent: 'Skip to main content',
    close: 'Close dialog',
    done: 'Done',
    backToOverview: 'Back to overview',
    returnToOverview: 'Return to overview',
    documentation: 'Documentation',
    active: 'Active',
    none: 'None',
    all: 'All',
    notConnected: 'Not connected',
    registry: 'Registry',
    retryView: 'Retry view',
    displayErrorTitle: 'Display error encountered',
    notFoundTitle: 'Route not found',
    notFoundDescription: 'The requested observatory route does not exist in this build.',
  },
  nav: {
    observatorySection: 'Observatory',
    configurationSection: 'Configuration',
    collapseSidebar: 'Collapse navigation',
    expandSidebar: 'Expand sidebar',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    mobileNavTitle: 'Global Pulse Navigation',
    mobileNavDescription: 'Navigate between observatory modules and settings.',
    items: {
      overview: 'Overview',
      countries: 'Countries',
      population: 'Population',
      airports: 'Airports',
      aircraft: 'Aircraft',
      surveillance: 'Surveillance',
      infrastructure: 'Infrastructure',
      indicators: 'Global Indicators',
      settings: 'Settings',
    },
    descriptions: {
      overview: 'Observatory workspace, map engine, and data source registry summary.',
      countries: 'Sovereign states, administrative boundaries, and geographic profiles.',
      population: 'Demographic distributions, urbanization, and historical growth.',
      airports: 'Civil aviation hubs, runways, ICAO/IATA codes, and regional coverage.',
      aircraft: 'Live ADS-B state vectors where browser-compatible public access permits.',
      surveillance: 'Publicly mapped camera locations sourced from open community registries.',
      infrastructure: 'Energy grids, submarine cables, transit corridors, and civic assets.',
      indicators: 'Macroeconomic, environmental, energy, and development time series.',
      settings: 'Language, appearance, map style preset, units, and local preferences.',
    },
  },
  header: {
    searchPlaceholder: 'Search modules or sources…',
    openSearch: 'Open global search',
    sourcesCount: (connected, total) => `${connected}/${total} sources`,
    sourcesTooltip: (connected, total) =>
      `${connected} connected of ${total} registered sources (Phase 01)`,
    viewSourcesAria: 'View registered data sources',
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
    lightTheme: 'Light theme',
    darkTheme: 'Dark theme',
    preferences: 'Preferences',
  },
  searchDialog: {
    title: 'Search Global Pulse',
    description: 'Jump to an observatory module or inspect registered public data sources.',
    placeholder: 'Filter modules or public data sources…',
    modulesHeading: 'Modules',
    sourcesHeading: 'Registered Sources',
    noResults: 'No matching modules or data sources found.',
    footerNote: 'Global entity search activates as API adapters are added.',
    escHint: 'Esc to close',
  },
  preferencesDialog: {
    title: 'Preferences',
    description: 'Stored locally in your browser via LocalStorage. No account required.',
    languageLabel: 'Language',
    appearanceLabel: 'Appearance',
    unitsLabel: 'Measurement Units',
    mapStyleLabel: 'Default Map Style',
    coordsLabel: 'Map coordinate readout',
    coordsDescription: 'Show pointer latitude, longitude, and zoom level.',
    allSettings: 'All settings',
    themes: {
      dark: 'Dark',
      light: 'Light',
      system: 'System',
    },
    units: {
      metric: 'Metric (km)',
      imperial: 'Imperial (mi)',
    },
    mapPresets: {
      'dark-matter': 'Dark',
      positron: 'Light',
      graticule: 'Graticule',
    },
  },
  overview: {
    title: 'Global Pulse Observatory',
    description:
      'An open-source, frontend-only workspace prepared to unify independent public APIs and open datasets inside one geospatial interface. No external live providers are queried in Phase 01, and no synthetic statistics are shown.',
    inspectRegistry: 'Inspect registry',
    preferencesButton: 'Preferences',
    metrics: {
      countries: 'Tracked Countries',
      airports: 'Mapped Airports',
      aircraft: 'Live Aircraft Vectors',
      registeredSources: 'Registered Sources',
      corsCompatible: (count) => `${count} CORS-compatible`,
    },
    summary: {
      title: 'Data Sources Summary',
      description: 'Metadata catalog readiness before connecting live providers.',
      catalogedProviders: 'Cataloged providers',
      connectedAdapters: 'Connected adapters',
      corsAllowed: 'Browser CORS allowed',
      noAuthRequired: 'No auth required',
      architectureNotePrefix: 'Each integration will be isolated in its own browser-only adapter under',
      architectureNoteSuffix: 'with strict Zod schema validation.',
    },
    updates: {
      title: 'Recent Data Updates',
      description: 'Last successful provider synchronization events.',
      emptyTitle: 'No updates recorded yet',
      emptyDescription:
        'Update timestamps will appear here once public API adapters begin executing in subsequent phases.',
    },
    registrySection: {
      title: 'Registered Data Sources',
      description:
        'Candidate public APIs and open datasets documented with licensing, CORS compatibility, and phase allocation.',
    },
    table: {
      searchPlaceholder: 'Filter registered sources…',
      searchAria: 'Filter registered data sources',
      corsFilterAria: 'Filter sources by CORS compatibility',
      filterAll: 'All',
      filterCorsAllowed: 'CORS allowed',
      filterNeedsReview: 'Needs review',
      columns: {
        source: 'Source',
        category: 'Category',
        license: 'License',
        cors: 'Browser CORS',
        phase: 'Phase',
        status: 'Status',
      },
      emptyRow: 'No registered sources match the current filter.',
    },
    readiness: {
      title: 'Foundation ready for Phase 02 data adapters',
      description:
        'Routing, MapLibre GL JS, Apache ECharts wrappers, TanStack Query, TanStack Table, Zod validation, and LocalStorage preferences are initialized. External provider adapters will be introduced incrementally in future phases.',
    },
  },
  map: {
    engineTitle: 'MapLibre GL Canvas',
    graticuleFallback: 'Graticule fallback active',
    layersButton: 'Layers',
    resetView: 'Reset map view',
    initializing: 'Initializing MapLibre GL engine…',
    unavailableTitle: 'Map canvas unavailable',
    unavailableDefault: 'Unable to create the MapLibre GL rendering context.',
    webglUnavailable:
      'WebGL is unavailable in this browser environment. MapLibre GL JS requires WebGL hardware or software rendering.',
    retryMap: 'Retry map',
    switchToGraticule: 'Switch to graticule',
    preparedLayersTitle: 'Prepared GeoJSON Layers',
    zeroActive: '0 active',
    clusteringReady: 'clustering ready',
    canvasAria: 'Interactive global map powered by MapLibre GL JS',
    presets: {
      'dark-matter': {
        label: 'Dark Matter',
        shortLabel: 'Dark Matter',
        description: 'Low-contrast dark vector basemap suited for geospatial overlays.',
      },
      positron: {
        label: 'Positron',
        shortLabel: 'Positron',
        description: 'Muted light cartography designed for dense data legibility.',
      },
      graticule: {
        label: 'Reference Graticule',
        shortLabel: 'Graticule',
        description: 'Self-contained coordinate grid requiring no external tile server.',
      },
    },
    layers: {
      'countries-boundaries': 'Country Boundaries',
      'airports-points': 'Civil Airports',
      'aircraft-vectors': 'Live Aircraft Vectors',
      'surveillance-nodes': 'Mapped Cameras',
      'infrastructure-assets': 'Infrastructure Network',
    },
  },
  status: {
    connected: 'Connected',
    connecting: 'Connecting',
    empty: 'Empty response',
    'rate-limited': 'Rate limited',
    'cors-blocked': 'CORS blocked',
    error: 'Error',
    unsupported: 'Unsupported',
    'not-configured': 'Ready (unlinked)',
    planned: 'Planned',
  },
  cors: {
    supported: 'CORS allowed',
    partial: 'Partial / unverified',
    restricted: 'Restricted',
    unknown: 'Needs evaluation',
  },
  categories: {
    geography: 'Geography',
    demographics: 'Demographics',
    airports: 'Airports',
    aviation: 'Aviation',
    surveillance: 'Surveillance',
    infrastructure: 'Infrastructure',
    indicators: 'Indicators',
    basemap: 'Basemap',
  },
  settings: {
    title: 'Settings',
    description:
      'Manage language, appearance, map defaults, and formatting preferences. All settings are persisted strictly in browser LocalStorage without accounts or servers.',
    resetDefaults: 'Reset defaults',
    language: {
      title: 'Language',
      description: 'Switch the interface between English (LTR) and Arabic (RTL).',
      options: {
        en: {
          label: 'English',
          native: 'English',
          description: 'Left-to-right interface layout.',
        },
        ar: {
          label: 'Arabic',
          native: 'العربية',
          description: 'Right-to-left Arabic interface layout.',
        },
      },
    },
    appearance: {
      title: 'Appearance',
      descriptionPrefix: 'Choose the default observatory theme stored under',
      themes: {
        dark: {label: 'Dark', description: 'Deep charcoal observatory default.'},
        light: {label: 'Light', description: 'High-contrast daylight workspace.'},
        system: {label: 'System', description: 'Follows operating system preference.'},
      },
      collapseSidebarTitle: 'Collapsed desktop sidebar',
      collapseSidebarDescription: 'Expand available viewport width for map and table analysis.',
    },
    mapDefaults: {
      title: 'Map Engine Defaults',
      description: 'Configure the open-source MapLibre GL JS basemap preset and coordinate overlays.',
      offlineSafe: 'Offline-safe',
      publicTiles: 'Public tiles',
      showCoordsTitle: 'Show cursor coordinates',
      showCoordsDescription: 'Display live latitude, longitude, and zoom level inside the map viewport.',
    },
    units: {
      title: 'Units & Formatting',
      description: 'Applies to reusable formatting utilities across future observatory modules.',
      distanceLabel: 'Distance & elevation units',
      metricLabel: 'Metric (km, m)',
      imperialLabel: 'Imperial (mi, ft)',
      dateFormatLabel: 'Timestamp display format',
      dateFormats: {
        medium: 'Medium (Dec 22, 2026)',
        iso: 'ISO (2026-12-22 10:30)',
        relative: 'Relative (2 hours ago)',
      },
    },
    architecture: {
      title: 'Architecture Profile',
      description: 'Verified Phase 01 runtime constraints.',
      executionModel: 'Execution model',
      executionModelValue: 'Frontend-only SPA',
      backendProxy: 'Backend / proxy',
      databaseAuth: 'Database / auth',
      storage: 'Preference storage',
      storageValue: 'LocalStorage',
      registeredSources: 'Registered sources',
      registeredSourcesValue: (total, connected) => `${total} (${connected} active)`,
      corsCandidates: 'CORS-friendly candidates',
      corsCandidatesValue: (supported, total) => `${supported} of ${total}`,
      statusBaseline: 'Status baseline',
      footnotePrefix: 'Public APIs without browser-compatible CORS headers cannot be queried directly from this architecture. Verify',
      footnoteMiddle: 'status per provider in',
      footnoteSuffix: '.',
    },
  },
  placeholder: {
    moduleScaffold: 'Module scaffold',
    pendingTitle: (title, phase) => `${title} integration pending (${phase})`,
    capabilitiesTitle: 'Planned Capabilities',
    capabilitiesDescription:
      'Scope prepared for implementation once the corresponding provider adapter is added.',
    candidateSourcesTitle: 'Candidate Public Data Sources',
    candidateSourcesDescription: 'Registered metadata only — no requests are issued during Phase 01.',
    noCandidateSources: 'Candidate providers will be evaluated before implementing this module.',
  },
  modules: {
    countries: {
      title: 'Countries',
      subtitle: 'Sovereign states, administrative codes, capitals, regions, and vector boundaries.',
      summary:
        'No country records are fetched yet. Phase 02 will connect independent public geography datasets and render country boundaries directly inside the MapLibre canvas.',
      plannedCapabilities: [
        'Searchable directory of countries using TanStack Table with ISO alpha-2/alpha-3 filters.',
        'Interactive choropleth and boundary selection on the MapLibre GL JS viewport.',
        'Country profile views showing official codes, currencies, languages, and regions.',
        'Schema-validated browser caching via TanStack Query and Zod.',
      ],
      architectureNotes:
        'Static Natural Earth geometry assets should be trimmed and bundled or fetched from a CORS-enabled mirror to avoid overloading community servers.',
    },
    population: {
      title: 'Population',
      subtitle: 'Demographic distributions, urbanization rates, and historical population time series.',
      summary:
        'No demographic statistics are displayed in Phase 01. Historical series and visualizations powered by Apache ECharts will be wired once the World Bank adapter is implemented.',
      plannedCapabilities: [
        'Multi-country historical population comparisons using Apache ECharts line and bar views.',
        'Urban versus rural distribution breakdowns with explicit reporting years and units.',
        'Sortable demographic index table with missing-value transparency.',
        'Source attribution linking directly to indicator definitions and methodology.',
      ],
      architectureNotes:
        'All figures will carry their provider observation year and licensing metadata rather than blending unattributed estimates.',
    },
    airports: {
      title: 'Airports',
      subtitle: 'Global civil airports, runways, elevations, and ICAO/IATA reference codes.',
      summary:
        'Airport catalogs and clustered point markers are deferred to Phase 04. The MapLibre layer utility already includes clustering configuration ready for civil aviation datasets.',
      plannedCapabilities: [
        'Client-side parsing and caching of public-domain airport CSV snapshots.',
        'Clustered GeoJSON point rendering on the MapLibre GL JS canvas.',
        'Filtering by airport type, region, scheduled service flag, and elevation unit preference.',
        'Runway specification table powered by TanStack Table.',
      ],
      architectureNotes:
        'Because global airport CSV datasets are multi-megabyte files, Phase 04 will parse records incrementally or inside a Web Worker to maintain UI responsiveness.',
    },
    aircraft: {
      title: 'Aircraft',
      subtitle: 'Live ADS-B aircraft state vectors where browser-compatible open access permits.',
      summary:
        'No live aircraft tracking or simulated flight telemetry is active. Phase 05 will evaluate CORS headers, anonymous quotas, and licensing terms before enabling optional viewport polling.',
      plannedCapabilities: [
        'Viewport-bounded state vector requests with explicit rate-limit backoff handling.',
        'Graceful fallback messaging when anonymous provider credit quotas are exhausted.',
        'Optional user-triggered refresh rather than aggressive background polling.',
        'Clear attribution and non-commercial usage notices directly alongside map layers.',
      ],
      architectureNotes:
        'Because Global Pulse has no backend proxy, aircraft tracking depends strictly on browser-allowed headers and provider-imposed anonymous rate limits.',
    },
    surveillance: {
      title: 'Surveillance',
      subtitle: 'Publicly mapped camera locations derived from open community tagging.',
      summary:
        'No camera coordinates or feeds are queried in Phase 01. Phase 06 will focus strictly on publicly contributed geospatial metadata (such as OpenStreetMap tags) with bounded queries.',
      plannedCapabilities: [
        'Viewport-restricted Overpass QL queries for publicly tagged surveillance nodes.',
        'Clustered density rendering in MapLibre GL JS with clear zoom-level thresholds.',
        'Metadata inspection showing tag provenance, mount type, and orientation when mapped.',
        'Respectful rate-limit controls preventing accidental bursts against public Overpass servers.',
      ],
      architectureNotes:
        'This module maps publicly documented location metadata only and will never embed unauthorized private streams or bypass provider restrictions.',
    },
    infrastructure: {
      title: 'Infrastructure',
      subtitle: 'Energy generation assets, transmission networks, ports, and communications corridors.',
      summary:
        'Global infrastructure layers will be integrated in Phase 07 once candidate static open datasets are evaluated for license compatibility, payload size, and browser memory impact.',
      plannedCapabilities: [
        'Line and point GeoJSON layers for power plants, substations, and major transit nodes.',
        'Fuel-mix and capacity summaries visualized with Apache ECharts.',
        'Asset provenance inspection displaying dataset vintage and open-data license.',
        'Client-side bounding box culling for smooth panning at global zoom levels.',
      ],
      architectureNotes:
        'Heavy vector datasets will require simplified geometries or static tiling strategies to keep the frontend-only bundle responsive.',
    },
    indicators: {
      title: 'Global Indicators',
      subtitle: 'Economic, environmental, energy, and human development open time-series datasets.',
      summary:
        'No indicator series are loaded yet. Phase 08 will provide interactive multi-series exploration using Apache ECharts backed by schema-validated public open-data endpoints.',
      plannedCapabilities: [
        'Unified indicator catalog spanning economy, emissions, energy, and development.',
        'Side-by-side multi-country chart comparisons with synchronized axis tooltips.',
        'Explicit missing-year gap handling so incomplete series are never interpolated silently.',
        'Client-side CSV/JSON export preserving original source citations and licenses.',
      ],
      architectureNotes:
        'Indicators will maintain strict unit labeling and original provider series identifiers to keep comparisons verifiable.',
    },
  },
};

const ar: TranslationSchema = {
  common: {
    brandName: 'Global Pulse',
    tagline: 'مرصد عالمي مفتوح المصدر للبيانات',
    phaseLabel: 'المرحلة 01 · التأسيس',
    architectureLabel: 'واجهة أمامية فقط (بدون خادم خلفي)',
    skipToContent: 'الانتقال إلى المحتوى الرئيسي',
    close: 'إغلاق النافذة',
    done: 'تم',
    backToOverview: 'العودة إلى النظرة العامة',
    returnToOverview: 'الرجوع إلى النظرة العامة',
    documentation: 'التوثيق الرسمي',
    active: 'مفعّل',
    none: 'لا يوجد',
    all: 'الكل',
    notConnected: 'غير متصل',
    registry: 'السجل',
    retryView: 'إعادة المحاولة',
    displayErrorTitle: 'حدث خطأ أثناء العرض',
    notFoundTitle: 'الصفحة غير موجودة',
    notFoundDescription: 'المسار المطلوب غير متوفر في هذا الإصدار من المرصد.',
  },
  nav: {
    observatorySection: 'المرصد',
    configurationSection: 'التهيئة',
    collapseSidebar: 'طي القائمة الجانبية',
    expandSidebar: 'توسيع القائمة الجانبية',
    openMenu: 'فتح قائمة التنقل',
    closeMenu: 'إغلاق قائمة التنقل',
    mobileNavTitle: 'التنقل في Global Pulse',
    mobileNavDescription: 'التنقل بين وحدات المرصد وصفحة الإعدادات.',
    items: {
      overview: 'نظرة عامة',
      countries: 'الدول',
      population: 'السكان',
      airports: 'المطارات',
      aircraft: 'الطائرات',
      surveillance: 'كاميرات المراقبة',
      infrastructure: 'البنية التحتية',
      indicators: 'المؤشرات العالمية',
      settings: 'الإعدادات',
    },
    descriptions: {
      overview: 'مساحة عمل المرصد ومحرك الخرائط وملخص سجل مصادر البيانات.',
      countries: 'الدول والحدود الإدارية والملفات الجغرافية الأساسية.',
      population: 'التوزيعات السكانية والتحضر والنمو التاريخي.',
      airports: 'المطارات المدنية والمدارج ورموز ICAO/IATA والتغطية الإقليمية.',
      aircraft: 'بيانات تتبع الطائرات الحية عند توفر وصول عام متوافق مع المتصفح.',
      surveillance: 'مواقع الكاميرات الموثقة علناً من قواعد بيانات مجتمعية مفتوحة.',
      infrastructure: 'شبكات الطاقة والكابلات البحرية وممرات النقل والأصول العامة.',
      indicators: 'سلاسل زمنية للاقتصاد والبيئة والطاقة والتنمية العالمية.',
      settings: 'اللغة والمظهر ونمط الخريطة والوحدات والتفضيلات المحلية.',
    },
  },
  header: {
    searchPlaceholder: 'ابحث في الوحدات أو المصادر…',
    openSearch: 'فتح البحث الشامل',
    sourcesCount: (connected, total) => `${connected}/${total} مصادر`,
    sourcesTooltip: (connected, total) =>
      `${connected} متصل من أصل ${total} مصادر مسجلة (المرحلة 01)`,
    viewSourcesAria: 'عرض مصادر البيانات المسجلة',
    switchToLight: 'التبديل إلى الوضع الفاتح',
    switchToDark: 'التبديل إلى الوضع الداكن',
    lightTheme: 'الوضع الفاتح',
    darkTheme: 'الوضع الداكن',
    preferences: 'التفضيلات',
  },
  searchDialog: {
    title: 'البحث في Global Pulse',
    description: 'الانتقال السريع إلى إحدى وحدات المرصد أو تصفح مصادر البيانات المسجلة.',
    placeholder: 'صفِّ الوحدات أو مصادر البيانات العامة…',
    modulesHeading: 'الوحدات',
    sourcesHeading: 'المصادر المسجلة',
    noResults: 'لم يتم العثور على وحدات أو مصادر مطابقة.',
    footerNote: 'يتفعل البحث الشامل في البيانات عند إضافة محولات الواجهات البرمجية.',
    escHint: 'Esc للإغلاق',
  },
  preferencesDialog: {
    title: 'التفضيلات',
    description: 'تُحفظ التفضيلات محلياً في متصفحك عبر LocalStorage دون الحاجة لحساب.',
    languageLabel: 'اللغة',
    appearanceLabel: 'المظهر',
    unitsLabel: 'وحدات القياس',
    mapStyleLabel: 'نمط الخريطة الافتراضي',
    coordsLabel: 'عرض إحداثيات الخريطة',
    coordsDescription: 'إظهار خط العرض وخط الطول ومستوى التكبير للمؤشر.',
    allSettings: 'جميع الإعدادات',
    themes: {
      dark: 'داكن',
      light: 'فاتح',
      system: 'النظام',
    },
    units: {
      metric: 'متري (كم)',
      imperial: 'إمبراطوري (ميل)',
    },
    mapPresets: {
      'dark-matter': 'داكن',
      positron: 'فاتح',
      graticule: 'شبكة إحداثيات',
    },
  },
  overview: {
    title: 'مرصد Global Pulse',
    description:
      'مساحة عمل مفتوحة المصدر وتعمل كلياً على الواجهة الأمامية لدمج واجهات البرمجة العامة والبيانات المفتوحة في منصة جغرافية موحدة. لا يتم الاتصال بأي مزود خارجي في المرحلة 01 ولا تُعرض أي إحصاءات مصطنعة.',
    inspectRegistry: 'استعراض السجل',
    preferencesButton: 'التفضيلات',
    metrics: {
      countries: 'الدول المتابعة',
      airports: 'المطارات الموثقة',
      aircraft: 'الطائرات المتتبعة',
      registeredSources: 'المصادر المسجلة',
      corsCompatible: (count) => `${count} متوافق مع CORS`,
    },
    summary: {
      title: 'ملخص مصادر البيانات',
      description: 'جاهزية سجل البيانات الوصفية قبل ربط المزودين الفعليين.',
      catalogedProviders: 'المزودون المسجلون',
      connectedAdapters: 'المحولات المتصلة',
      corsAllowed: 'متوافق مع CORS',
      noAuthRequired: 'بدون مصادقة',
      architectureNotePrefix: 'سيتم عزل كل تكامل في محول مستقل داخل المتصفح ضمن',
      architectureNoteSuffix: 'مع تحقق صارم باستخدام مخططات Zod.',
    },
    updates: {
      title: 'أحدث التحديثات',
      description: 'سجل آخر عمليات المزامنة الناجحة مع مزودي البيانات.',
      emptyTitle: 'لا توجد تحديثات مسجلة بعد',
      emptyDescription:
        'ستظهر الطوابع الزمنية للتحديثات هنا بمجرد بدء تشغيل محولات واجهات البيانات العامة في المراحل القادمة.',
    },
    registrySection: {
      title: 'مصادر البيانات المسجلة',
      description:
        'الواجهات البرمجية العامة والبيانات المفتوحة المرشحة مع التراخيص وحالة CORS والمرحلة المخططة.',
    },
    table: {
      searchPlaceholder: 'صفِّ المصادر المسجلة…',
      searchAria: 'تصفية مصادر البيانات المسجلة',
      corsFilterAria: 'تصفية المصادر حسب توافق CORS',
      filterAll: 'الكل',
      filterCorsAllowed: 'CORS مسموح',
      filterNeedsReview: 'يحتاج مراجعة',
      columns: {
        source: 'المصدر',
        category: 'الفئة',
        license: 'الترخيص',
        cors: 'توافق CORS',
        phase: 'المرحلة',
        status: 'الحالة',
      },
      emptyRow: 'لا توجد مصادر مسجلة تطابق معايير التصفية الحالية.',
    },
    readiness: {
      title: 'الأساس جاهز لمحولات بيانات المرحلة 02',
      description:
        'تم تهيئة التوجيه ومحرك MapLibre GL JS ومغلف Apache ECharts وTanStack Query وTanStack Table والتحقق عبر Zod وتفضيلات LocalStorage. ستُضاف المحولات الخارجية تدريجياً في المراحل اللاحقة.',
    },
  },
  map: {
    engineTitle: 'خريطة MapLibre GL',
    graticuleFallback: 'شبكة الإحداثيات الاحتياطية نشطة',
    layersButton: 'الطبقات',
    resetView: 'إعادة ضبط العرض',
    initializing: 'جارٍ تهيئة محرك MapLibre GL…',
    unavailableTitle: 'الخريطة غير متاحة',
    unavailableDefault: 'تعذر إنشاء سياق العرض الخاص بمحرك MapLibre GL.',
    webglUnavailable:
      'تقنية WebGL غير متاحة في بيئة هذا المتصفح. يتطلب MapLibre GL JS دعماً لـ WebGL.',
    retryMap: 'إعادة المحاولة',
    switchToGraticule: 'التبديل لشبكة الإحداثيات',
    preparedLayersTitle: 'طبقات GeoJSON الجاهزة',
    zeroActive: '0 نشطة',
    clusteringReady: 'التجميع جاهز',
    canvasAria: 'خريطة عالمية تفاعلية مدعومة بمحرك MapLibre GL JS',
    presets: {
      'dark-matter': {
        label: 'Dark Matter (داكن)',
        shortLabel: 'Dark Matter',
        description: 'خريطة أساسية داكنة منخفضة التباين مناسبة للطبقات الجغرافية.',
      },
      positron: {
        label: 'Positron (فاتح)',
        shortLabel: 'Positron',
        description: 'خريطة فاتحة هادئة مصممة لوضوح البيانات الكثيفة.',
      },
      graticule: {
        label: 'شبكة الإحداثيات المرجعية',
        shortLabel: 'الشبكة',
        description: 'شبكة خطوط طول وعرض مدمجة لا تعتمد على أي خادم خرائط خارجي.',
      },
    },
    layers: {
      'countries-boundaries': 'حدود الدول',
      'airports-points': 'المطارات المدنية',
      'aircraft-vectors': 'مواقع الطائرات الحية',
      'surveillance-nodes': 'الكاميرات الموثقة',
      'infrastructure-assets': 'شبكة البنية التحتية',
    },
  },
  status: {
    connected: 'متصل',
    connecting: 'جارٍ الاتصال',
    empty: 'استجابة فارغة',
    'rate-limited': 'تجاوز الحد المسموح',
    'cors-blocked': 'محجوب بـ CORS',
    error: 'خطأ',
    unsupported: 'غير مدعوم',
    'not-configured': 'جاهز (غير مرتبط)',
    planned: 'مخطط',
  },
  cors: {
    supported: 'CORS مسموح',
    partial: 'جزئي / غير متحقق',
    restricted: 'مقيد',
    unknown: 'يتطلب تقييماً',
  },
  categories: {
    geography: 'الجغرافيا',
    demographics: 'السكان',
    airports: 'المطارات',
    aviation: 'الطيران',
    surveillance: 'المراقبة',
    infrastructure: 'البنية التحتية',
    indicators: 'المؤشرات',
    basemap: 'خريطة الأساس',
  },
  settings: {
    title: 'الإعدادات',
    description:
      'تحكم في اللغة والمظهر وإعدادات الخريطة وتنسيق البيانات. تُحفظ جميع الإعدادات محلياً في المتصفح عبر LocalStorage بدون حسابات أو خوادم.',
    resetDefaults: 'استعادة الافتراضي',
    language: {
      title: 'اللغة',
      description: 'التبديل بين اللغة الإنكليزية (من اليسار لليمين) والعربية (من اليمين لليسار).',
      options: {
        en: {
          label: 'English',
          native: 'English',
          description: 'واجهة إنكليزية باتجاه من اليسار إلى اليمين (LTR).',
        },
        ar: {
          label: 'العربية',
          native: 'العربية',
          description: 'واجهة عربية كاملة باتجاه من اليمين إلى اليسار (RTL).',
        },
      },
    },
    appearance: {
      title: 'المظهر',
      descriptionPrefix: 'اختر مظهر المرصد الافتراضي المحفوظ في',
      themes: {
        dark: {label: 'داكن', description: 'الخلفية الفحمية الافتراضية للمرصد.'},
        light: {label: 'فاتح', description: 'مساحة عمل نهارية عالية الوضوح.'},
        system: {label: 'النظام', description: 'يتبع تفضيل نظام التشغيل تلقائياً.'},
      },
      collapseSidebarTitle: 'طي القائمة الجانبية على سطح المكتب',
      collapseSidebarDescription: 'توسيع مساحة العرض لتحليل الخرائط والجداول.',
    },
    mapDefaults: {
      title: 'إعدادات محرك الخرائط',
      description: 'تهيئة نمط الخريطة الأساسي مفتوح المصدر MapLibre GL JS وإظهار الإحداثيات.',
      offlineSafe: 'يعمل دون إنترنت',
      publicTiles: 'خرائط عامة',
      showCoordsTitle: 'إظهار إحداثيات المؤشر',
      showCoordsDescription: 'عرض خط العرض والطول ومستوى التكبير داخل الخريطة.',
    },
    units: {
      title: 'الوحدات والتنسيق',
      description: 'تُطبق على أدوات التنسيق المشتركة في جميع وحدات المرصد القادمة.',
      distanceLabel: 'وحدات المسافة والارتفاع',
      metricLabel: 'متري (كم، م)',
      imperialLabel: 'إمبراطوري (ميل، قدم)',
      dateFormatLabel: 'تنسيق عرض التواريخ',
      dateFormats: {
        medium: 'متوسط (22 ديسمبر 2026)',
        iso: 'ISO (2026-12-22 10:30)',
        relative: 'نسبي (منذ ساعتين)',
      },
    },
    architecture: {
      title: 'ملف البنية المعمارية',
      description: 'قيود التشغيل المعتمدة في المرحلة 01.',
      executionModel: 'نموذج التشغيل',
      executionModelValue: 'تطبيق واجهة أمامية فقط',
      backendProxy: 'خادم خلفي / وسيط',
      databaseAuth: 'قاعدة بيانات / مصادقة',
      storage: 'تخزين التفضيلات',
      storageValue: 'LocalStorage محلياً',
      registeredSources: 'المصادر المسجلة',
      registeredSourcesValue: (total, connected) => `${total} (${connected} نشط)`,
      corsCandidates: 'مصادر متوافقة مع CORS',
      corsCandidatesValue: (supported, total) => `${supported} من ${total}`,
      statusBaseline: 'الحالة المرجعية',
      footnotePrefix: 'لا يمكن الاستعلام مباشرة من هذه البنية عن الواجهات التي تفتقر لترويسات CORS متوافقة مع المتصفح. راجع حالة',
      footnoteMiddle: 'لكل مزود في',
      footnoteSuffix: '.',
    },
  },
  placeholder: {
    moduleScaffold: 'هيكل وحدة قيد التجهيز',
    pendingTitle: (title, phase) => `تكامل وحدة ${title} قيد الانتظار (${phase})`,
    capabilitiesTitle: 'الإمكانيات المخططة',
    capabilitiesDescription: 'النطاق المعد للتنفيذ بمجرد إضافة محول مزود البيانات المختص.',
    candidateSourcesTitle: 'مصادر البيانات العامة المرشحة',
    candidateSourcesDescription: 'بيانات وصفية مسجلة فقط — لا تُرسل أي طلبات في المرحلة 01.',
    noCandidateSources: 'سيتم تقييم المزودين المرشحين قبل تنفيذ هذه الوحدة.',
  },
  modules: {
    countries: {
      title: 'الدول',
      subtitle: 'الدول ذات السيادة والرموز الإدارية والعواصم والأقاليم والحدود الجغرافية.',
      summary:
        'لم يتم جلب بيانات الدول بعد. ستربط المرحلة 02 مجموعات البيانات الجغرافية المفتوحة وتعرض حدود الدول مباشرة داخل خريطة MapLibre.',
      plannedCapabilities: [
        'دليل قابل للبحث للدول عبر TanStack Table مع تصفية برموز ISO alpha-2/alpha-3.',
        'تلوين تفاعلي وتحديد للحدود الجغرافية داخل عرض MapLibre GL JS.',
        'صفحات تعريفية للدول تشمل الرموز الرسمية والعملات واللغات والمناطق.',
        'تخزين مؤقت متحقق منه بالمخططات عبر TanStack Query وZod.',
      ],
      architectureNotes:
        'يُنصح بتقليص ملفات Natural Earth الثابتة وحزمها أو استضافتها على مرآة تدعم CORS لتجنب الضغط على الخوادم المجتمعية.',
    },
    population: {
      title: 'السكان',
      subtitle: 'التوزيعات السكانية ومعدلات التحضر والسلاسل الزمنية التاريخية للسكان.',
      summary:
        'لا تُعرض أي إحصاءات سكانية في المرحلة 01. سيتم ربط السلاسل الزمنية والمخططات عبر Apache ECharts فور إضافة محول بيانات البنك الدولي.',
      plannedCapabilities: [
        'مقارنات سكانية تاريخية متعددة الدول باستخدام مخططات Apache ECharts.',
        'تفاصيل التوزيع الحضري مقابل الريفي مع إظهار سنة الرصد والوحدات بوضوح.',
        'جدول مؤشرات ديموغرافية قابل للفرز مع شفافية تامة للقيم المفقودة.',
        'إسناد واضح للمصادر يربط مباشرة بتعريف المؤشر ومنهجيته.',
      ],
      architectureNotes:
        'ستحمل جميع الأرقام سنة الرصد الأصلية وتفاصيل الترخيص بدلاً من دمج تقديرات غير موثقة.',
    },
    airports: {
      title: 'المطارات',
      subtitle: 'المطارات المدنية العالمية والمدارج والارتفاعات ورموز ICAO/IATA المرجعية.',
      summary:
        'تم تأجيل فهارس المطارات وعلامات التجميع إلى المرحلة 04. تتضمن أداة طبقات MapLibre بالفعل إعدادات التجميع الجاهزة لبيانات الطيران المدني.',
      plannedCapabilities: [
        'تحليل وتخزين مؤقت محلياً لملفات CSV العامة الخاصة بالمطارات.',
        'عرض نقاط GeoJSON مجمعة داخل خريطة MapLibre GL JS.',
        'التصفية حسب نوع المطار والمنطقة والخدمة المجدولة ووحدة الارتفاع.',
        'جدول مواصفات المدارج باستخدام TanStack Table.',
      ],
      architectureNotes:
        'نظراً لكبر حجم ملفات CSV العالمية للمطارات، ستعالج المرحلة 04 البيانات تدريجياً أو عبر Web Worker للحفاظ على سلاسة الواجهة.',
    },
    aircraft: {
      title: 'الطائرات',
      subtitle: 'متجهات حالة الطائرات الحية (ADS-B) حيثما يسمح الوصول المفتوح المتوافق مع المتصفح.',
      summary:
        'لا يوجد تتبع حي أو محاكاة لحركة الطيران حالياً. ستقيّم المرحلة 05 ترويسات CORS والحصص المجانية وشروط الترخيص قبل تفعيل التحديث الاختياري.',
      plannedCapabilities: [
        'طلبات محدودة بنطاق الخريطة مع التعامل الواضح مع حدود المعدل (Rate Limits).',
        'رسائل بديلة واضحة عند استنفاد الحصة المجهولة للمزود.',
        'تحديث يدوي اختياري بدلاً من الاستطلاع الخلفي المكثف.',
        'إظهار الإسناد وشروط الاستخدام غير التجاري بوضوح بجانب طبقات الخريطة.',
      ],
      architectureNotes:
        'بما أن Global Pulse لا يملك خادماً وسيطاً، يعتمد تتبع الطائرات كلياً على ما يسمح به المتصفح وحدود المزود.',
    },
    surveillance: {
      title: 'كاميرات المراقبة',
      subtitle: 'مواقع الكاميرات الموثقة علناً من بيانات الوسوم المجتمعية المفتوحة.',
      summary:
        'لا يتم الاستعلام عن أي مواقع أو بثوث للكاميرات في المرحلة 01. ستركز المرحلة 06 حصراً على البيانات الجغرافية الوصفية المنشورة علناً مثل وسوم OpenStreetMap.',
      plannedCapabilities: [
        'استعلامات Overpass QL مقيدة بنطاق العرض الحالي للوسوم العامة فقط.',
        'عرض كثافة مجمعة داخل MapLibre GL JS مع مستويات تكبير واضحة.',
        'معاينة البيانات الوصفية مثل مصدر الوسم ونوع التثبيت والاتجاه عند توفره.',
        'ضوابط معدل طلبات مسؤولة لتفادي إرهاق خوادم Overpass العامة.',
      ],
      architectureNotes:
        'تعرض هذه الوحدة بيانات مواقع موثقة علناً فقط ولن تقوم أبداً بتضمين بثوث خاصة غير مصرح بها.',
    },
    infrastructure: {
      title: 'البنية التحتية',
      subtitle: 'محطات الطاقة وشبكات النقل والموانئ وممرات الاتصالات العالمية.',
      summary:
        'سيتم دمج طبقات البنية التحتية في المرحلة 07 بعد تقييم توافق التراخيص وأحجام الملفات وأثرها على ذاكرة المتصفح.',
      plannedCapabilities: [
        'طبقات GeoJSON خطية ونقطية لمحطات الطاقة والمحولات وعقد النقل الرئيسية.',
        'ملخصات مزيج الوقود والقدرة الإنتاجية باستخدام Apache ECharts.',
        'إظهار سنة الإصدار والترخيص لكل أصل معروض.',
        'تصفية مكانية محلية لضمان سلاسة التحريك عند التكبير العالمي.',
      ],
      architectureNotes:
        'ستتطلب البيانات الشعاعية الكبيرة تبسيط الهندسات أو تجزئتها للحفاظ على خفة التطبيق.',
    },
    indicators: {
      title: 'المؤشرات العالمية',
      subtitle: 'سلاسل زمنية مفتوحة للاقتصاد والبيئة والطاقة والتنمية البشرية.',
      summary:
        'لم يتم تحميل أي سلاسل مؤشرات بعد. ستوفر المرحلة 08 استكشافاً تفاعلياً متعدد السلاسل باستخدام Apache ECharts بالاعتماد على مصادر بيانات مفتوحة متحقق منها.',
      plannedCapabilities: [
        'كتالوج مؤشرات موحد يشمل الاقتصاد والانبعاثات والطاقة والتنمية.',
        'مقارنات رسومية جانبية بين الدول مع تلميحات متزامنة للمحاور.',
        'إظهار واضح للسنوات المفقودة دون ملء الفجوات تقديرياً بصمت.',
        'تصدير CSV/JSON من المتصفح مع الحفاظ على الاستشهاد بالمصدر والترخيص.',
      ],
      architectureNotes:
        'ستحافظ المؤشرات على دقة الوحدات ومعرّفات السلاسل الأصلية لضمان قابلية التحقق من المقارنات.',
    },
  },
};

export const TRANSLATIONS: Record<LanguageMode, TranslationSchema> = {
  en,
  ar,
};
