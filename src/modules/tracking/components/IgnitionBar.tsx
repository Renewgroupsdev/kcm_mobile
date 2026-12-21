import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/atoms/AppText';
import { makeStyles, useTheme } from '@/core/theme';
import { EngineSpan } from '@/domain/models';

const useStyles = makeStyles(t => ({
  bar: { height: 14, borderRadius: 7, backgroundColor: t.colors.surfaceAlt, overflow: 'hidden' },
  seg: { position: 'absolute', top: 0, bottom: 0 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
}));

/** Engine ON segments between two hours of the day (IST), e.g. 9 am - 7 pm. */
export function IgnitionBar({ spans, dayStartISO, fromHour = 9, toHour = 19, labelFrom, labelTo }: { spans: EngineSpan[]; dayStartISO: string; fromHour?: number; toHour?: number; labelFrom?: string; labelTo?: string }) {
  const s = useStyles();
  const c = useTheme().colors;
  const from = Date.parse(dayStartISO) + fromHour * 3_600_000;
  const total = (toHour - fromHour) * 3_600_000;
  return (
    <View accessibilityLabel="ignition timeline">
      <View style={s.bar}>
        {spans.map(sp => {
          const a = Math.max(0, (Date.parse(sp.on) - from) / total);
          const b = Math.min(1, (Date.parse(sp.off) - from) / total);
          return b > a ? <View key={sp.on} style={[s.seg, { left: `${a * 100}%`, width: `${(b - a) * 100}%`, backgroundColor: c.ignition }]} /> : null;
        })}
      </View>
      <View style={s.row}><AppText variant="caption" color="textSecondary">{labelFrom}</AppText><AppText variant="caption" color="textSecondary">{labelTo}</AppText></View>
    </View>
  );
}
