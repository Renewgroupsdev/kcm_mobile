import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';
import { Card } from '../molecules/Card';

export interface MapCardProps { title: string; hint?: string; height?: number }

const useStyles = makeStyles(t => ({
  map: { borderRadius: t.radius.md, backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center', marginTop: t.spacing.md },
}));

/** Placeholder; the real map is added in the tracking module. */
export function MapCard({ title, hint, height = 140 }: MapCardProps) {
  const s = useStyles();
  return (
    <Card>
      <AppText variant="h3">{title}</AppText>
      <View style={[s.map, { height }]}>
        <Icon name="map-marker-radius" size={36} color="primaryLight" />
        {hint ? <AppText variant="caption" color="textSecondary">{hint}</AppText> : null}
      </View>
    </Card>
  );
}
