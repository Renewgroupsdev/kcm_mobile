import AsyncStorage from '@react-native-async-storage/async-storage';

/** Reads and JSON-parses a value. Returns null if missing or invalid. */
export async function getItem<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw == null) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** JSON-stringifies and stores a value. */
export async function setItem<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

/** Removes one key. */
export async function removeItem(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

/** Removes every key starting with `ns` (e.g. "kcm.mock."). */
export async function clearNamespace(ns: string): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const mine = keys.filter(k => k.startsWith(ns));
  if (mine.length) {
    await AsyncStorage.removeMany(mine);
  }
}
