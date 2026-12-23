import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Avatar, IconButton, Icon } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate, istDate } from '@/core/utils/date';
import { Expense } from '@/domain/models';
import { AdvanceView } from '@/domain/models/views';
import { monthLabel } from '../services/format';

export const CATEGORY_ICON: Record<string, string> = { FOOD: 'food', ROOM: 'bed', TRAVEL: 'bus', TOLL: 'boom-gate', DIESEL: 'gas-station', REPAIR: 'wrench', SPARE_PARTS: 'cog', LOADING: 'forklift', PHONE: 'cellphone', TEA: 'coffee', STATIONERY: 'pencil', COURIER: 'package-variant', PARKING: 'parking', CLEANING: 'broom', MEDICAL: 'medical-bag', STAFF_ADVANCE: 'account-cash', OTHER: 'dots-horizontal' };
const STATUS_TONE = { SUBMITTED: 'info', VERIFIED: 'success', REJECTED: 'danger' } as const;

const useStyles = makeStyles(t => ({
  month: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, borderRadius: t.radius.pill, paddingHorizontal: t.spacing.xs, ...t.elevation.card },
  monthText: { minWidth: 140, textAlign: 'center' },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: t.spacing.xs, marginBottom: t.spacing.xs },
  card: { borderRadius: 20, overflow: 'hidden', ...t.elevation.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, padding: t.spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60 },
  end: { alignItems: 'flex-end', gap: 2 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  line: { height: 1, marginLeft: 72 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: 24, padding: t.spacing.lg },
}));

/** "‹  December 2026  ›" in one rounded pill. */
export function MonthPill({ month, prev, next, isCurrent }: { month: string; prev: () => void; next: () => void; isCurrent: boolean }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <View style={[s.month, { backgroundColor: c.surface }]}>
      <IconButton icon="chevron-left" accessibilityLabel={t('action.back')} onPress={prev} />
      <AppText bold style={s.monthText}>{monthLabel(month)}</AppText>
      <IconButton icon="chevron-right" accessibilityLabel={t('action.next')} onPress={isCurrent ? undefined : next} color={isCurrent ? 'textMuted' : undefined} />
    </View>
  );
}

/** Today / Yesterday / date. */
export function useDayLabel() {
  const { t } = useTranslation();
  return (date: string): string => {
    const today = istDate();
    if (date === today) {
      return t('expense.today');
    }
    return date === istDate(new Date(Date.now() - 86_400_000).toISOString()) ? t('expense.yesterday') : formatDate(date);
  };
}

export interface DayCardProps {
  date: string; total: number; items: Expense[]; staffView: boolean;
  onEdit: (id: string) => void; onDelete: (e: Expense) => void; canEdit: (e: Expense) => boolean; categoryName: (cat: string) => string;
}

/** One day: label + total, then one card with a row per expense. */
export function DayCard({ date, total, items, staffView, onEdit, onDelete, canEdit, categoryName }: DayCardProps) {
  /** An "Other" expense shows what the person typed. */
  const nameOf = (e: Expense): string => (e.category === 'OTHER' && e.categoryOther ? e.categoryOther : categoryName(e.category));
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const label = useDayLabel();
  return (
    <View>
      <View style={s.dayHead}>
        <AppText variant="bodySmall" bold color="textSecondary">{label(date)}</AppText>
        <AmountText paise={total} variant="bodySmall" bold color="textSecondary" />
      </View>
      <View style={[s.card, { backgroundColor: c.surface }]}>
        {items.map((e, i) => {
          const editable = !staffView && canEdit(e);
          const who = (e as { employeeName?: string }).employeeName;
          const tone = e.id.startsWith('tmp-') ? 'warning' : STATUS_TONE[e.status];
          const fg = tone === 'warning' ? c.warning : tone === 'info' ? c.info : tone === 'success' ? c.success : c.danger;
          return (
            <View key={e.id}>
              {i > 0 ? <View style={[s.line, { backgroundColor: c.border }]} /> : null}
              <Pressable accessibilityRole="button" accessibilityLabel={nameOf(e)} disabled={!editable} onPress={() => onEdit(e.id)} style={s.row}>
                {staffView && who ? <Avatar name={who} size={44} /> : (
                  <View style={[s.badge, { backgroundColor: c.warningBg }]}><Icon name={(CATEGORY_ICON[e.category] ?? 'receipt-text') as never} size={22} color="warning" /></View>
                )}
                <View style={s.grow}>
                  <AppText bold numberOfLines={1}>{staffView && who ? who : nameOf(e)}</AppText>
                  <AppText variant="caption" color="textSecondary" numberOfLines={1}>{[staffView ? nameOf(e) : undefined, e.remark].filter(Boolean).join(' · ') || ' '}</AppText>
                </View>
                <View style={s.end}>
                  <AmountText paise={e.amount} bold color="danger" />
                  <View style={s.tag}>
                    <View style={[s.dot, { backgroundColor: fg }]} />
                    <AppText variant="caption" style={{ color: fg }}>{e.id.startsWith('tmp-') ? t('expense.pending') : t(`expense.status.${e.status}`)}</AppText>
                  </View>
                </View>
                {editable ? <IconButton icon="delete-outline" accessibilityLabel={t('expense.delete')} color="danger" onPress={() => onDelete(e)} /> : null}
              </Pressable>
              {e.status === 'REJECTED' && e.rejectReason ? <AppText variant="caption" color="danger" style={{ paddingHorizontal: 16, paddingBottom: 10 }}>{e.rejectReason}</AppText> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Money received: green rows. */
export function ReceivedCard({ rows }: { rows: AdvanceView[] }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <View style={[s.card, { backgroundColor: c.surface }]}>
      {rows.map((a, i) => (
        <View key={a.id}>
          {i > 0 ? <View style={[s.line, { backgroundColor: c.border }]} /> : null}
          <View style={s.row}>
            <View style={[s.badge, { backgroundColor: c.successBg }]}><Icon name="arrow-down-bold-circle" size={24} color="success" /></View>
            <View style={s.grow}>
              <AppText bold numberOfLines={1}>{t('expense.givenBy', { name: a.givenByName })}</AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>{formatDate(a.date)}{a.remark ? ` · ${a.remark}` : ''}</AppText>
            </View>
            <AppText bold color="success">+<AmountText paise={a.amount} bold color="success" /></AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Staff tab header: how much was paid out this month. */
export function StaffSummary({ total, entries, people }: { total: number; entries: number; people: number }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <View style={[s.summary, { backgroundColor: c.success }]}>
      <View style={s.grow}>
        <AppText variant="bodySmall" style={{ color: 'rgba(255,255,255,0.85)' }}>{t('expense.paidStaffMonth')}</AppText>
        <AmountText paise={total} variant="h1" bold color="primaryContrast" />
        <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.85)' }}>{t('expense.staffSummary', { entries, people })}</AppText>
      </View>
      <Icon name="account-group" size={44} color="primaryContrast" />
    </View>
  );
}
