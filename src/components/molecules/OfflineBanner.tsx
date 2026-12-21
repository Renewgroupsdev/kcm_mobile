import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';

const useStyles = makeStyles(t => ({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.colors.warningBg, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.lg },
  text: { marginLeft: t.spacing.sm, flex: 1 },
}));

/** Offline notice. `visible` is driven by useConnectivity (see ConnectivityBanner); message overrides the default text. */
export function OfflineBanner({ visible = true, message }: { visible?: boolean; message?: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  if (!visible) {
    return null;
  }
  return (
    <View style={s.bar} accessibilityRole="alert">
      <Icon name="wifi-off" color="warning" size={18} />
      <AppText variant="bodySmall" color="warning" style={s.text}>{message ?? t('state.offline')}</AppText>
    </View>
  );
}
