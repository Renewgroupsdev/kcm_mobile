import React from 'react';
import { View } from 'react-native';
import { AmountText, AppText } from '@/components/atoms';
import { makeStyles } from '@/core/theme';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: t.spacing.xs },
}));

/** Label + masked-by-permission amount. */
export function MoneyRow({ label, paise, bold, muted }: { label: string; paise: number; bold?: boolean; muted?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <AppText variant="body" color="textSecondary">{label}</AppText>
      <AmountText paise={paise} sensitive bold={bold} color={muted ? 'textSecondary' : undefined} />
    </View>
  );
}
