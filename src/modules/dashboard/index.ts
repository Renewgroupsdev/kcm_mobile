import { registry, SCREEN } from '@/core/navigation';
import { HomeScreen } from './screens/HomeScreen';

export * from './screens/HomeScreen';

export function registerDashboardScreens(): void {
  registry.register({ id: SCREEN.home, component: HomeScreen, titleKey: 'nav.home', icon: 'view-dashboard', module: 'common', headerShown: false });
}
