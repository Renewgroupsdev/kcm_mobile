import { ID, Paise, StockLot } from '@/domain/models';

/** Thrown when stock is not enough. Stock can never go negative. */
export class InsufficientStockError extends Error {
  constructor(public readonly available: number, public readonly requested: number) {
    super(`INSUFFICIENT_STOCK: available ${available}, requested ${requested}`);
    this.name = 'InsufficientStockError';
  }
}

export interface Consumption { lotId: ID; qty: number; rate: Paise }
export interface FifoResult { consumed: Consumption[]; cost: Paise }

/** Total quantity of an item in a store. */
export function availableQty(lots: StockLot[], itemId: ID, storeId: ID): number {
  return lots.filter(l => l.itemId === itemId && l.storeId === storeId).reduce((s, l) => s + l.qty, 0);
}

/**
 * FIFO issue over the given lots (pre-filtered to one item + store). Oldest receivedAt first.
 * Pure: does not mutate lots.
 * @throws InsufficientStockError
 */
export function issueFIFO(lots: StockLot[], qty: number): FifoResult {
  const available = lots.reduce((s, l) => s + l.qty, 0);
  if (qty <= 0 || qty > available) {
    throw new InsufficientStockError(available, qty);
  }
  let left = qty;
  const consumed: Consumption[] = [];
  for (const lot of [...lots].filter(l => l.qty > 0).sort((a, b) => a.receivedAt.localeCompare(b.receivedAt))) {
    if (left === 0) {
      break;
    }
    const take = Math.min(lot.qty, left);
    consumed.push({ lotId: lot.id, qty: take, rate: lot.rate });
    left -= take;
  }
  return { consumed, cost: consumed.reduce((s, c) => s + c.qty * c.rate, 0) };
}

export interface StoreQty { storeId: ID; storeName: string; qty: number }

/** Other stores that can cover the whole requested quantity -> suggest a transfer instead of a purchase request. */
export const transferSuggestion = (stock: StoreQty[], qty: number, myStoreId: ID): StoreQty[] =>
  stock.filter(s => s.storeId !== myStoreId && s.qty >= qty).sort((a, b) => b.qty - a.qty);

/** Goods receipt line check: received + short <= pending, damaged <= received. */
export function grnLineError(l: { pending: number; received: number; damaged: number; short: number; free?: number }): 'OVER' | 'DAMAGED' | 'NEGATIVE' | null {
  if ([l.pending, l.received, l.damaged, l.short, l.free ?? 0].some(v => !(v >= 0))) {
    return 'NEGATIVE';
  }
  if (l.received + l.short > l.pending) {
    return 'OVER';
  }
  return l.damaged > l.received ? 'DAMAGED' : null;
}

/** Stock list chips. */
export const stockBadge = (available: number, lowQty: number): 'OUT' | 'LOW' | 'OK' => (available <= 0 ? 'OUT' : available <= lowQty ? 'LOW' : 'OK');
