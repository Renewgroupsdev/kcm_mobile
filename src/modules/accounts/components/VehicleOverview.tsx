import React from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Avatar, Badge, Icon } from '@/components/atoms';
import { IconName } from '@/components/atoms/Icon';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Card, LoadingState } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate, istDate } from '@/core/utils/date';
import { VehicleOverviewTab } from '@/domain/models/history';
import { Period } from '../services/periods';
import { ChipStrip } from './HistoryParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  grow: { flex: 1, minWidth: 60 },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  line: { height: 1, marginVertical: t.spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  tile: { width: '48%', flexGrow: 1, borderRadius: 20, padding: t.spacing.md, gap: 4 },
  split: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { alignItems: 'center', flex: 1, gap: 2 },
}));

function Tile({ icon, fg, bg, label, value }: { icon: IconName; fg: 'success' | 'info' | 'warning' | 'danger'; bg: string; label: string; value: string | number }) {
  const s = useStyles();
  return (
    <View style={[s.tile, { backgroundColor: bg }]}>
      <Icon name={icon} size={22} color={fg} />
      <AppText variant="h1" bold tabular>{value}</AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>{label}</AppText>
    </View>
  );
}

/** Vehicle overview: where it works and who runs it, work vs idle days, four numbers, money (if allowed), next service and expiring documents. */
export function OverviewTab({ data, period, setPeriod, periods }: { data?: VehicleOverviewTab; period: Period; setPeriod: (p: Period) => void; periods: Period[] }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  if (!data) {
    return <LoadingState />;
  }
  const k = data.kpis;
  const p = data.present;
  const total = k.daysWorked + k.daysNoWork;
  const since = p.since ? dayjs(istDate()).diff(dayjs(istDate(p.since)), 'day') : undefined;
  const ns = data.nextService;
  return (
    <View style={s.gap}>
      <ChipStrip value={period} onChange={x => setPeriod((x ?? 'THIS_MONTH') as Period)} options={periods.filter(x => x !== 'ALL').map(x => ({ key: x, label: t(`period.${x}`) }))} />

      <Card>
        <View style={s.row}>
          <View style={[s.badge, { backgroundColor: c.infoBg }]}><Icon name="map-marker" size={24} color="info" /></View>
          <View style={s.grow}>
            <AppText variant="caption" color="textSecondary">{t('vehicle.workingAt')}</AppText>
            <AppText variant="h3" numberOfLines={2}>{p.siteName ?? t('vehicle.unassigned')}</AppText>
            {p.customerName ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{p.customerName}</AppText> : null}
          </View>
        </View>
        <View style={[s.line, { backgroundColor: c.border }]} />
        <View style={s.row}>
          {p.operatorName ? <Avatar name={p.operatorName} size={36} /> : <View style={[s.badge, { width: 36, height: 36, backgroundColor: c.surfaceAlt }]}><Icon name="account-outline" size={20} color="textMuted" /></View>}
          <View style={s.grow}>
            <AppText bold numberOfLines={1}>{p.operatorName ?? t('vehicle.noOperator')}</AppText>
            <AppText variant="caption" color="textSecondary">{t('vehicle.operator')}</AppText>
          </View>
          {p.since ? <View><AppText variant="caption" color="textSecondary" style={{ textAlign: 'right' }}>{t('vehicle.since')} {formatDate(p.since)}</AppText>{since !== undefined ? <AppText variant="caption" bold style={{ textAlign: 'right' }}>{t('vehicle.daysShort', { count: since })}</AppText> : null}</View> : null}
        </View>
      </Card>

      {total > 0 ? (
        <Card>
          <View style={s.split}>
            <AppText bold>{t('vehicle.workThisPeriod')}</AppText>
            <AppText variant="caption" color="textSecondary">{t('vehicle.workedOf', { worked: k.daysWorked, total })}</AppText>
          </View>
          <View style={{ height: 8 }} />
          <ProgressBar value={k.daysWorked / total} height={10} />
        </Card>
      ) : null}

      <View style={s.grid}>
        <Tile icon="calendar-check" fg="success" bg={c.successBg} label={t('vehicle.daysWorked')} value={k.daysWorked} />
        <Tile icon="clock-outline" fg="info" bg={c.infoBg} label={t('vehicle.actualHours')} value={k.actualHours} />
        <Tile icon="clock-alert-outline" fg="warning" bg={c.warningBg} label={t('vehicle.overtimeHours')} value={k.overtimeHours} />
        <Tile icon="calendar-remove" fg="danger" bg={c.dangerBg} label={t('vehicle.daysNoWork')} value={k.daysNoWork} />
      </View>

      {k.income !== undefined || k.expense !== undefined || k.profit !== undefined ? (
        <Card>
          <View style={s.split}>
            {k.income !== undefined ? <View style={s.col}><AppText variant="caption" color="textSecondary">{t('vehicle.income')}</AppText><AmountText paise={k.income} sensitive bold /></View> : null}
            {k.expense !== undefined ? <View style={s.col}><AppText variant="caption" color="textSecondary">{t('vehicle.expense')}</AppText><AmountText paise={k.expense} sensitive bold /></View> : null}
            {k.profit !== undefined ? <View style={s.col}><AppText variant="caption" color="textSecondary">{t(k.isLoss ? 'vehicle.loss' : 'vehicle.profit')}</AppText><AmountText paise={k.profit} sensitive bold color={k.isLoss ? 'danger' : 'success'} /></View> : null}
          </View>
        </Card>
      ) : null}

      {ns ? (
        <Card>
          <View style={s.split}>
            <AppText bold>{t('vehicle.nextService')}</AppText>
            <AppText variant="caption" color="textSecondary">{t('vehicle.nextServiceIn', { count: ns.remainingHours })}</AppText>
          </View>
          <View style={{ height: 8 }} />
          <ProgressBar value={ns.dueAtHours ? ns.currentHours / ns.dueAtHours : 0} height={10} tone={ns.remainingHours < 25 ? 'danger' : ns.remainingHours < 75 ? 'warn' : 'default'} />
          <AppText variant="caption" color="textMuted" style={{ marginTop: 6 }}>{ns.currentHours} h / {ns.dueAtHours} h</AppText>
        </Card>
      ) : null}

      {data.expiring.length ? (
        <Card>
          <AppText bold>{t('vehicle.expiring')}</AppText>
          {data.expiring.map(e => (
            <View key={e.type} style={[s.row, { marginTop: 10 }]}>
              <View style={s.grow}>
                <AppText>{t(`vehicle.doc.${e.type}`)}</AppText>
                <AppText variant="caption" color="textSecondary">{formatDate(e.expiryDate)}</AppText>
              </View>
              <Badge label={e.daysLeft < 0 ? t('vehicle.expired') : `${e.daysLeft} ${t('vehicle.days')}`} tone={e.daysLeft < 30 ? 'danger' : 'warning'} />
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
