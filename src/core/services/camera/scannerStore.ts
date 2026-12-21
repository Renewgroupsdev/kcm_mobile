import { create } from 'zustand';

interface ScannerState { visible: boolean; resolve: ((code: string | null) => void) | null }
export const useScannerStore = create<ScannerState>(() => ({ visible: false, resolve: null }));

/** Opens the scanner modal and resolves with the code (null if closed). */
export function openScanner(): Promise<string | null> {
  return new Promise(resolve => useScannerStore.setState({ visible: true, resolve }));
}

export function closeScanner(code: string | null): void {
  const { resolve } = useScannerStore.getState();
  useScannerStore.setState({ visible: false, resolve: null });
  resolve?.(code);
}
