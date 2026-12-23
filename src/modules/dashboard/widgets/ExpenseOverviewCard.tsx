import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Icon } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';
import { OverviewData } from '../viewmodels/widgetData';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  history: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 32, paddingLeft: 12, paddingRight: 8, borderRadius: 16 },
  flow: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginTop: t.spacing.md, gap: 2 },
  stats: { flexDirection: 'row', marginTop: t.spacing.lg, paddingTop: t.spacing.md, borderTopWidth: 1 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  line: { width: 1 },
  staff: { marginTop: t.spacing.md, paddingTop: t.spacing.md, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
}));

/** Front-office home, money card: how much is in hand and where the received money went (one bar), today / week / month spent, and what was paid for staff. "History" opens the spend analysis. */
export function ExpenseOverviewCard({ data }: { data: OverviewData }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const m = data.mine;
  const e = data.expense;
  const used = m.spent + m.staffGiven;
  const base = Math.max(m.given, used, 1);
  const parts = [
    { key: 'dash.inHandShort', value: Math.max(0, m.balance), color: c.success },
    { key: 'dash.spentShort', value: m.spent, color: c.warning },
    { key: 'dash.paidStaffShort', value: m.staffGiven, color: c.info },
  ];
  const stats = [
    { label: t('dash.today'), value: m.todayAmount },
    { label: t('dash.thisWeek'), value: m.weekAmount },
    { label: t('dash.thisMonth'), value: m.monthAmount },
  ];
  return (
    <Card accessibilityLabel={t('dash.expenses')}>
      <View style={s.head}>
        <View style={[s.badge, { backgroundColor: c.infoBg }]}><Icon name="wallet-outline" size={20} color="primary" /></View>
        <View style={s.grow}><AppText bold color="textSecondary">{t('dash.inHand')}</AppText></View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('dash.history')} onPress={() => navigateTo(SCREEN.expenseAnalysis)} style={[s.history, { backgroundColor: c.infoBg }]}>
          <AppText variant="caption" bold color="primary">{t('dash.history')}</AppText>
          <Icon name="chevron-right" size={18} color="primary" />
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={t('dash.inHand')} onPress={() => navigateTo(SCREEN.expenses)}>
        <AmountText paise={m.balance} variant="display" bold color={m.balance < 0 ? 'danger' : 'textPrimary'} />
        <View style={[s.flow, { backgroundColor: c.border }]}>
          {parts.filter(p => p.value > 0).map(p => <View key={p.key} style={{ flex: p.value / base, backgroundColor: p.color }} />)}
        </View>
      </Pressable>

      <View style={[s.stats, { borderTopColor: c.border }]}>
        {stats.map((x, i) => (
          <React.Fragment key={x.label}>
            {i > 0 ? <View style={[s.line, { backgroundColor: c.border }]} /> : null}
            <View style={s.stat}>
              <AppText variant="caption" color="textSecondary">{x.label}</AppText>
              <AmountText paise={x.value} bold />
            </View>
          </React.Fragment>
        ))}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={t('dash.forStaff')} onPress={() => navigateTo(SCREEN.expenseAnalysis, { who: 'STAFF' })} style={[s.staff, { borderTopColor: c.border }]}>
        <View style={[s.badge, { backgroundColor: c.successBg }]}><Icon name="account-group" size={20} color="success" /></View>
        <View style={s.grow}>
          <AppText bold>{t('dash.forStaff')}</AppText>
          <AppText variant="caption" color="textSecondary">{t('dash.entriesCount', { count: e.monthCount })}{e.awaiting > 0 ? ` · ${t('dash.awaitingVerify', { count: e.awaiting })}` : ''}</AppText>
        </View>
        <AmountText paise={e.monthAmount} bold />
        <Icon name="chevron-right" size={18} color="textSecondary" />
      </Pressable>
    </Card>
  );
}
