import {beforeEach, describe, expect, it} from 'vitest';
import {buildAtlasShareUrl, parseAtlasShareUrl} from '@/lib/utils/deep-link';
import {
  buildValidFavoriteEntityKeys,
  PRAYER_AUTO_EXPIRE_MS,
  useNotificationsStore,
} from '@/store/useNotificationsStore';

describe('useNotificationsStore smart lifecycle', () => {
  const baseNow = 1_750_000_000_000;

  beforeEach(() => {
    useNotificationsStore.setState({items: [], dismissedIds: {}});
  });

  it('builds canonical entity keys for all favorite types', () => {
    const keys = buildValidFavoriteEntityKeys({
      favoriteCountries: [{cca2: 'sy'}],
      favoriteCities: [{id: 'damascus'}],
      trackedAircraft: [{hex: 'ABC123'}],
      trackedVessels: [{mmsi: '244000123'}],
    });
    expect(keys.has('country:SY')).toBe(true);
    expect(keys.has('city:damascus')).toBe(true);
    expect(keys.has('aircraft:abc123')).toBe(true);
    expect(keys.has('vessel:244000123')).toBe(true);
  });

  it('deduplicates notifications and blocks immediate re-push after manual dismiss', () => {
    const store = useNotificationsStore.getState();

    const first = store.pushNotification(
      {
        id: 'fleet:ac-1',
        kind: 'aircraft',
        entityKey: 'aircraft:abc123',
        title: 'Flight approaching',
        detail: '1200 ft',
        createdAt: baseNow,
        expiresAt: null,
      },
      baseNow,
    );
    expect(first).toBe(true);

    const dup = store.pushNotification(
      {
        id: 'fleet:ac-1',
        kind: 'aircraft',
        entityKey: 'aircraft:abc123',
        title: 'Flight approaching',
        detail: '1200 ft',
        createdAt: baseNow + 1000,
        expiresAt: null,
      },
      baseNow + 1000,
    );
    expect(dup).toBe(false);
    expect(useNotificationsStore.getState().items).toHaveLength(1);

    store.dismissNotification('fleet:ac-1', baseNow + 2000);
    expect(useNotificationsStore.getState().items).toHaveLength(0);

    const repush = store.pushNotification(
      {
        id: 'fleet:ac-1',
        kind: 'aircraft',
        entityKey: 'aircraft:abc123',
        title: 'Flight approaching',
        detail: '1200 ft',
        createdAt: baseNow + 3000,
        expiresAt: null,
      },
      baseNow + 3000,
    );
    expect(repush).toBe(false);
  });

  it('auto-expires prayer notifications exactly 15 minutes after prayer time', () => {
    const prayerTime = baseNow + 5 * 60_000;
    const expiresAt = prayerTime + PRAYER_AUTO_EXPIRE_MS;
    const validKeys = new Set(['city:aleppo']);

    useNotificationsStore.getState().pushNotification(
      {
        id: 'prayer:aleppo:fajr',
        kind: 'prayer',
        entityKey: 'city:aleppo',
        title: 'Fajr soon',
        detail: 'Aleppo',
        createdAt: baseNow,
        expiresAt,
      },
      baseNow,
    );

    // Still valid 1ms before expiry
    useNotificationsStore.getState().pruneNotifications(validKeys, expiresAt - 1);
    expect(useNotificationsStore.getState().items).toHaveLength(1);

    // Auto-removed right at 15 minutes post-prayer
    useNotificationsStore.getState().pruneNotifications(validKeys, expiresAt);
    expect(useNotificationsStore.getState().items).toHaveLength(0);
  });

  it('prunes notifications linked to removed favorites while keeping others', () => {
    useNotificationsStore.getState().pushNotification(
      {
        id: 'prayer:city1:dhuhr',
        kind: 'prayer',
        entityKey: 'city:city1',
        title: 'Dhuhr',
        detail: 'City 1',
        createdAt: baseNow,
        expiresAt: baseNow + PRAYER_AUTO_EXPIRE_MS,
      },
      baseNow,
    );
    useNotificationsStore.getState().pushNotification(
      {
        id: 'fleet:ac-2',
        kind: 'aircraft',
        entityKey: 'aircraft:def456',
        title: 'Landing',
        detail: 'DEF456',
        createdAt: baseNow,
        expiresAt: null,
      },
      baseNow,
    );

    // User removes city1 from favorites, keeps def456 tracked
    useNotificationsStore
      .getState()
      .pruneNotifications(new Set(['aircraft:def456']), baseNow + 1000);

    const remaining = useNotificationsStore.getState().items;
    expect(remaining).toHaveLength(1);
    expect(remaining[0].entityKey).toBe('aircraft:def456');
  });

  it('marks all read and supports clearAllNotifications', () => {
    useNotificationsStore.getState().pushNotification(
      {
        id: 'place:SY:eq1',
        kind: 'place',
        entityKey: 'country:SY',
        title: 'Alert',
        detail: 'Nearby event',
        createdAt: baseNow,
        expiresAt: baseNow + 60_000,
      },
      baseNow,
    );
    expect(useNotificationsStore.getState().items[0].read).toBe(false);

    useNotificationsStore.getState().markAllRead();
    expect(useNotificationsStore.getState().items[0].read).toBe(true);

    useNotificationsStore.getState().clearAllNotifications(baseNow + 1000);
    expect(useNotificationsStore.getState().items).toHaveLength(0);
  });
});

describe('deep links for heritage and infra tabs', () => {
  it('parses and serializes heritage and infra tabs', () => {
    const heritageUrl = buildAtlasShareUrl({countryIso2: 'SY', tab: 'heritage'});
    expect(parseAtlasShareUrl(heritageUrl.split('?')[1] ?? '').tab).toBe('heritage');

    const infraUrl = buildAtlasShareUrl({countryIso2: 'SY', tab: 'infra'});
    expect(parseAtlasShareUrl(infraUrl.split('?')[1] ?? '').tab).toBe('infra');
  });
});
