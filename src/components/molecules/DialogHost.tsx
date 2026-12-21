import React from 'react';
import { useDialogStore } from '@/core/ui/dialogStore';
import { ConfirmDialog } from './ConfirmDialog';

/** Renders the dialog opened by confirmDialog(). Mount once near the app root. */
export function DialogHost() {
  const current = useDialogStore(s => s.current);
  const close = (ok: boolean) => {
    current?.resolve(ok);
    useDialogStore.setState({ current: null });
  };
  return (
    <ConfirmDialog
      visible={!!current} title={current?.title ?? ''} message={current?.message} confirmLabel={current?.confirmLabel}
      cancelLabel={current?.cancelLabel} destructive={current?.destructive} icon={current?.icon}
      onConfirm={() => close(true)} onCancel={() => close(false)}
    />
  );
}
