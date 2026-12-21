import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from './AppText';

export interface AvatarProps { name: string; size?: number }

const useStyles = makeStyles(t => ({
  box: { backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center' },
}));

/** Initials avatar. */
export function Avatar({ name, size = 40 }: AvatarProps) {
  const s = useStyles();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('');
  return (
    <View accessibilityLabel={name} style={[s.box, { width: size, height: size, borderRadius: size / 2 }]}>
      <AppText variant="h3" color="primary">{initials}</AppText>
    </View>
  );
}
