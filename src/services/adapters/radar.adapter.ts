import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {RainViewerData, RainViewerFrame} from '@/types/atlas';

const RainViewerSchema = z.object({
  host: z.string(),
  generated: z.number(),
  radar: z
    .object({
      past: z.array(z.object({time: z.number(), path: z.string()})).nullish(),
      nowcast: z.array(z.object({time: z.number(), path: z.string()})).nullish(),
    })
    .nullish(),
});

export async function fetchRainViewerFrames(signal?: AbortSignal): Promise<RainViewerData> {
  const data = await fetchPublicJson({
    sourceId: 'rainviewer',
    url: 'https://api.rainviewer.com/public/weather-maps.json',
    schema: RainViewerSchema,
    timeoutMs: 10_000,
    signal,
  });

  const raw = [...(data.radar?.past ?? []), ...(data.radar?.nowcast ?? [])];
  const frames: RainViewerFrame[] = raw.map((f) => ({
    time: f.time,
    path: f.path,
    // 256px color scheme 2 (Universal Blue) with smooth snow detection
    tileUrl: `${data.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`,
  }));

  return {
    host: data.host,
    generated: data.generated,
    frames,
  };
}
