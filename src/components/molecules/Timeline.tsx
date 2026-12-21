import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';

export type TimelineState = 'done' | 'current' | 'pending' | 'rejected';

export interface TimelineEntry { title: string; subtitle?: string; time?: string; state: TimelineState }

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row' },
  rail: { width: 32, alignItems: 'center' },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  line: { flex: 1, width: 2, marginVertical: 2 },
  body: { flex: 1, paddingBottom: t.spacing.lg, paddingLeft: t.spacing.sm },
}));

/** Vertical timeline for approvals and history. */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <View>
      {entries.map((e, i) => {
        const col = e.state === 'done' ? c.success : e.state === 'rejected' ? c.danger : e.state === 'current' ? c.accent : c.border;
        const last = i === entries.length - 1;
        return (
          <View key={`${e.title}-${i}`} style={s.row}>
            <View style={s.rail}>
              <View style={[s.dot, { borderColor: col, backgroundColor: e.state === 'done' || e.state === 'rejected' ? col : c.surface }]}>
                {e.state === 'done' ? <Icon name="check" size={14} color={c.white} /> : null}
                {e.state === 'rejected' ? <Icon name="close" size={14} color={c.white} /> : null}
              </View>
              {!last ? <View style={[s.line, { backgroundColor: c.border }]} /> : null}
            </View>
            <View style={s.body}>
              <AppText variant="h3" color={e.state === 'pending' ? 'textMuted' : 'textPrimary'}>{e.title}</AppText>
              {e.subtitle ? <AppText variant="bodySmall" color="textSecondary">{e.subtitle}</AppText> : null}
              {e.time ? <AppText variant="caption" color="textMuted">{e.time}</AppText> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
