import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { navigateTo } from './navigationRef';

/** Typed-enough navigation helper for screens/ViewModels: navigateTo(screenId, params), goBack(). */
export function useAppNavigation() {
  const nav = useNavigation();
  return useMemo(
    () => ({
      navigateTo,
      goBack: () => (nav.canGoBack() ? nav.goBack() : undefined),
      canGoBack: () => nav.canGoBack(),
    }),
    [nav],
  );
}
