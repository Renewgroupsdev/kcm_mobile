import { formatINR, toPaise, fromPaise } from '@/core/utils/money';

describe('money', () => {
  it('formats Indian grouping', () => {
    expect(formatINR(13088100)).toBe('₹1,30,881');
    expect(formatINR(11225000)).toBe('₹1,12,250');
    expect(formatINR(500)).toBe('₹5');
  });
  it('formats compact crore/lakh', () => {
    expect(formatINR(5000000000, { compact: true })).toBe('₹5 Cr');
    expect(formatINR(250000000, { compact: true })).toBe('₹25 L');
  });
  it('formats decimals and negatives', () => {
    expect(formatINR(13088150, { decimals: 2 })).toBe('₹1,30,881.50');
    expect(formatINR(-8050000)).toBe('-₹80,500');
  });
  it('converts paise', () => {
    expect(toPaise(1.1)).toBe(110);
    expect(fromPaise(13088100)).toBe(130881);
  });
});
