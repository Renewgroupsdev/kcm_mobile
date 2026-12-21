import React, { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { IconButton } from '../atoms/IconButton';

export interface BottomSheetProps extends PropsWithChildren {
  visible: boolean;
  onClose: () => void;
  title?: string;
}

const useStyles = makeStyles(t => ({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: t.colors.overlay },
  sheet: { backgroundColor: t.colors.surface, borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg, maxHeight: '85%', paddingBottom: t.spacing.xl, ...t.elevation.sheet },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.colors.border, marginTop: t.spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: t.spacing.lg, paddingRight: t.spacing.sm },
  body: { paddingHorizontal: t.spacing.lg },
}));

/** Modal-based bottom sheet (no extra library). */
export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel={t('action.close')} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <View style={s.head}>
            <AppText variant="h2" accessibilityRole="header">{title ?? ''}</AppText>
            <IconButton icon="close" accessibilityLabel={t('action.close')} onPress={onClose} />
          </View>
          <View style={s.body}>{children}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
