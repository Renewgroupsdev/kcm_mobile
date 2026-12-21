import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon, IconName } from '../atoms/Icon';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leftIcon?: IconName;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}

const useStyles = makeStyles(t => ({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.md },
  lead: { width: 40, height: 40, borderRadius: t.radius.md, backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  mid: { flex: 1 },
  pressed: { backgroundColor: t.colors.surfaceAlt },
  right: { marginLeft: t.spacing.md, alignItems: 'flex-end' },
}));

/** Generic row. */
export function ListItem({ title, subtitle, leftIcon, right, onPress, chevron }: ListItemProps) {
  const s = useStyles();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && s.pressed]}>
      {leftIcon ? <View style={s.lead}><Icon name={leftIcon} color="primary" /></View> : null}
      <View style={s.mid}>
        <AppText variant="h3" numberOfLines={1}>{title}</AppText>
        {subtitle ? <AppText variant="bodySmall" color="textSecondary" numberOfLines={2}>{subtitle}</AppText> : null}
      </View>
      {right ? <View style={s.right}>{right}</View> : null}
      {chevron ? <Icon name="chevron-right" color="textMuted" /> : null}
    </Pressable>
  );
}
