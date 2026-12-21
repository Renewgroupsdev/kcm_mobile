import { Linking } from 'react-native';
import { callNumber, openWhatsApp } from '@/core/services/phone';
import { distanceMeters, isInsidePolygon } from '@/core/services/location';
import { printToPdf, saveBase64Pdf } from '@/core/services/files';
import { scheduleLocal, requestNotificationPermission } from '@/core/services/notifications';
import { scanBarcode } from '@/core/services/camera';
import { DataScanner } from 'react-native-data-scanner';

const square = [{ lat: 0, lng: 0 }, { lat: 0, lng: 10 }, { lat: 10, lng: 10 }, { lat: 10, lng: 0 }];

describe('geo', () => {
  it('point in polygon', () => {
    expect(isInsidePolygon({ lat: 5, lng: 5 }, square)).toBe(true);
    expect(isInsidePolygon({ lat: 11, lng: 5 }, square)).toBe(false);
    expect(isInsidePolygon({ lat: 5, lng: -1 }, square)).toBe(false);
    expect(isInsidePolygon({ lat: 5, lng: 5 }, square.slice(0, 2))).toBe(false);
  });
  it('concave polygon', () => {
    const L = [{ lat: 0, lng: 0 }, { lat: 0, lng: 10 }, { lat: 5, lng: 10 }, { lat: 5, lng: 5 }, { lat: 10, lng: 5 }, { lat: 10, lng: 0 }];
    expect(isInsidePolygon({ lat: 8, lng: 2 }, L)).toBe(true);
    expect(isInsidePolygon({ lat: 8, lng: 8 }, L)).toBe(false);
  });
  it('haversine ~111km per degree latitude', () => {
    expect(Math.round(distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) / 1000)).toBe(111);
  });
});

describe('phone', () => {
  it('builds tel and wa.me links', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await callNumber('98400 12345');
    await openWhatsApp('98400 12345', 'hi there');
    expect(spy).toHaveBeenNthCalledWith(1, 'tel:9840012345');
    expect(spy).toHaveBeenNthCalledWith(2, 'https://wa.me/919840012345?text=hi%20there');
  });
});

describe('files / notifications / scanner', () => {
  it('pdf helpers return paths', async () => {
    expect(await saveBase64Pdf('AAA', 'bill 1')).toBe('/cache/bill_1.pdf');
    expect(await printToPdf('<p>x</p>', 'slip')).toBe('/cache/x.pdf');
  });
  it('notifications', async () => {
    expect(await requestNotificationPermission()).toBe(true);
    expect(await scheduleLocal({ title: 't', body: 'b', at: new Date() })).toBe('n1');
  });
  it('scanner returns the code, null on cancel, null + message when unsupported', async () => {
    const scan = DataScanner.scanBarcode as jest.Mock;
    scan.mockResolvedValueOnce({ value: ' ABC123 ', format: 'qr' });
    expect(await scanBarcode()).toBe('ABC123');
    scan.mockRejectedValueOnce(new Error('User cancelled'));
    expect(await scanBarcode()).toBeNull();
    scan.mockRejectedValueOnce(new Error('not supported'));
    expect(await scanBarcode()).toBeNull();
  });
});
