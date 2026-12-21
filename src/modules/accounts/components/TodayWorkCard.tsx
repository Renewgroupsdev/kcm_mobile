import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Icon, StatusPill } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { makeStyles } from '@/core/theme';
import dayjs from 'dayjs';
import { formatElapsed, formatTime, istDate } from '@/core/utils/date';
import { WorkCard } from '../viewmodels/workState';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  grow: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginTop: t.spacing.sm },
  actions: { gap: t.spacing.sm, marginTop: t.spacing.lg },
  half: { flexDirection: 'row', gap: t.spacing.sm },
  flex: { flex: 1 },
  timer: { marginTop: t.spacing.md, alignItems: 'center' },
}));

const ICON: Record<string, string> = { CRANE: 'crane', TRUCK: 'truck', JCB: 'excavator', POCLAIN: 'excavator' };

export interface TodayWorkCardProps {
  a: WorkCard;
  now: number;
  onStart: () => void;
  onEnd: () => void;
  onSummary: () => void;
  onDirections: () => void;
  onCall: () => void;
}

/** Big card for one of today's assignments: vehicle, site, allocated time, status and the one primary action. */
export function TodayWorkCard({ a, now, onStart, onEnd, onSummary, onDirections, onCall }: TodayWorkCardProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const started = a.status === 'STARTED';
  return (
    <Card accessibilityLabel={`${a.vehicle?.name} ${a.site?.name}`}>
      <View style={s.head}>
        <Icon name={(ICON[a.vehicle?.type ?? ''] ?? 'truck') as never} size={36} color="primary" />
        <View style={s.grow}>
          <AppText variant="h2">{a.vehicle?.name}{a.vehicle?.regNo ? ` · ${a.vehicle.regNo}` : ''}</AppText>
          <AppText color="textSecondary">{a.site?.name}</AppText>
          {a.customerName ? <AppText variant="caption" color="textMuted">{a.customerName}</AppText> : null}
        </View>
        <StatusPill status={a.status} label={t(`worklog.status.${a.status}`)} />
      </View>
      <View style={s.row}>
        <Badge label={`${formatTime(a.allocatedStart)} – ${formatTime(a.allocatedEnd)}`} tone="info" />
        {a.sundayPolicy === 'COMPLIMENTARY' && dayjs(istDate(a.allocatedStart)).day() === 0 ? <Badge label={t('worklog.sundayComplimentary')} tone="warning" /> : null}
        {a.pending ? <Badge label={t('worklog.pendingSync')} tone="warning" /> : null}
      </View>
      {started && a.log ? (
        <View style={s.timer}>
          <AppText variant="h1" tabular color="success">{formatElapsed(now - new Date(a.log.startTime).getTime())}</AppText>
          <AppText variant="caption" color="textSecondary">{t('worklog.startedAt', { time: formatTime(a.log.startTime) })}</AppText>
        </View>
      ) : null}
      <View style={s.actions}>
        {a.status === 'ASSIGNED' ? <Button title={t('worklog.start')} size="xl" fullWidth leftIcon="play-circle" onPress={onStart} /> : null}
        {started ? <Button title={t('worklog.end')} size="xl" fullWidth variant="danger" leftIcon="stop-circle" onPress={onEnd} /> : null}
        {a.status === 'COMPLETED' ? <Button title={t('worklog.viewSummary')} size="xl" fullWidth variant="secondary" leftIcon="file-document-outline" onPress={onSummary} /> : null}
        <View style={s.half}>
          <View style={s.flex}><Button title={t('worklog.directions')} variant="outline" size="md" leftIcon="directions" fullWidth onPress={onDirections} /></View>
          {a.inCharge ? <View style={s.flex}><Button title={t('worklog.callInCharge')} variant="outline" size="md" leftIcon="phone" fullWidth onPress={onCall} /></View> : null}
        </View>
      </View>
    </Card>
  );
}
