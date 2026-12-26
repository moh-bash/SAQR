import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';

export type UserApiKeyService =
  | 'waqi'
  | 'firms'
  | 'owm'
  | 'aisstream'
  | 'openchargemap';

export interface UserApiKeyServiceMeta {
  id: UserApiKeyService;
  nameEn: string;
  nameAr: string;
  providerEn: string;
  providerAr: string;
  signupUrl: string;
  placeholder: string;
  instructionsEn: string;
  instructionsAr: string;
  limitNoteEn: string;
  limitNoteAr: string;
}

export const USER_API_KEY_SERVICES: readonly UserApiKeyServiceMeta[] = [
  {
    id: 'waqi',
    nameEn: 'WAQI / AQICN (Air Quality)',
    nameAr: 'WAQI / AQICN (جودة الهواء)',
    providerEn: 'World Air Quality Index',
    providerAr: 'مؤشر جودة الهواء العالمي',
    signupUrl: 'https://aqicn.org/data-platform/token/',
    placeholder: 'e.g. a1b2c3d4e5f6…',
    instructionsEn:
      'Open the link, submit your email, confirm it, then copy your free personal token.',
    instructionsAr:
      'افتح الرابط، أدخل بريدك الإلكتروني وأكده، ثم انسخ الرمز (Token) المجاني.',
    limitNoteEn: 'Free personal token',
    limitNoteAr: 'مجاني للاستخدام الشخصي',
  },
  {
    id: 'firms',
    nameEn: 'NASA FIRMS (Active Fires)',
    nameAr: 'NASA FIRMS (الحرائق النشطة)',
    providerEn: 'NASA LANCE',
    providerAr: 'ناسا LANCE',
    signupUrl: 'https://firms.modaps.eosdis.nasa.gov/api/map_key/',
    placeholder: 'e.g. 32-character MAP_KEY',
    instructionsEn:
      'Enter your email on NASA FIRMS to receive a free MAP_KEY immediately.',
    instructionsAr:
      'أدخل بريدك في صفحة ناسا FIRMS ليصلك مفتاح MAP_KEY المجاني مباشرة.',
    limitNoteEn: 'Free (5,000 req / 10 min)',
    limitNoteAr: 'مجاني (5,000 طلب / 10 دقائق)',
  },
  {
    id: 'owm',
    nameEn: 'OpenWeatherMap (Weather Tiles)',
    nameAr: 'OpenWeatherMap (طبقات الطقس)',
    providerEn: 'OpenWeather',
    providerAr: 'أوبن ويذر',
    signupUrl: 'https://openweathermap.org/api',
    placeholder: 'e.g. 32-character AppID key',
    instructionsEn:
      'Create a free account, open “My API keys”, and copy the generated key (may take ~15 min to activate).',
    instructionsAr:
      'أنشئ حساباً مجانياً، افتح قسم My API keys، وانسخ المفتاح (قد يستغرق التفعيل حتى 15 دقيقة).',
    limitNoteEn: 'Free tier (1,000 calls / day)',
    limitNoteAr: 'باقة مجانية (1,000 طلب / يوم)',
  },
  {
    id: 'aisstream',
    nameEn: 'AISStream.io (Global Live Ships)',
    nameAr: 'AISStream.io (السفن المباشرة)',
    providerEn: 'AISStream.io',
    providerAr: 'AISStream.io',
    signupUrl: 'https://aisstream.io/',
    placeholder: 'e.g. WebSocket API key',
    instructionsEn:
      'Sign in via GitHub on AISStream.io, open API Keys, create a key, and paste it here to upgrade global ships.',
    instructionsAr:
      'سجّل الدخول بحساب GitHub في الموقع، افتح API Keys وأنشئ مفتاحاً لتوسيع تغطية السفن عالمياً.',
    limitNoteEn: 'Free WebSocket key',
    limitNoteAr: 'مجاني عبر WebSocket',
  },
  {
    id: 'openchargemap',
    nameEn: 'OpenChargeMap (EV Chargers)',
    nameAr: 'OpenChargeMap (شواحن السيارات)',
    providerEn: 'OpenChargeMap',
    providerAr: 'أوبن تشارج ماب',
    signupUrl: 'https://openchargemap.org/site/develop/api',
    placeholder: 'e.g. UUID API key',
    instructionsEn:
      'Sign in, go to “My Apps” in your profile, register a personal app, and copy the API key.',
    instructionsAr:
      'سجّل الدخول، افتح قسم My Apps في حسابك، أضف تطبيقاً شخصياً ثم انسخ مفتاح API.',
    limitNoteEn: 'Free community key',
    limitNoteAr: 'مفتاح مجتمعي مجاني',
  },
] as const;

export const MAX_USER_API_KEY_LENGTH = 256;

export type ApiKeyValidationResult =
  | {ok: true; value: string}
  | {ok: false; reason: 'whitespace' | 'too-long' | 'control-chars'};

export function validateUserApiKey(raw: string): ApiKeyValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {ok: true, value: ''};
  }
  if (trimmed.length > MAX_USER_API_KEY_LENGTH) {
    return {ok: false, reason: 'too-long'};
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return {ok: false, reason: 'control-chars'};
  }
  if (/\s/.test(trimmed)) {
    return {ok: false, reason: 'whitespace'};
  }
  return {ok: true, value: trimmed};
}

/** Masks a saved key for non-sensitive UI preview (never renders full key). */
export function maskApiKey(key: string): string {
  const clean = key.trim();
  if (!clean) return '';
  if (clean.length <= 6) return '••••••';
  return `${clean.slice(0, 3)}••••${clean.slice(-3)}`;
}

/**
 * Generates a short non-reversible fingerprint so React Query caches refresh
 * when the user edits or deletes a key without placing the raw key in queryKey.
 */
export function apiKeyFingerprint(key: string): string {
  const clean = key.trim();
  if (!clean) return 'none';
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `k_${(h >>> 0).toString(36)}_${clean.length}`;
}

export type UserApiKeysMap = Record<UserApiKeyService, string>;

const EMPTY_KEYS: UserApiKeysMap = {
  waqi: '',
  firms: '',
  owm: '',
  aisstream: '',
  openchargemap: '',
};

interface UserApiKeysState {
  keys: UserApiKeysMap;
  setKey: (service: UserApiKeyService, rawValue: string) => ApiKeyValidationResult;
  removeKey: (service: UserApiKeyService) => void;
  clearAllKeys: () => void;
}

export const useUserApiKeysStore = create<UserApiKeysState>()(
  persist(
    (set) => ({
      keys: {...EMPTY_KEYS},

      setKey: (service, rawValue) => {
        const result = validateUserApiKey(rawValue);
        if (!result.ok) return result;
        set((state) => ({
          keys: {
            ...state.keys,
            [service]: result.value,
          },
        }));
        return result;
      },

      removeKey: (service) => {
        set((state) => ({
          keys: {
            ...state.keys,
            [service]: '',
          },
        }));
      },

      clearAllKeys: () => {
        set({keys: {...EMPTY_KEYS}});
      },
    }),
    {
      name: 'saqr:user-api-keys:v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        keys: state.keys,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as {keys?: Partial<Record<UserApiKeyService, unknown>>} | undefined;
        const safeKeys: UserApiKeysMap = {...EMPTY_KEYS};
        for (const meta of USER_API_KEY_SERVICES) {
          const candidate = persisted?.keys?.[meta.id];
          if (typeof candidate === 'string') {
            const check = validateUserApiKey(candidate);
            if (check.ok) safeKeys[meta.id] = check.value;
          }
        }
        return {
          ...currentState,
          keys: safeKeys,
        };
      },
    },
  ),
);
