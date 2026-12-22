import {fireEvent, render, screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {afterEach, describe, expect, it} from 'vitest';
import {AppProviders} from '@/app/providers/AppProviders';
import {SettingsPage} from '@/features/settings/SettingsPage';
import {TRANSLATIONS} from '@/i18n/translations';
import {usePreferencesStore} from '@/store/usePreferencesStore';

describe('i18n and language switching', () => {
  afterEach(() => {
    usePreferencesStore.getState().resetPreferences();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('keeps matching top-level translation keys for English and Arabic', () => {
    expect(Object.keys(TRANSLATIONS.ar).sort()).toEqual(Object.keys(TRANSLATIONS.en).sort());
    expect(Object.keys(TRANSLATIONS.ar.nav.items).sort()).toEqual(
      Object.keys(TRANSLATIONS.en.nav.items).sort(),
    );
    expect(Object.keys(TRANSLATIONS.ar.modules).sort()).toEqual(
      Object.keys(TRANSLATIONS.en.modules).sort(),
    );
  });

  it('switches SettingsPage between English (LTR) and Arabic (RTL)', () => {
    render(
      <MemoryRouter>
        <AppProviders>
          <SettingsPage />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', {name: 'Settings'})).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('ltr');

    fireEvent.click(screen.getByRole('button', {name: /العربية/i}));

    expect(screen.getByRole('heading', {name: 'الإعدادات'})).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');

    fireEvent.click(screen.getByRole('button', {name: /English/i}));

    expect(screen.getByRole('heading', {name: 'Settings'})).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
  });
});
