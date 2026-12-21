/** Money helpers. Models store integer paise; ₹ only at display time. */

/** Converts rupees to integer paise. */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Converts integer paise to rupees. */
export function fromPaise(paise: number): number {
  return paise / 100;
}

export interface FormatINROptions {
  /** Fraction digits. Default 0. */
  decimals?: 0 | 2;
  /** "₹5 Cr" / "₹25 L" / "₹12 K" style. */
  compact?: boolean;
}

function groupIndian(intPart: string): string {
  if (intPart.length <= 3) {
    return intPart;
  }
  const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${intPart.slice(-3)}`;
}

function trimFraction(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

/**
 * Formats integer paise as Indian rupees.
 * @example formatINR(13088100) // "₹1,30,881"
 * @example formatINR(50000000000, { compact: true }) // "₹5 Cr"
 */
export function formatINR(paise: number, opts: FormatINROptions = {}): string {
  const { decimals = 0, compact = false } = opts;
  const sign = paise < 0 ? '-' : '';
  const rupees = Math.abs(paise) / 100;

  if (compact) {
    if (rupees >= 1e7) {
      return `${sign}₹${trimFraction(rupees / 1e7)} Cr`;
    }
    if (rupees >= 1e5) {
      return `${sign}₹${trimFraction(rupees / 1e5)} L`;
    }
    if (rupees >= 1e3) {
      return `${sign}₹${trimFraction(rupees / 1e3)} K`;
    }
  }
  const [intPart, frac] = rupees.toFixed(decimals).split('.');
  return `${sign}₹${groupIndian(intPart)}${frac ? `.${frac}` : ''}`;
}
