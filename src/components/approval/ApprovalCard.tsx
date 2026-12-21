import React, { ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Badge } from '../atoms/Badge';
import { Icon, IconName } from '../atoms/Icon';
import { Card } from '../molecules/Card';
import { StageState } from '../organisms/ApprovalStepper';

export interface ApprovalCardProps {
  icon: IconName;
  number: string;
  /** Already formatted. */
  date: string;
  subtitle?: string;
  /** Shown as a red chip (e.g. "URGENT"). */
  urgentLabel?: string;
  amount?: ReactNode;
  stages: StageState[];
  requestedBy?: string;
  /** e.g. "2 days"; amber when `waitingLate`. */
  waiting?: string;
  waitingLate?: boolean;
  statusLabel?: string;
  onPress: () => void;
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  icon: { width: 40, height: 40, borderRadius: t.radius.md, backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  dots: { flexDirection: 'row', gap: 4, marginTop: t.spacing.sm, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: t.spacing.sm },
  card: { marginBottom: t.spacing.md },
}));

/** Generic approval inbox card: type icon, number, amount, mini stage dots (●●○○), requester, waiting time. */
export function ApprovalCard(p: ApprovalCardProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const col = (st: StageState) => (st === 'approved' ? c.success : st === 'rejected' ? c.danger : st === 'current' ? c.accent : c.border);
  return (
    <Card onPress={p.onPress} style={s.card} accessibilityLabel={p.number}>
      <View style={s.row}>
        <View style={s.icon}><Icon name={p.icon} size={22} color="primary" /></View>
        <View style={s.grow}>
          <AppText variant="h3">{p.number}</AppText>
          <AppText variant="caption" color="textSecondary">{p.date}{p.subtitle ? ` · ${p.subtitle}` : ''}</AppText>
        </View>
        {p.urgentLabel ? <Badge label={p.urgentLabel} tone="danger" /> : null}
      </View>
      <View style={s.foot}>
        <View>
          {p.amount}
          <View style={s.dots} accessibilityLabel={p.stages.join(',')}>
            {p.stages.map((st, i) => <View key={i} style={[s.dot, { borderColor: col(st), backgroundColor: st === 'approved' || st === 'rejected' ? col(st) : c.surface }]} />)}
            {p.statusLabel ? <AppText variant="caption" color="textSecondary">{p.statusLabel}</AppText> : null}
          </View>
        </View>
        <View>
          {p.requestedBy ? <AppText variant="caption" color="textSecondary" align="right">{p.requestedBy}</AppText> : null}
          {p.waiting ? <AppText variant="caption" color={p.waitingLate ? 'warning' : 'textMuted'} align="right">{p.waiting}</AppText> : null}
        </View>
      </View>
    </Card>
  );
}
