import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { AppText } from '@/components/atoms/AppText';
import { makeStyles, useTheme } from '@/core/theme';
import { ISODate } from '@/domain/models';

const useStyles = makeStyles(t => ({ box: { gap: t.spacing.xs }, row: { flexDirection: 'row', justifyContent: 'space-between' } }));

export interface FuelChartProps {
  points: { ts: ISODate; litres: number }[];
  fills: { ts: ISODate; litres: number }[];
  tankL: number;
  width?: number;
  height?: number;
  startLabel?: string;
  endLabel?: string;
}

/** Fuel level over the day as a line; fill events are orange dots. */
export function FuelChart({ points, fills, tankL, width = 300, height = 120, startLabel, endLabel }: FuelChartProps) {
  const s = useStyles();
  const c = useTheme().colors;
  if (points.length < 2) {
    return null;
  }
  const t0 = Date.parse(points[0].ts);
  const t1 = Date.parse(points[points.length - 1].ts);
  const x = (ts: ISODate) => ((Date.parse(ts) - t0) / Math.max(1, t1 - t0)) * (width - 8) + 4;
  const y = (l: number) => height - 4 - (Math.min(l, tankL) / Math.max(1, tankL)) * (height - 8);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.ts).toFixed(1)},${y(p.litres).toFixed(1)}`).join(' ');
  return (
    <View style={s.box}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel="fuel chart">
        <Line x1={0} y1={height - 1} x2={width} y2={height - 1} stroke={c.border} strokeWidth={1} />
        <Path d={d} stroke={c.fuel} strokeWidth={2} fill="none" />
        {fills.map(f => <Circle key={f.ts} cx={x(f.ts)} cy={y(points.find(p => p.ts >= f.ts)?.litres ?? 0)} r={5} fill={c.success} />)}
      </Svg>
      {startLabel || endLabel ? <View style={s.row}><AppText variant="caption" color="textSecondary">{startLabel}</AppText><AppText variant="caption" color="textSecondary">{endLabel}</AppText></View> : null}
    </View>
  );
}
