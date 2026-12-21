import React, { useEffect, useMemo } from 'react';
import { Linking } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ErrorState } from '@/components/molecules';
import { flushPendingNavigation, handleDeepLink, navigationRef, NavConfigContext, buildNavigation, registry, SCREEN, openNotificationTarget } from '@/core/navigation';
import { startReminderTriggers } from '@/core/services/reminders';
import { registerForPush } from '@/core/services/push';
import { registerNotificationTapHandler } from '@/core/services/notifications';
import { useSessionStore } from '@/core/session';
import { useTheme } from '@/core/theme';
import { useNavigationQuery } from '@/data/queries';
import { LoginScreen, SplashScreen, RolePickerScreen } from '@/modules/auth';
import { guarded } from './GuardedScreen';
import { MainTabs } from './MainTabs';

const Stack = createNativeStackNavigator();
const AuthStack = createNativeStackNavigator();

/** Not logged in: Login only. */
function AuthFlow() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name={SCREEN.login} component={LoginScreen} />
    </AuthStack.Navigator>
  );
}

/** Logged in: tabs + every registered screen as a stack screen (any screen can be pushed from anywhere). */
function AppFlow() {
  const user = useSessionStore(s => s.user);
  const nav = useNavigationQuery(!!user);
  const config = useMemo(() => buildNavigation(nav.data ?? [], user), [nav.data, user]);
  const registered = registry.all().length; // re-read when screens are added (e.g. Fast Refresh) so every id has a stack route
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const screens = useMemo(() => registry.all().filter(d => d.module !== 'auth').map(d => ({ def: d, Comp: guarded(d) })), [registered]);

  useEffect(() => {
    const unsub = registerNotificationTapHandler(d => openNotificationTarget(d.type, d.entityId));
    const sub = Linking.addEventListener('url', e => handleDeepLink(e.url));
    Linking.getInitialURL().then(handleDeepLink).catch(() => undefined);
    return () => {
      unsub();
      sub.remove();
    };
  }, []);

  // Local reminders (follow-ups, renewals, e-way, returnables): on start, on foreground and after mutations. Also register for push.
  useEffect(() => {
    registerForPush();
    return startReminderTriggers();
  }, [user?.id]);

  useEffect(() => {
    if (nav.data) {
      const id = setTimeout(flushPendingNavigation, 0);
      return () => clearTimeout(id);
    }
  }, [nav.data]);

  if (nav.isError) {
    return <ErrorState onRetry={nav.refetch} />;
  }
  if (!nav.data) {
    return <SplashScreen />;
  }
  return (
    <NavConfigContext.Provider value={config}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabs} />
        {screens.map(({ def, Comp }) => (
          <Stack.Screen key={def.id} name={def.id} component={Comp} options={{ presentation: def.presentation === 'fullScreenModal' ? 'fullScreenModal' : def.presentation === 'modal' ? 'modal' : 'card' }} />
        ))}
      </Stack.Navigator>
    </NavConfigContext.Provider>
  );
}

/** Splash -> Login | RolePicker | App, driven by session state. */
export function RootNavigator() {
  const user = useSessionStore(s => s.user);
  const activeRole = useSessionStore(s => s.activeRole);
  const c = useTheme().colors;
  const theme = useMemo(
    () => ({ ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: c.primary, background: c.background, card: c.surface, text: c.textPrimary, border: c.border } }),
    [c],
  );
  return (
    <NavigationContainer ref={navigationRef} theme={theme}>
      {!user ? <AuthFlow /> : user.roles.length > 1 && !activeRole ? <RolePickerScreen /> : <AppFlow />}
    </NavigationContainer>
  );
}
