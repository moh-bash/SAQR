import {describe, expect, it} from 'vitest';
import {normalizeWikiCuisinePages} from '@/services/adapters/food-wiki.adapter';
import {
  normalizeRssNewsItems,
  parseBingNewsXml,
  sanitizeImageUrl,
  unwrapBingNewsUrl,
} from '@/services/adapters/news.adapter';

describe('Turn 16 features', () => {
  describe('Bing News RSS & thumbnail helpers', () => {
    it('unwraps Bing apiclick redirect links to direct publisher URL and clean domain', () => {
      const raw =
        'http://www.bing.com/news/apiclick.aspx?ref=FexRss&url=https%3A%2F%2Fwww.aljazeera.net%2Fnews%2F2026%2F12%2F24%2Fsample&mkt=en-us';
      const out = unwrapBingNewsUrl(raw);
      expect(out.url).toBe('https://www.aljazeera.net/news/2026/12/24/sample');
      expect(out.domain).toBe('aljazeera.net');
    });

    it('upgrades http Bing thumbnail URLs to https and appends crop dimensions', () => {
      const out = sanitizeImageUrl(
        'http://www.bing.com/th?id=ORMS.abc123&amp;pid=News',
      );
      expect(out).toBe('https://www.bing.com/th?id=ORMS.abc123&pid=News&w=320&h=200&c=14');
      expect(sanitizeImageUrl('http://insecure.example.com/img.jpg')).toBeNull();
    });

    it('parses Bing News XML with description, News:Source, and News:Image thumbnail', () => {
      const xml = `
        <rss><channel>
          <item>
            <title>Major infrastructure project announced</title>
            <link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3A%2F%2Fwww.bbc.com%2Fnews%2Fworld-123</link>
            <description>Authorities confirmed the launch of a new regional rail link connecting two capitals.</description>
            <pubDate>Thu, 24 Dec 2026 05:21:26 GMT</pubDate>
            <News:Source>BBC News</News:Source>
            <News:Image>http://www.bing.com/th?id=ORMS.xyz987&amp;pid=News</News:Image>
          </item>
        </channel></rss>
      `;
      const items = parseBingNewsXml(xml, 'en');
      expect(items).toHaveLength(1);
      expect(items[0].url).toBe('https://www.bbc.com/news/world-123');
      expect(items[0].domain).toBe('bbc.com');
      expect(items[0].sourceName).toBe('BBC News');
      expect(items[0].snippet).toContain('regional rail link');
      expect(items[0].imageUrl).toBe(
        'https://www.bing.com/th?id=ORMS.xyz987&pid=News&w=320&h=200&c=14',
      );
    });

    it('normalizes Bing RSS items from rss2json with real description and decoded URL', () => {
      const items = normalizeRssNewsItems(
        [
          {
            title: 'خبر اقتصادي مهم في المنطقة',
            pubDate: '2026-12-24 03:42:00',
            link: 'http://www.bing.com/news/apiclick.aspx?ref=FexRss&url=https%3A%2F%2Fwww.aljazeera.net%2Feconomy%2F1',
            description: 'أعلن المصرف المركزي عن حزمة تسهيلات جديدة لدعم قطاع المدفوعات الرقمية.',
            thumbnail: '',
          },
        ],
        'ar',
      );
      expect(items).toHaveLength(1);
      expect(items[0].url).toBe('https://www.aljazeera.net/economy/1');
      expect(items[0].domain).toBe('aljazeera.net');
      expect(items[0].snippet).toContain('المدفوعات الرقمية');
    });
  });

  describe('Wikipedia Traditional Cuisine helper', () => {
    it('filters overview pages and orders dishes with thumbnails first', () => {
      const dishes = normalizeWikiCuisinePages(
        {
          '1': {
            pageid: 1,
            title: 'مطبخ سوري',
            extract: 'نظرة عامة على المطبخ.',
            thumbnail: {source: 'https://thumb.example/overview.jpg'},
          },
          '2': {
            pageid: 2,
            title: 'شيش برك',
            extract: 'طبق تقليدي شهير من العجين المحشو باللحم.',
          },
          '3': {
            pageid: 3,
            title: 'كبة سفرجلية',
            extract: 'طبق حلبي تقليدي يجمع الكبة مع السفرجل.',
            thumbnail: {source: 'https://thumb.example/kibbeh.jpg'},
          },
        },
        'ar',
      );

      expect(dishes).toHaveLength(2);
      expect(dishes[0].title).toBe('كبة سفرجلية'); // photo prioritized first
      expect(dishes[0].thumbnailUrl).toBe('https://thumb.example/kibbeh.jpg');
      expect(dishes[0].articleUrl).toContain('https://ar.wikipedia.org/wiki/');
      expect(dishes[1].title).toBe('شيش برك');
    });
  });
});
