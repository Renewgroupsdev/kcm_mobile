/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async k => (store.has(k) ? store.get(k) : null)),
      setItem: jest.fn(async (k, v) => { store.set(k, v); }),
      removeItem: jest.fn(async k => { store.delete(k); }),
      getAllKeys: jest.fn(async () => Array.from(store.keys())),
      removeMany: jest.fn(async ks => ks.forEach(k => store.delete(k))),
    },
  };
});
jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  return { GestureHandlerRootView: View };
});

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(async () => ({ didCancel: true })),
  launchImageLibrary: jest.fn(async () => ({ didCancel: true })),
}));
jest.mock('react-native-geolocation-service', () => ({
  __esModule: true,
  default: { requestAuthorization: jest.fn(async () => 'granted'), getCurrentPosition: jest.fn() },
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('@react-native-vector-icons/material-design-icons/static', () => {
  const { Text } = require('react-native');
  return { MaterialDesignIcons: ({ name }) => <Text>{name}</Text> };
});
jest.mock('react-native-gifted-charts', () => ({ BarChart: 'BarChart', LineChart: 'LineChart' }));
jest.mock('@shopify/flash-list', () => {
  const { FlatList } = require('react-native');
  return { FlashList: FlatList };
});

jest.mock('react-native-vision-camera', () => ({
  Camera: 'Camera',
  useCameraDevice: () => ({ id: 'back' }),
  useCameraPermission: () => ({ hasPermission: true, requestPermission: jest.fn() }),
  useObjectOutput: () => ({}),
  usePhotoOutput: () => ({ capturePhotoToFile: jest.fn(async () => ({ filePath: '/tmp/p.jpg' })) }),
}));
jest.mock('react-native-haptic-feedback', () => ({ __esModule: true, default: { trigger: jest.fn() } }));
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => () => undefined), fetch: jest.fn(async () => ({ isConnected: true })) },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    requestPermission: jest.fn(async () => ({ authorizationStatus: 1 })),
    createChannel: jest.fn(async () => 'kcm-default'),
    createTriggerNotification: jest.fn(async () => 'n1'),
    displayNotification: jest.fn(async () => 'n2'),
    cancelNotification: jest.fn(async () => undefined),
    getInitialNotification: jest.fn(async () => null),
    onForegroundEvent: jest.fn(() => () => undefined),
    setNotificationCategories: jest.fn(async () => undefined),
    getTriggerNotificationIds: jest.fn(async () => []),
  },
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  EventType: { PRESS: 1 },
  TriggerType: { TIMESTAMP: 0 },
}));
jest.mock('react-native-share', () => ({ __esModule: true, default: { open: jest.fn(async () => ({})) } }));
jest.mock('react-native-html-to-pdf', () => ({ generatePDF: jest.fn(async () => ({ filePath: '/cache/x.pdf' })) }));
jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: { fs: { dirs: { CacheDir: '/cache', DocumentDir: '/docs' }, writeFile: jest.fn(async () => undefined), exists: jest.fn(async () => true), mkdir: jest.fn(async () => undefined), cp: jest.fn(async () => undefined) } },
}));

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('react-native-maps', () => {
  const { View } = require('react-native');
  const M = props => <View {...props} />;
  return { __esModule: true, default: M, Marker: M, Polygon: M, Polyline: M };
});

jest.mock('react-native-keychain', () => {
  const mockStore = {};
  return {
    ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'u' },
    setGenericPassword: jest.fn(async (u, p, o) => { mockStore[o.service] = { username: u, password: p }; return true; }),
    getGenericPassword: jest.fn(async o => mockStore[o.service] ?? false),
    resetGenericPassword: jest.fn(async o => { delete mockStore[o.service]; return true; }),
  };
});

jest.mock('react-native-data-scanner', () => ({ DataScanner: { scanBarcode: jest.fn(async () => { throw new Error('not supported in tests'); }) } }));
