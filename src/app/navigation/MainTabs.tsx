import React, { useMemo } from 'react';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/atoms';
import { registry, SCREEN, useBadges, useNavConfig } from '@/core/navigation';
import { useTheme } from '@/core/theme';
import { MoreScreen } from '@/modules/common/screens/MoreScreen';
import { guarded } from './GuardedScreen';
import { AppTabBar } from './AppTabBar';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Defined once outside the component: never recreated
const renderTabBar = (props: BottomTabBarProps) => <AppTabBar {...props} />;

/** Each tab is its own native stack whose first screen is the tab's root screen. */
function tabStack(screenId: string, Component: React.ComponentType<Record<string, unknown>>) {
  function TabStack() {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name={`${screenId}#root`} component={Component} />
      </Stack.Navigator>
    );
  }
  return TabStack;
}

/** Bottom tabs built from the user's navigation config, plus an always-present "More" tab. */
export function MainTabs() {
  const { tabs } = useNavConfig();
  const badges = useBadges();
  const { t } = useTranslation();
  const c = useTheme().colors;

  const stacks = useMemo(
    () => tabs.map(tab => {
      const def = registry.get(tab.screenId);
      return { tab, Comp: def ? tabStack(tab.screenId, guarded(def)) : null };
    }),
    [tabs],
  );
  const More = useMemo(() => tabStack(SCREEN.more, MoreScreen as React.ComponentType<Record<string, unknown>>), []);

  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.background } }}>
      {stacks.map(({ tab, Comp }) => {
        const n = tab.badgeSource ? badges[tab.badgeSource as keyof typeof badges] : 0;
        return Comp ? (
          <Tab.Screen
            key={tab.id}
            name={tab.screenId}
            component={Comp}
            options={{
              title: t(tab.labelKey),
              tabBarBadge: n > 0 ? n : undefined,
              tabBarAccessibilityLabel: t(tab.labelKey),
              tabBarIcon: ({ color, size }) => <Icon name={tab.icon as never} size={size} color={color} />,
            }}
          />
        ) : null;
      })}
      <Tab.Screen
        name={SCREEN.more}
        component={More}
        options={{
          title: t('nav.more'),
          tabBarBadge: badges.unreadNotifications > 0 ? badges.unreadNotifications : undefined,
          tabBarIcon: ({ color, size }) => <Icon name="dots-horizontal" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
