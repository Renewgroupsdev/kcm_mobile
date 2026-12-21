import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProviders } from '@/app/AppProviders';
import { bootstrap } from '@/app/bootstrap';
import { ToastHost } from '@/components/molecules/Toast';
import { ComponentGalleryScreen, HomePlaceholder } from '@/modules/common';

/** Temporary screen switch until the central navigator arrives (Phase 4). */
function Root() {
  const [gallery, setGallery] = useState(false);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (gallery) {
        setGallery(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [gallery]);
  return gallery ? <ComponentGalleryScreen onBack={() => setGallery(false)} /> : <HomePlaceholder onOpenGallery={() => setGallery(true)} />;
}

/** App root: gestures > safe area > providers > screens. Renders after bootstrap (i18n ready). */
export function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    bootstrap().finally(() => setReady(true));
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProviders>
          {ready ? <Root /> : null}
          <ToastHost />
        </AppProviders>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
