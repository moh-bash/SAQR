import {createBrowserRouter, RouterProvider} from 'react-router-dom';
import {AppShell} from '@/components/layout/AppShell';
import {ErrorBoundary} from '@/components/shared/ErrorBoundary';
import {AirportsPage} from '@/features/airports/AirportsPage';
import {AtlasPage} from '@/features/atlas/AtlasPage';
import {AircraftPage} from '@/features/aviation/AircraftPage';
import {CountriesPage} from '@/features/countries/CountriesPage';
import {IndicatorsPage} from '@/features/indicators/IndicatorsPage';
import {InfrastructurePage} from '@/features/infrastructure/InfrastructurePage';
import {NotFoundPage} from '@/features/not-found/NotFoundPage';
import {OverviewPage} from '@/features/overview/OverviewPage';
import {PopulationPage} from '@/features/population/PopulationPage';
import {SettingsPage} from '@/features/settings/SettingsPage';
import {SurveillancePage} from '@/features/surveillance/SurveillancePage';

export const appRoutes = [
  {
    path: '/',
    element: (
      <ErrorBoundary>
        <AtlasPage />
      </ErrorBoundary>
    ),
  },
  {
    element: <AppShell />,
    children: [
      {path: '/overview', element: <OverviewPage />},
      {path: '/countries', element: <CountriesPage />},
      {path: '/population', element: <PopulationPage />},
      {path: '/airports', element: <AirportsPage />},
      {path: '/aircraft', element: <AircraftPage />},
      {path: '/surveillance', element: <SurveillancePage />},
      {path: '/infrastructure', element: <InfrastructurePage />},
      {path: '/indicators', element: <IndicatorsPage />},
      {path: '/settings', element: <SettingsPage />},
      {path: '*', element: <NotFoundPage />},
    ],
  },
];

const router = createBrowserRouter(appRoutes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
