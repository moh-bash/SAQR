import {beforeEach, describe, expect, it} from 'vitest';
import {
  apiKeyFingerprint,
  maskApiKey,
  MAX_USER_API_KEY_LENGTH,
  USER_API_KEY_SERVICES,
  useUserApiKeysStore,
  validateUserApiKey,
} from '@/store/useUserApiKeysStore';

describe('User-Owned API Keys store & helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    useUserApiKeysStore.getState().clearAllKeys();
  });

  it('defines all 5 optional providers with HTTPS signup links and bilingual instructions', () => {
    const ids = USER_API_KEY_SERVICES.map((s) => s.id);
    expect(ids).toEqual(['waqi', 'firms', 'owm', 'aisstream', 'openchargemap']);

    for (const meta of USER_API_KEY_SERVICES) {
      expect(meta.signupUrl.startsWith('https://')).toBe(true);
      expect(meta.instructionsAr.length).toBeGreaterThan(10);
      expect(meta.instructionsEn.length).toBeGreaterThan(10);
    }
  });

  it('validates keys strictly (trim ok, empty ok, rejects spaces/control/too-long)', () => {
    expect(validateUserApiKey('  my-key-123  ')).toEqual({ok: true, value: 'my-key-123'});
    expect(validateUserApiKey('   ')).toEqual({ok: true, value: ''});
    expect(validateUserApiKey('bad key with space')).toEqual({ok: false, reason: 'whitespace'});
    expect(validateUserApiKey('bad\nkey')).toEqual({ok: false, reason: 'control-chars'});
    expect(validateUserApiKey('a'.repeat(MAX_USER_API_KEY_LENGTH + 1))).toEqual({
      ok: false,
      reason: 'too-long',
    });
  });

  it('masks keys safely and produces non-secret deterministic fingerprints', () => {
    expect(maskApiKey('')).toBe('');
    expect(maskApiKey('123456')).toBe('••••••');
    expect(maskApiKey('abcdef123456xyz')).toBe('abc••••xyz');

    const fpNone = apiKeyFingerprint('');
    const fpA = apiKeyFingerprint('secret-token-alpha-1');
    const fpA2 = apiKeyFingerprint('secret-token-alpha-1');
    const fpB = apiKeyFingerprint('secret-token-beta-2');

    expect(fpNone).toBe('none');
    expect(fpA).toBe(fpA2);
    expect(fpA).not.toBe(fpB);
    expect(fpA).not.toContain('secret');
    expect(fpA).not.toContain('alpha');
  });

  it('supports saving, editing, rejecting invalid edits without data loss, deleting, and clearing all keys', () => {
    const store = useUserApiKeysStore.getState();

    expect(store.setKey('waqi', '  waqi-demo-token-1  ').ok).toBe(true);
    expect(useUserApiKeysStore.getState().keys.waqi).toBe('waqi-demo-token-1');

    // Invalid edit must not overwrite valid key
    expect(store.setKey('waqi', 'bad token').ok).toBe(false);
    expect(useUserApiKeysStore.getState().keys.waqi).toBe('waqi-demo-token-1');

    // Valid edit updates key
    expect(store.setKey('waqi', 'waqi-demo-token-2').ok).toBe(true);
    expect(useUserApiKeysStore.getState().keys.waqi).toBe('waqi-demo-token-2');

    // Save another service and remove single key
    expect(store.setKey('owm', 'owm-key-99999').ok).toBe(true);
    store.removeKey('waqi');
    expect(useUserApiKeysStore.getState().keys.waqi).toBe('');
    expect(useUserApiKeysStore.getState().keys.owm).toBe('owm-key-99999');

    // Persisted locally under expected localStorage key
    const raw = localStorage.getItem('saqr:user-api-keys:v1');
    expect(raw).toBeTruthy();
    expect(raw).toContain('owm-key-99999');

    // Clear all removes everything
    store.clearAllKeys();
    const afterClear = useUserApiKeysStore.getState().keys;
    expect(Object.values(afterClear).every((v) => v === '')).toBe(true);
  });
});
