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
