import { registry, SCREEN } from '@/core/navigation';
import { LoginScreen } from './screens/LoginScreen';
import { RolePickerScreen } from './screens/RolePickerScreen';
import { SplashScreen } from './screens/SplashScreen';

export * from './screens/LoginScreen';
export * from './screens/RolePickerScreen';
export * from './screens/SplashScreen';

export function registerAuthScreens(): void {
  registry.registerMany([
    { id: SCREEN.splash, component: SplashScreen, titleKey: 'app.name', module: 'auth', headerShown: false },
    { id: SCREEN.login, component: LoginScreen, titleKey: 'auth.login', module: 'auth', headerShown: false },
    { id: SCREEN.rolePicker, component: RolePickerScreen, titleKey: 'auth.pickRole', module: 'auth', headerShown: false },
  ]);
}
