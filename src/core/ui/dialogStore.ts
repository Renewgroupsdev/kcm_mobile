import { create } from 'zustand';
import { IconName } from '@/components/atoms/Icon';

export interface DialogOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: IconName;
}
interface DialogState { current: (DialogOptions & { resolve: (ok: boolean) => void }) | null }

export const useDialogStore = create<DialogState>(() => ({ current: null }));

/**
 * Opens the app's confirm dialog from anywhere (replaces Alert.alert). Pass already-translated text.
 * @returns true when the user confirms, false when they cancel.
 */
export function confirmDialog(options: DialogOptions): Promise<boolean> {
  return new Promise(resolve => {
    useDialogStore.getState().current?.resolve(false);
    useDialogStore.setState({ current: { ...options, resolve } });
  });
}
