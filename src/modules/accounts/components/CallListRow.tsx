import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Icon, IconButton } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { makeStyles } from '@/core/theme';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { formatDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { CallListItem } from '@/domain/models/views';

const useStyles = makeStyles(t => ({
  top: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginTop: t.spacing.sm, alignItems: 'center' },
  muted: { marginTop: t.spacing.xs },
  card: { marginBottom: t.spacing.md },
}));

export interface CallListRowProps { item: CallListItem; onOpen: () => void; onCall: () => void; onWhatsApp: () => void }

/** One customer in the call list. Amber chip 1-30 days overdue, red above 30. */
export function CallListRow({ item: i, onOpen, onCall, onWhatsApp }: CallListRowProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const canSee = usePermission(P.FINANCE_AMOUNTS);
  return (
    <Card onPress={onOpen} style={s.card} accessibilityLabel={i.customerName}>
      <View style={s.top}>
        <View style={s.grow}>
          <AppText variant="h3">{i.customerName}</AppText>
          <AppText variant="caption" color="textSecondary">{i.siteName}</AppText>
        </View>
        <IconButton icon="phone" accessibilityLabel={t('followup.call')} onPress={onCall} color="success" />
        <IconButton icon="whatsapp" accessibilityLabel="WhatsApp" onPress={onWhatsApp} color="success" />
      </View>
      <View style={s.top}>
        <View style={s.grow}>
          <AmountText paise={i.dueNow} variant="h2" sensitive bold />
          {canSee && (i.retention > 0 || i.tds > 0) ? <AppText variant="caption" color="textMuted">{t('followup.retentionTds', { retention: formatINR(i.retention), tds: formatINR(i.tds) })}</AppText> : null}
        </View>
        <Badge label={t('followup.daysOverdue', { n: i.overdueDays })} tone={i.overdueDays > 30 ? 'danger' : 'warning'} />
      </View>
      <View style={s.tags}>
        {i.calledToday ? <><Icon name="check-circle" size={16} color="success" /><AppText variant="caption" color="success">{t('followup.calledToday')}</AppText></> : null}
        {i.promiseMissed ? <Badge label={t('followup.missed')} tone="danger" /> : null}
        {i.saidPaid ? <Badge label={t('followup.saidPaid')} tone="info" /> : null}
        {i.promisedDate && i.lastResult === 'PROMISED' && !i.promiseMissed ? <Badge label={t('followup.promisedOn', { date: formatDate(i.promisedDate) })} tone="success" /> : null}
      </View>
      {i.lastRemark ? <AppText variant="caption" color="textSecondary" numberOfLines={1} style={s.muted}>“{i.lastRemark}”</AppText> : null}
    </Card>
  );
}
