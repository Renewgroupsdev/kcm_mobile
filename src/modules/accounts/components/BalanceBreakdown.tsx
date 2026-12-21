import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText } from '@/components/atoms';
import { makeStyles } from '@/core/theme';
import { Paise } from '@/domain/models';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: t.spacing.md, marginTop: t.spacing.md },
  cell: { flex: 1 },
}));

/** Due now (payable) vs retention vs TDS (both held, not payable now) vs total pending. */
export function BalanceBreakdown({ dueNow, retention, tds, totalPending }: { dueNow: Paise; retention: Paise; tds: Paise; totalPending: Paise }) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <View>
      <AppText variant="caption" color="textSecondary">{t('followup.dueNow')}</AppText>
      <AmountText paise={dueNow} variant="h1" sensitive bold />
      <View style={s.row}>
        {[['followup.retention', retention], ['followup.tds', tds], ['followup.totalPending', totalPending]].map(([k, v]) => (
          <View key={k as string} style={s.cell}>
            <AppText variant="caption" color="textMuted">{t(k as string)}</AppText>
            <AmountText paise={v as number} variant="body" sensitive color="textSecondary" />
          </View>
        ))}
      </View>
    </View>
  );
}
