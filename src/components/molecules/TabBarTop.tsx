import React from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';

export interface TabItem { key: string; label: string }

export interface TabBarTopProps { tabs: TabItem[]; activeKey: string; onChange: (key: string) => void }

const useStyles = makeStyles(t => ({
  wrap: { flexDirection: 'row', backgroundColor: t.colors.surfaceAlt, borderRadius: t.radius.md, padding: 4 },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius.sm },
}));

/** Segmented tabs for detail screens. */
export function TabBarTop({ tabs, activeKey, onChange }: TabBarTopProps) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <View style={s.wrap} accessibilityRole="tablist">
      {tabs.map(tab => {
        const on = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(tab.key)}
            style={[s.tab, on && { backgroundColor: c.surface }]}>
            <AppText variant="bodySmall" bold color={on ? 'primary' : 'textSecondary'}>{tab.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
