import React from 'react';
import { navigateTo, registry, SCREEN, useAppNavigation } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { ComponentGalleryScreen } from './screens/ComponentGalleryScreen';
import { DevMenuScreen } from './screens/dev/DevMenuScreen';
import { LanguageScreen } from './screens/LanguageScreen';
import { MoreScreen } from './screens/MoreScreen';
import { NotAllowedScreen } from './screens/NotAllowedScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ProfileScreen } from './screens/ProfileScreen';

export * from './screens/ComponentGalleryScreen';
export * from './screens/dev/DevMenuScreen';
export * from './screens/ComingSoonScreen';
export * from './screens/NotAllowedScreen';
export * from './screens/NotificationsScreen';
export * from './screens/ProfileScreen';
export * from './screens/MoreScreen';
export * from './screens/LanguageScreen';

function DevMenuRoute() {
  const nav = useAppNavigation();
  return React.createElement(DevMenuScreen, { onBack: nav.goBack, onOpenGallery: () => navigateTo(SCREEN.gallery) });
}
function GalleryRoute() {
  const nav = useAppNavigation();
  return React.createElement(ComponentGalleryScreen, { onBack: nav.goBack });
}

export function registerCommonScreens(): void {
  registry.registerMany([
    { id: SCREEN.more, component: MoreScreen, titleKey: 'nav.more', icon: 'dots-horizontal', module: 'common', headerShown: false },
    { id: SCREEN.notifications, component: NotificationsScreen, titleKey: 'nav.notifications', icon: 'bell-outline', permissions: [P.NOTIFICATIONS], module: 'common', headerShown: false },
    { id: SCREEN.profile, component: ProfileScreen, titleKey: 'profile.title', icon: 'account-circle-outline', module: 'common', headerShown: false },
    { id: SCREEN.language, component: LanguageScreen, titleKey: 'lang.title', icon: 'translate', module: 'common', headerShown: false },
    { id: SCREEN.notAllowed, component: NotAllowedScreen, titleKey: 'common.notAllowedTitle', module: 'common', headerShown: false },
    { id: SCREEN.devMenu, component: DevMenuRoute, titleKey: 'dev.title', icon: 'wrench', permissions: [P.DEV_MENU], module: 'common', headerShown: false },
    { id: SCREEN.gallery, component: GalleryRoute, titleKey: 'dev.gallery', icon: 'palette', permissions: [P.DEV_MENU], module: 'common', headerShown: false },
  ]);
}
