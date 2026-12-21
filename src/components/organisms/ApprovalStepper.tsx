import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';

export type StageState = 'approved' | 'current' | 'pending' | 'rejected';
export interface ApprovalStage { label: string; state: StageState }

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  item: { flex: 1, alignItems: 'center' },
  line: { position: 'absolute', top: 15, left: '-50%', right: '50%', height: 3 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  label: { marginTop: t.spacing.xs, paddingHorizontal: 2 },
}));

/** Horizontal N-stage approval stepper (4 stages for fund requests). */
export function ApprovalStepper({ stages }: { stages: ApprovalStage[] }) {
  const s = useStyles();
  const c = useTheme().colors;
  const color = (st: StageState) => (st === 'approved' ? c.success : st === 'rejected' ? c.danger : st === 'current' ? c.accent : c.border);
  return (
    <View style={s.row} accessibilityRole="list">
      {stages.map((st, i) => (
        <View key={`${st.label}-${i}`} style={s.item} accessibilityLabel={`${st.label}: ${st.state}`}>
          {i > 0 ? <View style={[s.line, { backgroundColor: stages[i - 1].state === 'approved' ? c.success : c.border }]} /> : null}
          <View style={[s.dot, { borderColor: color(st.state), backgroundColor: st.state === 'approved' || st.state === 'rejected' ? color(st.state) : c.surface }]}>
            {st.state === 'approved' ? <Icon name="check" size={18} color={c.white} /> : null}
            {st.state === 'rejected' ? <Icon name="close" size={18} color={c.white} /> : null}
            {st.state === 'current' ? <AppText variant="caption" bold color="accent">{i + 1}</AppText> : null}
            {st.state === 'pending' ? <AppText variant="caption" color="textMuted">{i + 1}</AppText> : null}
          </View>
          <AppText variant="caption" align="center" color={st.state === 'pending' ? 'textMuted' : 'textPrimary'} style={s.label}>{st.label}</AppText>
        </View>
      ))}
    </View>
  );
}
