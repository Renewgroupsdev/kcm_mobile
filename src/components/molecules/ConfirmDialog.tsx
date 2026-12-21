import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
import { Icon, IconName } from '../atoms/Icon';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  /** Icon in the coloured circle on top. Default: alert for destructive, help for the rest. */
  icon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

const useStyles = makeStyles(t => ({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
  backdrop: { ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: t.colors.overlay },
  box: { width: '100%', maxWidth: 380, backgroundColor: t.colors.surface, borderRadius: 28, paddingHorizontal: t.spacing.xl, paddingBottom: t.spacing.xl, paddingTop: 52, alignItems: 'center', ...t.elevation.sheet },
  halo: { position: 'absolute', top: -36, width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 5 },
  message: { marginTop: t.spacing.sm },
  actions: { flexDirection: 'row', alignSelf: 'stretch', marginTop: t.spacing.xl, gap: t.spacing.md },
  btn: { flex: 1 },
}));

/** Confirm / cancel modal: floating icon badge, centred text, two equal buttons, springs in. */
export function ConfirmDialog({
  visible, title, message, confirmLabel, cancelLabel, destructive, loading, icon, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) {
      pop.setValue(0);
      Animated.spring(pop, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start();
    } else {
      pop.setValue(0);
    }
  }, [visible, pop]);
  const tone = destructive ? { bg: c.dangerBg, fg: 'danger' as const } : { bg: c.infoBg, fg: 'info' as const };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.fill}>
        <Pressable style={s.backdrop} onPress={onCancel} accessibilityLabel={t('action.cancel')} />
        <Animated.View
          style={[s.box, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}
          accessibilityViewIsModal>
          <View style={[s.halo, { backgroundColor: tone.bg, borderColor: c.surface }]}>
            <Icon name={icon ?? (destructive ? 'alert-outline' : 'help-circle-outline')} size={34} color={tone.fg} />
          </View>
          <AppText variant="h1" align="center" accessibilityRole="header">{title}</AppText>
          {message ? <AppText color="textSecondary" align="center" style={s.message}>{message}</AppText> : null}
          <View style={s.actions}>
            <View style={s.btn}><Button title={cancelLabel ?? t('action.cancel')} variant="secondary" size="md" fullWidth onPress={onCancel} /></View>
            <View style={s.btn}>
              <Button title={confirmLabel ?? t('action.confirm')} variant={destructive ? 'danger' : 'primary'} size="md" fullWidth loading={loading} onPress={onConfirm} />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
