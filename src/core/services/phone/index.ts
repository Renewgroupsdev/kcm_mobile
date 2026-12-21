import { Linking } from 'react-native';

const digits = (n: string) => n.replace(/[^\d+]/g, '');

/** Opens the dialer. */
export function callNumber(phone: string): Promise<void> {
  return Linking.openURL(`tel:${digits(phone)}`);
}

/** Opens WhatsApp chat (India +91 added to bare 10-digit numbers). */
export function openWhatsApp(phone: string, text = ''): Promise<void> {
  const d = digits(phone).replace(/^\+/, '');
  const full = d.length === 10 ? `91${d}` : d;
  return Linking.openURL(`https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ''}`);
}
