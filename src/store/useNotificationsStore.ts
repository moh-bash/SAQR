import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

export type NotificationKind = 'prayer' | 'aircraft' | 'vessel' | 'place';

export interface NotificationFlyTo {
  lat: number;
  lon: number;
  zoom: number;
}

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  /** Canonical key linking this alert to a favorite item (e.g. `city:id`, `country:SY`, `aircraft:abc123`, `vessel:12345`). */
  entityKey: string;
  title: string;
  detail: string;
  createdAt: number;
  /** Unix ms after which this alert auto-removes (used for prayer alerts: prayerTime + 15 min). */
  expiresAt: number | null;
  read: boolean;
  flyTo?: NotificationFlyTo;
  countryCcn3?: string;
}

export const PRAYER_AUTO_EXPIRE_MS = 15 * 60_000;
const MAX_NOTIFICATIONS = 40;
const DEFAULT_DISMISS_TTL_MS = 24 * 60 * 60_000;

export function buildValidFavoriteEntityKeys(params: {
  favoriteCountries: Array<{cca2: string}>;
  favoriteCities: Array<{id: string}>;
  trackedAircraft: Array<{hex: string}>;
  trackedVessels: Array<{mmsi: string}>;
}): Set<string> {
  const keys = new Set<string>();
  for (const c of params.favoriteCountries) {
    keys.add(`country:${c.cca2.toUpperCase()}`);
  }
  for (const city of params.favoriteCities) {
    keys.add(`city:${city.id}`);
  }
  for (const ac of params.trackedAircraft) {
    keys.add(`aircraft:${ac.hex.toLowerCase()}`);
  }
  for (const v of params.trackedVessels) {
    keys.add(`vessel:${v.mmsi}`);
  }
  return keys;
}

interface NotificationsState {
  items: AppNotification[];
  /** Tracks manually dismissed notification IDs -> timestamp when dismissal can be forgotten. */
  dismissedIds: Record<string, number>;

  pushNotification: (input: Omit<AppNotification, 'read'>, nowMs?: number) => boolean;
  dismissNotification: (id: string, nowMs?: number) => void;
  clearAllNotifications: (nowMs?: number) => void;
  markAllRead: () => void;
  pruneNotifications: (validEntityKeys: Set<string>, nowMs?: number) => void;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      items: [],
      dismissedIds: {},

      pushNotification: (input, nowMs = Date.now()) => {
        if (input.expiresAt !== null && input.expiresAt <= nowMs) {
          return false;
        }
        const {items, dismissedIds} = get();
        const dismissedUntil = dismissedIds[input.id];
        if (typeof dismissedUntil === 'number' && dismissedUntil > nowMs) {
          return false;
        }
        if (items.some((n) => n.id === input.id)) {
          return false;
        }
        const next: AppNotification = {
          ...input,
          read: false,
        };
        set({
          items: [next, ...items].slice(0, MAX_NOTIFICATIONS),
        });
        return true;
      },

      dismissNotification: (id, nowMs = Date.now()) => {
        set((state) => {
          const target = state.items.find((n) => n.id === id);
          const ttlUntil = target?.expiresAt ?? nowMs + DEFAULT_DISMISS_TTL_MS;
          return {
            items: state.items.filter((n) => n.id !== id),
            dismissedIds: {
              ...state.dismissedIds,
              [id]: ttlUntil,
            },
          };
        });
      },

      clearAllNotifications: (nowMs = Date.now()) => {
        set((state) => {
          const nextDismissed = {...state.dismissedIds};
          for (const item of state.items) {
            nextDismissed[item.id] = item.expiresAt ?? nowMs + DEFAULT_DISMISS_TTL_MS;
          }
          return {
            items: [],
            dismissedIds: nextDismissed,
          };
        });
      },

      markAllRead: () => {
        set((state) => {
          if (state.items.every((n) => n.read)) return state;
          return {
            items: state.items.map((n) => (n.read ? n : {...n, read: true})),
          };
        });
      },

      pruneNotifications: (validEntityKeys, nowMs = Date.now()) => {
        set((state) => {
          const nextItems = state.items.filter((item) => {
            if (item.expiresAt !== null && item.expiresAt <= nowMs) return false;
            if (!validEntityKeys.has(item.entityKey)) return false;
            return true;
          });

          const nextDismissed: Record<string, number> = {};
          let dismissedChanged = false;
          for (const [id, until] of Object.entries(state.dismissedIds)) {
            if (until > nowMs) {
              nextDismissed[id] = until;
            } else {
              dismissedChanged = true;
            }
          }

          if (nextItems.length === state.items.length && !dismissedChanged) {
            return state;
          }

          return {
            items: nextItems,
            dismissedIds: nextDismissed,
          };
        });
      },
    }),
    {
      name: 'saqr:notifications:v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        dismissedIds: state.dismissedIds,
      }),
    },
  ),
);
