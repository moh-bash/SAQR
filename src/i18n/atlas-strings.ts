import type {LanguageMode} from '@/types/preferences';

export interface AtlasStrings {
  searchPlaceholder: string;
  searchNoResults: string;
  clickCountryHint: string;
  resetView: string;
  closePanel: string;
  refreshAircraft: string;
  refreshShips: string;
  dock: {
    layers: string;
    filters: string;
    aircraft: string;
    ships: string;
    compare: string;
    sources: string;
    settings: string;
  };
  layers: {
    title: string;
    subtitle: string;
    boundaries: {label: string; desc: string};
    terminator: {label: string; desc: string};
    radar: {label: string; desc: string};
    wind: {label: string; desc: string};
    radio: {label: string; desc: string};
    cameras: {label: string; desc: string};
    aircraft: {label: string; desc: string};
    ships: {label: string; desc: string};
    earthquakes: {label: string; desc: string};
    disasters: {label: string; desc: string};
    satellites: {label: string; desc: string};
    cables: {label: string; desc: string};
    powerPlants: {label: string; desc: string};
    airports: {label: string; desc: string};
    ports: {label: string; desc: string};
    heritage: {label: string; desc: string};
    biodiversity: {label: string; desc: string};
    satelliteImagery: {label: string; desc: string};
    adminBoundaries: {label: string; desc: string};
    seamap: {label: string; desc: string};
    railways: {label: string; desc: string};
    terrain: {label: string; desc: string};
    topo: {label: string; desc: string};
    nightLights: {label: string; desc: string};
    jetStream: {label: string; desc: string};
    waqiAqi: {label: string; desc: string};
    activeFires: {label: string; desc: string};
    owmWeather: {label: string; desc: string};
    evChargers: {label: string; desc: string};
    basemap: string;
    loading: string;
    activeCount: (n: number) => string;
    aircraftHint: string;
    shipsHint: string;
    streamConnecting: string;
    streamConnected: string;
    streamWaiting: string;
    streamError: string;
    errorFetch: string;
  };
  filters: {
    title: string;
    subtitle: string;
    regionLabel: string;
    regions: Record<'all' | 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania', string>;
    countriesListTitle: string;
    showingCountries: (count: number) => string;
    coordsToggle: string;
  };
  inspector: {
    tabs: {
      info: string;
      weather: string;
      prayer: string;
      onthisday: string;
      travel: string;
      economy: string;
      military: string;
      books: string;
      heritage: string;
      infra: string;
      food: string;
      videos: string;
      news: string;
      radio: string;
      cameras: string;
    };
    officialName: string;
    capital: string;
    population: string;
    area: string;
    region: string;
    subregion: string;
    codes: string;
    languages: string;
    currencies: string;
    timezones: string;
    coordinates: string;
    borders: string;
    noBorders: string;
    unMember: string;
    independent: string;
    landlocked: string;
    coastal: string;
    geographyStatus: string;
    callingCode: string;
    tld: string;
    olympicCode: string;
    demonym: string;
    headOfState: string;
    headOfGovernment: string;
    drivingSide: string;
    governmentForm: string;
    nationalAnthem: string;
    motto: string;
    inceptionDate: string;
    officialWebsite: string;
    wikipediaLink: string;
    loadingDetails: string;
    openDataSourceNote: string;
    yes: string;
    no: string;
    flyTo: string;
    openInMaps: string;
    loadingCountry: string;
    countryNotFound: string;
    radioLoading: string;
    radioEmpty: string;
    radioError: string;
    radioFilterPlaceholder: string;
    radioCount: (n: number) => string;
    play: string;
    pause: string;
    stop: string;
    liveRadioStreamError: string;
    nowPlaying: string;
    buffering: string;
    camerasLoading: string;
    camerasError: string;
    camerasFilterPlaceholder: string;
    camerasCount: (n: number) => string;
    camerasEmptyCountry: string;
    camerasSupportedNote: string;
    camerasOpenSourceNotice: string;
    cameraStreamError: string;
    cameraRetry: string;
    cameraRefresh: string;
    cameraFocus: string;
    cameraOpenExternal: string;
    indicatorsLoading: string;
    indicatorsEmpty: string;
    indicatorsSource: string;
    indicatorLabels: {
      gdp: string;
      gdpPerCapita: string;
      gdpGrowth: string;
      inflation: string;
      unemployment: string;
      exportsPctGdp: string;
      lifeExpectancy: string;
      internetUsers: string;
      urbanPopulation: string;
    };
    economySectionTitle: string;
    socialSectionTitle: string;
    leadershipSectionTitle: string;
    profileSectionTitle: string;
    aircraftTitle: string;
    altitude: string;
    speed: string;
    heading: string;
    squawk: string;
    aircraftType: string;
    registration: string;
    icaoHex: string;
    source: string;
    origin: string;
    airline: string;
    model: string;
    manufacturer: string;
    owner: string;
    verticalRate: string;
    climbing: string;
    descending: string;
    levelFlight: string;
    focusRoute: string;
    loadingRoute: string;
    noRouteFound: string;
    vesselTitle: string;
    mmsi: string;
    shipType: string;
    destination: string;
    course: string;
    flag: string;
    navStatus: string;
    imo: string;
    callSign: string;
    eta: string;
    draught: string;
    dimensions: string;
    lastUpdated: string;
    secondsAgo: (n: number) => string;
    justNow: string;
    dataSource: string;
    knots: string;
    feet: string;
    meters: string;
    fpm: string;
    kmh: string;
    unknown: string;
    balticHub: string;
    channelHub: string;
    suezHub: string;
    gibraltarHub: string;
    singaporeHub: string;
  };
  sources: {
    title: string;
    subtitle: string;
    noBackendNote: string;
  };
}

export const ATLAS_STRINGS: Record<LanguageMode, AtlasStrings> = {
  en: {
    searchPlaceholder: 'Search country, capital, or ISO code…',
    searchNoResults: 'No matching countries found.',
    clickCountryHint: 'Click any country on the map to inspect details, economy & local radio.',
    resetView: 'Reset view',
    closePanel: 'Close panel',
    refreshAircraft: 'Refresh aircraft',
    refreshShips: 'Refresh stream',
    dock: {
      layers: 'Layers',
      filters: 'Filters',
      aircraft: 'Aircraft',
      ships: 'Ships',
      compare: 'Compare',
      sources: 'Sources',
      settings: 'Settings',
    },
    layers: {
      title: 'Map Layers',
      subtitle: 'Toggle live open-data feeds directly on the globe.',
      boundaries: {
        label: 'Country Boundaries',
        desc: 'Interactive Natural Earth polygons (bundled, instant).',
      },
      terminator: {
        label: 'Day / Night Terminator',
        desc: 'Real-time UTC solar shadow & twilight line (zero API).',
      },
      radar: {
        label: 'Live Rain & Cloud Radar',
        desc: 'Animated precipitation radar tiles (RainViewer).',
      },
      wind: {
        label: 'Wind, Dust & Air Quality',
        desc: 'Live wind vectors, PM2.5, dust & AQI grid (Open-Meteo).',
      },
      radio: {
        label: 'Selected Country Radio Pins',
        desc: 'Shows geotagged stations on the map for the currently selected country.',
      },
      cameras: {
        label: 'Selected Country Public Cameras',
        desc: 'Shows open-data municipal & traffic cameras for the selected country.',
      },
      aircraft: {
        label: 'Live Aircraft',
        desc: 'ADS-B traffic near map center (adsb.fi / adsb.lol).',
      },
      ships: {
        label: 'Live Ships (AIS)',
        desc: 'Digitraffic Baltic live feed + Open Waters WebSocket.',
      },
      earthquakes: {
        label: 'Earthquakes (USGS)',
        desc: 'Live global seismic events from the past 24 hours.',
      },
      disasters: {
        label: 'Natural Disasters (NASA EONET)',
        desc: 'Active wildfires, storms, volcanoes & severe events.',
      },
      satellites: {
        label: 'Active Satellites (ISS, Hubble, Starlink)',
        desc: 'Real-time TLE propagation via satellite.js with orbital tracks.',
      },
      cables: {
        label: 'Submarine Internet Cables',
        desc: 'Global undersea fiber-optic telecommunications network.',
      },
      powerPlants: {
        label: 'Major Power Plants (WRI)',
        desc: 'World’s 600 largest plants by capacity (MW) & fuel.',
      },
      airports: {
        label: 'Major Airports',
        desc: 'International hubs with IATA & ICAO codes (Natural Earth).',
      },
      ports: {
        label: 'Major Seaports',
        desc: 'Global maritime ports and harbors (Natural Earth).',
      },
      heritage: {
        label: 'UNESCO World Heritage Sites',
        desc: '1,270+ cultural & natural landmarks with photos (AR/EN).',
      },
      biodiversity: {
        label: 'Biodiversity Sightings (GBIF)',
        desc: 'Recent geotagged wildlife & plant observations worldwide.',
      },
      satelliteImagery: {
        label: 'Seasonal Satellite Imagery (NASA GIBS)',
        desc: 'Monthly vegetation (NDVI), snow, true color, sea temp, dust & clouds.',
      },
      adminBoundaries: {
        label: 'Provinces & Regions (ADM1)',
        desc: 'Sub-national administrative boundaries for the selected country (geoBoundaries).',
      },
      seamap: {
        label: 'Maritime Routes & Seamarks',
        desc: 'Buoys, beacons, harbors & shipping lanes (OpenSeaMap).',
      },
      railways: {
        label: 'Railways Network',
        desc: 'Global rail lines, high-speed rail & metro tracks (OpenRailwayMap).',
      },
      terrain: {
        label: '3D Hillshade Relief',
        desc: 'Elevation shading decoded live from AWS Terrain Tiles.',
      },
      topo: {
        label: 'Topographic Contours',
        desc: 'Elevation contour lines & physical relief (OpenTopoMap).',
      },
      nightLights: {
        label: 'Night Lights (Light Pollution)',
        desc: 'Global illuminated urban footprint (NASA VIIRS Black Marble).',
      },
      jetStream: {
        label: 'Pressure & Jet Stream (250 hPa)',
        desc: 'Sea-level pressure (hPa) & upper-air wind currents (Open-Meteo).',
      },
      waqiAqi: {
        label: 'Global Air Quality Stations',
        desc: 'Real-time ground AQI sensors worldwide (WAQI / AQICN).',
      },
      activeFires: {
        label: 'Active Wildfires (Thermal)',
        desc: 'Near real-time VIIRS hotspots & FRP (NASA FIRMS).',
      },
      owmWeather: {
        label: 'Live Weather Tiles (OWM)',
        desc: 'Precipitation, clouds, pressure & wind layers (OpenWeatherMap).',
      },
      evChargers: {
        label: 'EV Charging Stations',
        desc: 'Public electric vehicle chargers in view (OpenChargeMap).',
      },
      basemap: 'Basemap Style',
      loading: 'Loading…',
      activeCount: (n) => `${n} loaded`,
      aircraftHint: 'Zoom or pan over a region, or click a corridor above, to load live aircraft.',
      shipsHint: 'Click any vessel for destination, ETA, flag & specs. Use hubs above to jump to busy waters.',
      streamConnecting: 'Connecting to AIS stream…',
      streamConnected: 'Connected — waiting for vessels in view',
      streamWaiting: 'No vessels reported in this viewport yet.',
      streamError: 'Live AIS stream currently unavailable in this browser.',
      errorFetch: 'Unable to load feed (rate limit or CORS).',
    },
    filters: {
      title: 'Filters & Regions',
      subtitle: 'Filter countries and jump quickly across regions.',
      regionLabel: 'Region',
      regions: {
        all: 'All',
        Africa: 'Africa',
        Americas: 'Americas',
        Asia: 'Asia',
        Europe: 'Europe',
        Oceania: 'Oceania',
      },
      countriesListTitle: 'Countries',
      showingCountries: (count) => `${count} shown`,
      coordsToggle: 'Show cursor coordinates',
    },
    inspector: {
      tabs: {
        info: 'Overview',
        weather: 'Weather',
        prayer: 'Prayer',
        onthisday: 'History',
        travel: 'Travel',
        economy: 'Economy',
        military: 'Defense',
        books: 'Books',
        heritage: 'Heritage',
        infra: 'Ports & Airports',
        food: 'Cuisine',
        videos: 'Videos',
        news: 'News',
        radio: 'Radio',
        cameras: 'Cameras',
      },
      officialName: 'Official name',
      capital: 'Capital',
      population: 'Population',
      area: 'Area',
      region: 'Region',
      subregion: 'Subregion',
      codes: 'ISO Codes',
      languages: 'Languages',
      currencies: 'Currencies',
      timezones: 'Timezones',
      coordinates: 'Coordinates',
      borders: 'Neighboring countries',
      noBorders: 'No land borders',
      unMember: 'UN Member',
      independent: 'Sovereign',
      landlocked: 'Landlocked',
      coastal: 'Coastal',
      geographyStatus: 'Coastline status',
      callingCode: 'Calling code',
      tld: 'Internet TLD',
      olympicCode: 'Olympic code',
      demonym: 'Demonym',
      headOfState: 'Head of state / President',
      headOfGovernment: 'Head of government',
      drivingSide: 'Driving side',
      governmentForm: 'Government',
      nationalAnthem: 'National anthem',
      motto: 'Motto',
      inceptionDate: 'Founded / Inception',
      officialWebsite: 'Official website',
      wikipediaLink: 'Read full article on Wikipedia',
      loadingDetails: 'Loading live open data (Wikidata & Wikipedia)…',
      openDataSourceNote: 'Sources: mledoze/countries · Wikidata · Wikipedia · World Bank',
      yes: 'Yes',
      no: 'No',
      flyTo: 'Zoom to country',
      openInMaps: 'Open external map',
      loadingCountry: 'Loading country profile…',
      countryNotFound: 'Country details could not be loaded for this polygon.',
      radioLoading: 'Fetching this country’s live radio stations…',
      radioEmpty: 'No streamable radio stations found for this country.',
      radioError: 'Could not reach Radio Browser servers.',
      radioFilterPlaceholder: 'Filter this country’s stations…',
      radioCount: (n) => `${n} stations`,
      play: 'Play',
      pause: 'Pause',
      stop: 'Stop',
      liveRadioStreamError: 'This stream failed to load or is blocked by the broadcaster.',
      nowPlaying: 'Live Radio',
      buffering: 'Connecting stream…',
      camerasLoading: 'Loading open-source public cameras for this country…',
      camerasError: 'Could not reach the public camera feed right now.',
      camerasFilterPlaceholder: 'Filter cameras by road or area…',
      camerasCount: (n) => `${n} cameras`,
      camerasEmptyCountry:
        'No keyless CORS-open official public camera API is available directly in the browser for this country yet.',
      camerasSupportedNote: 'Jump to countries with live open-source cameras:',
      camerasOpenSourceNotice:
        'Official public traffic & weather agencies only (CC BY / Open Data). Private cameras are never shown.',
      cameraStreamError: 'This public stream is temporarily offline or blocked by CORS.',
      cameraRetry: 'Retry',
      cameraRefresh: 'Refresh',
      cameraFocus: 'Locate',
      cameraOpenExternal: 'Open stream',
      indicatorsLoading: 'Loading World Bank economy & development indicators…',
      indicatorsEmpty: 'No recent indicator values available.',
      indicatorsSource: 'Source: World Bank Open Data API (CC BY 4.0)',
      indicatorLabels: {
        gdp: 'GDP (current US$)',
        gdpPerCapita: 'GDP per capita (US$)',
        gdpGrowth: 'GDP growth (annual)',
        inflation: 'Inflation (CPI annual)',
        unemployment: 'Unemployment rate',
        exportsPctGdp: 'Exports (% of GDP)',
        lifeExpectancy: 'Life expectancy',
        internetUsers: 'Internet users',
        urbanPopulation: 'Urban population',
      },
      economySectionTitle: 'Macroeconomic Indicators',
      socialSectionTitle: 'Demographics & Connectivity',
      leadershipSectionTitle: 'Leadership & Governance',
      profileSectionTitle: 'Key Country Details',
      aircraftTitle: 'Live Aircraft',
      altitude: 'Altitude',
      speed: 'Ground speed',
      heading: 'Heading',
      squawk: 'Squawk',
      aircraftType: 'Type',
      registration: 'Registration',
      icaoHex: 'ICAO Hex',
      source: 'Source',
      origin: 'Origin',
      airline: 'Airline',
      model: 'Aircraft model',
      manufacturer: 'Manufacturer',
      owner: 'Registered owner',
      verticalRate: 'Vertical rate',
      climbing: 'Climbing',
      descending: 'Descending',
      levelFlight: 'Level',
      focusRoute: 'Focus route',
      loadingRoute: 'Loading origin, destination & aircraft photo…',
      noRouteFound: 'Route schedule not available for this callsign.',
      vesselTitle: 'Live Vessel',
      mmsi: 'MMSI',
      shipType: 'Vessel type',
      destination: 'Destination',
      course: 'Course',
      flag: 'Flag state',
      navStatus: 'Nav status',
      imo: 'IMO',
      callSign: 'Callsign',
      eta: 'ETA',
      draught: 'Draught',
      dimensions: 'Length × Beam',
      lastUpdated: 'Last updated',
      secondsAgo: (n) => `${n}s ago`,
      justNow: 'just now',
      dataSource: 'Data source',
      knots: 'kt',
      feet: 'ft',
      meters: 'm',
      fpm: 'ft/min',
      kmh: 'km/h',
      unknown: 'Unknown',
      balticHub: 'Baltic Sea',
      channelHub: 'English Channel',
      suezHub: 'Suez Canal',
      gibraltarHub: 'Gibraltar',
      singaporeHub: 'Singapore',
    },
    sources: {
      title: 'Data Sources',
      subtitle: 'Direct browser-only public APIs with zero backend proxy.',
      noBackendNote:
        'All data comes live from open providers. No fabricated flights, vessels, or statistics are displayed.',
    },
  },
  ar: {
    searchPlaceholder: 'ابحث عن دولة أو عاصمة أو رمز ISO…',
    searchNoResults: 'لا توجد دول مطابقة للبحث.',
    clickCountryHint: 'اضغط على أي دولة على الخريطة لعرض كافة تفاصيلها والاقتصاد والراديو الخاص بها.',
    resetView: 'إعادة ضبط العرض',
    closePanel: 'إغلاق اللوحة',
    refreshAircraft: 'تحديث الطائرات',
    refreshShips: 'إعادة الاتصال',
    dock: {
      layers: 'الطبقات',
      filters: 'الفلاتر',
      aircraft: 'الطائرات',
      ships: 'السفن',
      compare: 'مقارنة',
      sources: 'المصادر',
      settings: 'الإعدادات',
    },
    layers: {
      title: 'طبقات الخريطة',
      subtitle: 'فعّل أو أوقف طبقات البيانات المفتوحة مباشرة على الخريطة.',
      boundaries: {
        label: 'حدود الدول التفاعلية',
        desc: 'مضلعات Natural Earth مدمجة وسريعة الاستجابة.',
      },
      terminator: {
        label: 'موجة الليل والنهار',
        desc: 'ظل الشمس المباشر حسب التوقيت العالمي UTC بدون أي API.',
      },
      radar: {
        label: 'رادار الغيوم والأمطار الحي',
        desc: 'صور رادار هطول متحركة عالمياً (RainViewer).',
      },
      wind: {
        label: 'الرياح والغبار وجودة الهواء',
        desc: 'اتجاه الرياح وتركيز الغبار ومؤشر الهواء الحي (Open-Meteo).',
      },
      radio: {
        label: 'مواقع راديو الدولة المحددة',
        desc: 'يُظهر مواقع محطات الراديو الخاصة بالدولة المختارة فقط على الخريطة.',
      },
      cameras: {
        label: 'كاميرات الدولة المحددة',
        desc: 'يُظهر مواقع كاميرات المرور والطقس العامة المفتوحة للدولة المختارة.',
      },
      aircraft: {
        label: 'حركة الطائرات الحية',
        desc: 'بيانات ADS-B حول مركز الخريطة (adsb.fi / adsb.lol).',
      },
      ships: {
        label: 'حركة السفن (AIS)',
        desc: 'تغطية مباشرة لبحر البلطيق (Digitraffic) + بث Open Waters العالمي.',
      },
      earthquakes: {
        label: 'الزلازل الحية (USGS)',
        desc: 'أحداث الزلازل العالمية خلال آخر 24 ساعة مع الشدة والعمق.',
      },
      disasters: {
        label: 'الكوارث الطبيعية (NASA EONET)',
        desc: 'الحرائق النشطة، العواصف، البراكين والظواهر الجوية الشديدة.',
      },
      satellites: {
        label: 'الأقمار الصناعية النشطة (ISS / Hubble / Starlink)',
        desc: 'حساب مداري حي محلياً عبر satellite.js مع المسار المداري.',
      },
      cables: {
        label: 'كابلات الإنترنت البحرية',
        desc: 'شبكة الألياف الضوئية البحرية التي تربط القارات والدول.',
      },
      powerPlants: {
        label: 'محطات الطاقة الكبرى (WRI)',
        desc: 'أكبر 600 محطة كهرباء عالمياً حسب القدرة ونوع الوقود.',
      },
      airports: {
        label: 'المطارات الكبرى',
        desc: 'المطارات الدولية مع رموز IATA وICAO (Natural Earth).',
      },
      ports: {
        label: 'الموانئ البحرية الكبرى',
        desc: 'أبرز الموانئ العالمية (Natural Earth).',
      },
      heritage: {
        label: 'مواقع التراث العالمي (UNESCO)',
        desc: 'أكثر من 1,270 موقعاً تاريخياً وطبيعياً بالوصف والصور.',
      },
      biodiversity: {
        label: 'التنوع البيولوجي (GBIF)',
        desc: 'مشاهدات حية للحيوانات والنباتات الموثقة حول العالم.',
      },
      satelliteImagery: {
        label: 'الأرشيف الفضائي الموسمي (NASA GIBS)',
        desc: 'خرائط زمنية للنباتات والثلوج وصور القمر وحرارة البحر والغبار والسحب.',
      },
      adminBoundaries: {
        label: 'حدود المحافظات والمناطق (ADM1)',
        desc: 'التقسيمات الإدارية الداخلية للدولة المحددة عبر geoBoundaries.',
      },
      seamap: {
        label: 'طرق الملاحة البحرية (OpenSeaMap)',
        desc: 'العلامات البحرية والمنارات والممرات الملاحية حول العالم.',
      },
      railways: {
        label: 'شبكة السكك الحديدية',
        desc: 'خطوط القطارات السريعة والأنفاق والسكك عبر OpenRailwayMap.',
      },
      terrain: {
        label: 'التظليل الجغرافي للتضاريس (Hillshade)',
        desc: 'تجسيم الارتفاعات والجبال مباشرة من AWS Terrain Tiles.',
      },
      topo: {
        label: 'خريطة التضاريس والكنتور',
        desc: 'خطوط الارتفاع والتضاريس الطبيعية عبر OpenTopoMap.',
      },
      nightLights: {
        label: 'التلوث الضوئي (خريطة الليل)',
        desc: 'صور NASA VIIRS Black Marble للمناطق المضاءة ليلاً.',
      },
      jetStream: {
        label: 'الضغط الجوي والتيارات النفاثة',
        desc: 'الضغط عند سطح البحر (hPa) ورياح 250 hPa من Open-Meteo.',
      },
      waqiAqi: {
        label: 'جودة الهواء العالمية (WAQI)',
        desc: 'محطات قياس AQI الأرضية المباشرة لكل مدينة.',
      },
      activeFires: {
        label: 'حرائق الغابات النشطة (FIRMS)',
        desc: 'رصد لحظي للنقاط الحرارية والحرائق عبر NASA VIIRS.',
      },
      owmWeather: {
        label: 'طبقات الطقس الحية (OWM)',
        desc: 'الأمطار والسحب والضغط والرياح عبر OpenWeatherMap.',
      },
      evChargers: {
        label: 'محطات شحن السيارات الكهربائية',
        desc: 'مواقع الشواحن العامة المتاحة عبر OpenChargeMap.',
      },
      basemap: 'نمط الخريطة الأساسية',
      loading: 'جارٍ التحميل…',
      activeCount: (n) => `${n} عنصر`,
      aircraftHint: 'قرّب الخريطة أو اختر إحدى المناطق أعلاه لجلب حركة الطائرات الحية.',
      shipsHint: 'اضغط على أي سفينة لعرض وجهتها ووقت الوصول والعلم والمواصفات. اختر ممراً مائياً أعلاه للتنقل السريع.',
      streamConnecting: 'جارٍ الاتصال ببث السفن…',
      streamConnected: 'متصل — بانتظار بيانات السفن في النطاق الحالي',
      streamWaiting: 'لم تُرصد سفن في هذا النطاق بعد.',
      streamError: 'بث السفن المباشر غير متاح حالياً في هذا المتصفح.',
      errorFetch: 'تعذر جلب البيانات (قد يكون بسبب حد الطلبات أو CORS).',
    },
    filters: {
      title: 'الفلاتر والمناطق',
      subtitle: 'صفِّ الدول وانتقل بسرعة بين القارات.',
      regionLabel: 'القارة / المنطقة',
      regions: {
        all: 'الكل',
        Africa: 'أفريقيا',
        Americas: 'الأمريكتان',
        Asia: 'آسيا',
        Europe: 'أوروبا',
        Oceania: 'أوقيانوسيا',
      },
      countriesListTitle: 'الدول',
      showingCountries: (count) => `${count} دولة`,
      coordsToggle: 'إظهار إحداثيات المؤشر',
    },
    inspector: {
      tabs: {
        info: 'الدولة',
        weather: 'الطقس',
        prayer: 'الصلاة',
        onthisday: 'حدث اليوم',
        travel: 'السفر',
        economy: 'الاقتصاد',
        military: 'الدفاع',
        books: 'الكتب',
        heritage: 'التراث',
        infra: 'المطارات والموانئ',
        food: 'الطعام',
        videos: 'فيديو',
        news: 'الأخبار',
        radio: 'الراديو',
        cameras: 'الكاميرات',
      },
      officialName: 'الاسم الرسمي',
      capital: 'العاصمة',
      population: 'عدد السكان',
      area: 'المساحة',
      region: 'القارة',
      subregion: 'الإقليم',
      codes: 'رموز ISO',
      languages: 'اللغات',
      currencies: 'العملة',
      timezones: 'المناطق الزمنية',
      coordinates: 'الإحداثيات',
      borders: 'الدول المجاورة',
      noBorders: 'لا توجد حدود برية',
      unMember: 'عضو الأمم المتحدة',
      independent: 'دولة ذات سيادة',
      landlocked: 'دولة حبيسة',
      coastal: 'دولة ساحلية',
      geographyStatus: 'الطبيعة الساحلية',
      callingCode: 'مفتاح الاتصال الدولي',
      tld: 'نطاق الإنترنت',
      olympicCode: 'الرمز الأولمبي',
      demonym: 'نسبة الجنسية',
      headOfState: 'الرئيس / رئيس الدولة',
      headOfGovernment: 'رئيس الحكومة',
      drivingSide: 'اتجاه السير',
      governmentForm: 'نظام الحكم',
      nationalAnthem: 'النشيد الوطني',
      motto: 'الشعار الوطني',
      inceptionDate: 'تاريخ التأسيس / الاستقلال',
      officialWebsite: 'الموقع الرسمي للحكومة',
      wikipediaLink: 'اقرأ المزيد على ويكيبيديا',
      loadingDetails: 'جارٍ جلب بيانات القيادة واتجاه السير والملخص من Wikidata…',
      openDataSourceNote: 'المصادر المفتوحة: mledoze/countries · Wikidata · ويكيبيديا · البنك الدولي',
      yes: 'نعم',
      no: 'لا',
      flyTo: 'التركيز على الدولة',
      openInMaps: 'فتح على خريطة خارجية',
      loadingCountry: 'جارٍ تحميل بيانات الدولة…',
      countryNotFound: 'تعذر العثور على تفاصيل إضافية لهذه المنطقة.',
      radioLoading: 'جارٍ جلب محطات الراديو الخاصة بهذه الدولة…',
      radioEmpty: 'لا توجد محطات راديو متاحة للبث في هذه الدولة.',
      radioError: 'تعذر الوصول إلى خوادم Radio Browser.',
      radioFilterPlaceholder: 'ابحث في محطات هذه الدولة…',
      radioCount: (n) => `${n} محطة`,
      play: 'تشغيل',
      pause: 'إيقاف مؤقت',
      stop: 'إيقاف',
      liveRadioStreamError: 'تعذر تشغيل هذا البث أو قد يكون محجوباً من المصدر.',
      nowPlaying: 'راديو مباشر',
      buffering: 'جارٍ الاتصال بالبث…',
      camerasLoading: 'جارٍ جلب كاميرات المراقبة والمرور المفتوحة لهذه الدولة…',
      camerasError: 'تعذر الوصول إلى مصدر الكاميرات العامة حالياً.',
      camerasFilterPlaceholder: 'ابحث باسم الطريق أو المنطقة…',
      camerasCount: (n) => `${n} كاميرا`,
      camerasEmptyCountry:
        'لا يتوفر حالياً مصدر كاميرات رسمية مفتوحة المصدر بدون مفتاح API يعمل مباشرة من المتصفح لهذه الدولة.',
      camerasSupportedNote: 'جرّب دولاً تتوفر فيها بثوث كاميرات عامة ومباشرة الآن:',
      camerasOpenSourceNotice:
        'كاميرات المرور والطقس الرسمية والمفتوحة فقط (CC BY / Open Data). لا يتم عرض أي كاميرات خاصة.',
      cameraStreamError: 'هذا البث العام غير متاح مؤقتاً أو مقيد من المصدر.',
      cameraRetry: 'إعادة المحاولة',
      cameraRefresh: 'تحديث',
      cameraFocus: 'الموقع',
      cameraOpenExternal: 'فتح البث',
      indicatorsLoading: 'جارٍ جلب المؤشرات الاقتصادية والتنموية من البنك الدولي…',
      indicatorsEmpty: 'لا تتوفر قيم حديثة لهذه المؤشرات.',
      indicatorsSource: 'المصدر: واجهة البيانات المفتوحة للبنك الدولي (CC BY 4.0)',
      indicatorLabels: {
        gdp: 'الناتج المحلي الإجمالي ($)',
        gdpPerCapita: 'نصيب الفرد من الناتج ($)',
        gdpGrowth: 'نمو الناتج المحلي (سنوي)',
        inflation: 'معدل التضخم (سنوي)',
        unemployment: 'معدل البطالة',
        exportsPctGdp: 'الصادرات (% من الناتج المحلي)',
        lifeExpectancy: 'متوسط العمر المتوقع',
        internetUsers: 'مستخدمو الإنترنت',
        urbanPopulation: 'نسبة سكان الحضر',
      },
      economySectionTitle: 'المؤشرات الاقتصادية الكلية',
      socialSectionTitle: 'السكان والتنمية والاتصال',
      leadershipSectionTitle: 'القيادة ونظام الحكم واتجاه السير',
      profileSectionTitle: 'المعلومات الأساسية والجغرافية',
      aircraftTitle: 'طائرة مباشرة',
      altitude: 'الارتفاع',
      speed: 'السرعة الأرضية',
      heading: 'الاتجاه',
      squawk: 'رمز الإرسال',
      aircraftType: 'الطراز',
      registration: 'التسجيل',
      icaoHex: 'رمز ICAO',
      source: 'المصدر',
      origin: 'نقطة الانطلاق',
      airline: 'شركة الطيران',
      model: 'نموذج الطائرة',
      manufacturer: 'الشركة المصنعة',
      owner: 'المالك المسجل',
      verticalRate: 'معدل الصعود / الهبوط',
      climbing: 'صعود',
      descending: 'هبوط',
      levelFlight: 'مستوٍ',
      focusRoute: 'عرض كامل المسار',
      loadingRoute: 'جارٍ جلب مطار الإقلاع والوجهة وصورة الطائرة…',
      noRouteFound: 'مسار الرحلة غير متوفر لرمز النداء هذا حالياً.',
      vesselTitle: 'سفينة مباشرة',
      mmsi: 'MMSI',
      shipType: 'نوع السفينة',
      destination: 'الوجهة',
      course: 'المسار',
      flag: 'العلم / الدولة',
      navStatus: 'حالة الإبحار',
      imo: 'رقم IMO',
      callSign: 'رمز النداء',
      eta: 'الوقت المتوقع للوصول',
      draught: 'الغاطس',
      dimensions: 'الطول × العرض',
      lastUpdated: 'آخر تحديث',
      secondsAgo: (n) => `منذ ${n} ث`,
      justNow: 'الآن',
      dataSource: 'مصدر البيانات',
      knots: 'عقدة',
      feet: 'قدم',
      meters: 'م',
      fpm: 'قدم/د',
      kmh: 'كم/س',
      unknown: 'غير معروف',
      balticHub: 'بحر البلطيق',
      channelHub: 'القناة الإنجليزية',
      suezHub: 'قناة السويس',
      gibraltarHub: 'جبل طارق',
      singaporeHub: 'سنغافورة',
    },
    sources: {
      title: 'مصادر البيانات',
      subtitle: 'واجهات برمجية عامة ومفتوحة مباشرة من المتصفح دون خادم وسيط.',
      noBackendNote:
        'تأتي جميع البيانات مباشرة من مزوديها المفتوحين دون عرض أي طائرات أو سفن أو إحصاءات وهمية.',
    },
  },
};
