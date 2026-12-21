import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

/** Short success buzz (scan success etc.). Never throws. */
export function hapticSuccess(): void {
  try {
    ReactNativeHapticFeedback.trigger('notificationSuccess');
  } catch {
    // no haptics on this device
  }
}
