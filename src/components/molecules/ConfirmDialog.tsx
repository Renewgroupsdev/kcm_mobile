import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const useStyles = makeStyles(t => ({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
  backdrop: { ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: t.colors.overlay },
  box: { width: '100%', maxWidth: 420, backgroundColor: t.colors.surface, borderRadius: t.radius.lg, padding: t.spacing.xl, ...t.elevation.sheet },
  gap: { height: t.spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: t.spacing.xl },
  space: { width: t.spacing.sm },
}));

/** Confirm / cancel modal. */
export function ConfirmDialog({
  visible, title, message, confirmLabel, cancelLabel, destructive, loading, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.fill}>
        <Pressable style={s.backdrop} onPress={onCancel} accessibilityLabel={t('action.cancel')} />
        <View style={s.box} accessibilityViewIsModal>
          <AppText variant="h2">{title}</AppText>
          {message ? (<><View style={s.gap} /><AppText color="textSecondary">{message}</AppText></>) : null}
          <View style={s.actions}>
            <Button title={cancelLabel ?? t('action.cancel')} variant="ghost" size="md" onPress={onCancel} />
            <View style={s.space} />
            <Button
              title={confirmLabel ?? t('action.confirm')}
              variant={destructive ? 'danger' : 'primary'}
              size="md"
              loading={loading}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
