import {ChevronDown, ChevronUp, Map as MapIcon} from 'lucide-react';
import {useState} from 'react';
import {useI18n} from '@/hooks/useI18n';
import {useAtlasStore} from '@/store/useAtlasStore';

interface LegendItem {
  key: string;
  color: string;
  labelEn: string;
  labelAr: string;
  shape?: 'dot' | 'line' | 'ring';
}

export function MapLegendBadge() {
  const {isRtl} = useI18n();
  const layers = useAtlasStore((s) => s.layers);
  const [expanded, setExpanded] = useState(false);

  const items: LegendItem[] = [];
  if (layers.terminator)
    items.push({key: 'term', color: '#1e293b', labelEn: 'Night shadow (UTC)', labelAr: 'ظل الليل (UTC)', shape: 'ring'});
  if (layers.radar)
    items.push({key: 'radar', color: '#38bdf8', labelEn: 'Rain / cloud radar', labelAr: 'رادار الأمطار والغيوم', shape: 'dot'});
  if (layers.satelliteImagery)
    items.push({key: 'gibs', color: '#10b981', labelEn: 'Satellite archive (NASA GIBS)', labelAr: 'الأرشيف الفضائي (NASA GIBS)', shape: 'ring'});
  if (layers.wind)
    items.push({key: 'wind', color: '#a855f7', labelEn: 'Wind & AQI / Dust', labelAr: 'الرياح والغبار والهواء', shape: 'dot'});
  if (layers.aircraft)
    items.push({key: 'ac', color: '#fbbf24', labelEn: 'Live aircraft', labelAr: 'طائرة حية', shape: 'dot'});
  if (layers.ships)
    items.push({key: 'ship', color: '#10b981', labelEn: 'Live vessel (AIS)', labelAr: 'سفينة حية', shape: 'dot'});
  if (layers.satellites)
    items.push({key: 'sat', color: '#22d3ee', labelEn: 'ISS / Hubble / Starlink', labelAr: 'أقمار صناعية ومدارات', shape: 'ring'});
  if (layers.earthquakes)
    items.push({key: 'eq', color: '#f43f5e', labelEn: 'Earthquakes (USGS)', labelAr: 'زلازل (USGS)', shape: 'dot'});
  if (layers.disasters)
    items.push({key: 'dis', color: '#fb923c', labelEn: 'Disasters (NASA)', labelAr: 'كوارث طبيعية', shape: 'dot'});
  if (layers.heritage)
    items.push({key: 'her', color: '#fcd34d', labelEn: 'UNESCO Heritage', labelAr: 'تراث عالمي', shape: 'dot'});
  if (layers.biodiversity)
    items.push({key: 'bio', color: '#a3e635', labelEn: 'Biodiversity (GBIF)', labelAr: 'تنوع بيولوجي', shape: 'dot'});
  if (layers.cables)
    items.push({key: 'cab', color: '#818cf8', labelEn: 'Submarine cables', labelAr: 'كابلات بحرية', shape: 'line'});
  if (layers.powerPlants)
    items.push({key: 'pwr', color: '#facc15', labelEn: 'Power plants', labelAr: 'محطات طاقة', shape: 'dot'});
  if (layers.airports)
    items.push({key: 'apt', color: '#0ea5e9', labelEn: 'Major airports', labelAr: 'مطارات كبرى', shape: 'dot'});
  if (layers.ports)
    items.push({key: 'prt', color: '#14b8a6', labelEn: 'Major seaports', labelAr: 'موانئ بحرية', shape: 'dot'});
  if (layers.seamap)
    items.push({key: 'seamap', color: '#0284c7', labelEn: 'Seamarks (OpenSeaMap)', labelAr: 'علامات ملاحية (OpenSeaMap)', shape: 'dot'});
  if (layers.railways)
    items.push({key: 'rail', color: '#f97316', labelEn: 'Railways (OpenRailwayMap)', labelAr: 'سكك حديدية', shape: 'line'});
  if (layers.terrain)
    items.push({key: 'ter', color: '#64748b', labelEn: 'Hillshade relief (AWS)', labelAr: 'تظليل تضاريس (AWS)', shape: 'ring'});
  if (layers.topo)
    items.push({key: 'topo', color: '#84cc16', labelEn: 'Contours (OpenTopoMap)', labelAr: 'خطوط كنتور (OpenTopoMap)', shape: 'line'});
  if (layers.nightLights)
    items.push({key: 'night', color: '#fde047', labelEn: 'Night lights (VIIRS)', labelAr: 'التلوث الضوئي (الليل)', shape: 'dot'});
  if (layers.jetStream)
    items.push({key: 'jet', color: '#38bdf8', labelEn: 'Pressure & jet stream', labelAr: 'الضغط والتيار النفاث', shape: 'dot'});
  if (layers.waqiAqi)
    items.push({key: 'waqi', color: '#10b981', labelEn: 'Air quality (WAQI)', labelAr: 'جودة الهواء (WAQI)', shape: 'dot'});
  if (layers.activeFires)
    items.push({key: 'fires', color: '#ef4444', labelEn: 'Active fires (FIRMS)', labelAr: 'حرائق نشطة (FIRMS)', shape: 'dot'});
  if (layers.owmWeather)
    items.push({key: 'owm', color: '#60a5fa', labelEn: 'Live weather (OWM)', labelAr: 'الطقس الحي (OWM)', shape: 'ring'});
  if (layers.evChargers)
    items.push({key: 'ev', color: '#22c55e', labelEn: 'EV chargers', labelAr: 'شواحن كهربائية', shape: 'dot'});

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-auto rounded-lg border border-border/80 bg-card/88 text-[10.5px] shadow-md backdrop-blur-md">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 font-medium text-foreground hover:text-primary cursor-pointer"
      >
        <MapIcon className="h-3 w-3 text-primary" />
        <span>{isRtl ? 'مفتاح الخريطة' : 'Legend'}</span>
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
      </button>
      {expanded && (
        <ul className="saqr-scroll max-h-56 space-y-1 overflow-y-auto border-t border-border/70 px-2.5 py-2">
          {items.map((it) => (
            <li key={it.key} className="flex items-center gap-2 text-muted-foreground">
              {it.shape === 'line' ? (
                <span
                  className="inline-block h-0.5 w-3.5 shrink-0 rounded-full"
                  style={{backgroundColor: it.color}}
                />
              ) : (
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                  style={{backgroundColor: it.color}}
                />
              )}
              <span className="whitespace-nowrap">{isRtl ? it.labelAr : it.labelEn}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
