import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProviders } from '@/app/AppProviders';
import { bootstrap } from '@/app/bootstrap';
import { RootNavigator } from '@/app/navigation/RootNavigator';
import { ConnectivityBanner } from '@/components/molecules/ConnectivityBanner';
import { ToastHost } from '@/components/molecules/Toast';
import { BarcodeScannerHost } from '@/core/services/camera/BarcodeScannerScreen';

/** App root: gestures > safe area > providers > navigator. Renders after bootstrap (i18n, mock DB, session restored). */
export function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    bootstrap().finally(() => setReady(true));
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProviders>
          {ready ? <ConnectivityBanner /> : null}
          {ready ? <RootNavigator /> : null}
          <BarcodeScannerHost />
          <ToastHost />
        </AppProviders>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
