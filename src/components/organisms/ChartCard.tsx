import React, { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Card } from '../molecules/Card';

export interface ChartPoint { label: string; value: number }

export interface ChartCardProps {
  title: string;
  data: ChartPoint[];
  type?: 'bar' | 'line';
  height?: number;
}

/** Bar / line chart in a card (react-native-gifted-charts). */
export function ChartCard({ title, data, type = 'bar', height = 160 }: ChartCardProps) {
  const c = useTheme().colors;
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const items = data.map(d => ({ value: d.value, label: d.label, frontColor: c.accent }));
  const common = {
    data: items, height, width: Math.max(w - 48, 0), noOfSections: 4, yAxisThickness: 0,
    xAxisColor: c.border, rulesColor: c.border, yAxisTextStyle: { color: c.textMuted, fontSize: 11 },
    xAxisLabelTextStyle: { color: c.textMuted, fontSize: 11 }, isAnimated: true,
  };
  return (
    <Card>
      <AppText variant="h3">{title}</AppText>
      <View onLayout={onLayout}>
        {w > 0 && type === 'bar' ? <BarChart {...common} barWidth={22} barBorderRadius={4} spacing={18} initialSpacing={8} /> : null}
        {w > 0 && type === 'line' ? <LineChart {...common} color={c.accent} thickness={3} dataPointsColor={c.primary} spacing={Math.max((w - 72) / Math.max(items.length - 1, 1), 24)} initialSpacing={8} /> : null}
      </View>
    </Card>
  );
}
