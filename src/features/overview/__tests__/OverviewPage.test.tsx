import {render, screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {describe, expect, it} from 'vitest';
import {AppProviders} from '@/app/providers/AppProviders';
import {OverviewPage} from '@/features/overview/OverviewPage';

describe('OverviewPage', () => {
  it('renders observatory heading, honest placeholders, and source registry', () => {
    render(
      <MemoryRouter>
        <AppProviders>
          <OverviewPage />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', {name: /Global Pulse Observatory/i})).toBeInTheDocument();
    expect(screen.getByText(/No updates recorded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/World Bank Open Data API/i)).toBeInTheDocument();
    expect(screen.getByText(/MapLibre GL Canvas/i)).toBeInTheDocument();
  });
});
