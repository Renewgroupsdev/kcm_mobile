import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '@/components/atoms';
import { useTheme } from '@/core/theme';

const ICON = 22;
const BAR_HEIGHT = 64; // icon + label row (without the bottom safe area)
const PAD_X = 8;
const CIRCLE = 54;
const NOTCH_HALF = 50; // half width of the curve
const NOTCH_DEPTH = 32; // how deep the curve cuts into the bar
const CIRCLE_TOP = -26; // circle top, relative to the bar's top edge
const CORNER = 26;

/** Bar outline on a 2W-wide canvas with a smooth notch in the middle; the canvas slides so the notch follows the active tab. */
function buildPaths(w: number, h: number) {
  const c = w;
  const top =
    `M0 0 H${c - NOTCH_HALF} ` +
    `C${c - NOTCH_HALF + 22} 0 ${c - 30} ${NOTCH_DEPTH} ${c} ${NOTCH_DEPTH} ` +
    `C${c + 30} ${NOTCH_DEPTH} ${c + NOTCH_HALF - 22} 0 ${c + NOTCH_HALF} 0 H${2 * w}`;
  return { fill: `${top} V${h} H0 Z` };
}

interface ItemProps {
  routeKey: string;
  routeName: string;
  label: string;
  focused: boolean;
  badge?: number | string;
  icon?: (p: { focused: boolean; color: string; size: number }) => React.ReactNode;
  navigation: BottomTabBarProps['navigation'];
}

const TabItem = memo(({ routeKey, routeName, label, focused, badge, icon, navigation }: ItemProps) => {
  const c = useTheme().colors;
  const onPress = useCallback(() => {
    const e = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
    if (!focused && !e.defaultPrevented) {
      navigation.navigate(routeName);
    }
  }, [navigation, routeKey, routeName, focused]);
  const showBadge = badge !== undefined && badge !== null && badge !== '';
  return (
    <Pressable
      style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}
      accessibilityLabel={showBadge ? `${label}, ${badge}` : label}>
      <View style={[styles.iconWrap, focused && styles.hidden]}>
        {icon?.({ focused, color: c.textMuted, size: ICON })}
        {showBadge ? (
          <View style={[styles.badge, { backgroundColor: c.danger, borderColor: c.surface }]}>
            <AppText variant="caption" bold style={[styles.badgeText, { color: c.white }]} numberOfLines={1}>
              {typeof badge === 'number' && badge > 99 ? '99+' : badge}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="caption" numberOfLines={1} bold={focused} style={[styles.label, { color: focused ? c.primary : c.textMuted }]}>{label}</AppText>
    </Pressable>
  );
});

/** Curved bottom bar: a notch and a floating circle slide under the active tab; its icon sits inside the circle. */
function AppTabBarBase({ state, descriptors, navigation }: BottomTabBarProps) {
  const c = useTheme().colors;
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const slide = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const count = state.routes.length;

  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width)), []);

  useEffect(() => {
    if (!width || count === 0) {
      return;
    }
    const centerX = PAD_X + ((width - PAD_X * 2) / count) * (state.index + 0.5);
    if (!placed.current) {
      placed.current = true;
      slide.setValue(centerX);
      return;
    }
    Animated.spring(slide, { toValue: centerX, friction: 9, tension: 80, useNativeDriver: true }).start();
  }, [state.index, width, count, slide]);

  const bottomInset = Math.max(insets.bottom, 10);
  const totalHeight = BAR_HEIGHT + bottomInset;
  const paths = width ? buildPaths(width, totalHeight) : null;
  const activeOptions = descriptors[state.routes[state.index].key].options;

  return (
    <View collapsable={false} accessibilityRole="tablist" onLayout={onLayout} style={[styles.bar, { height: totalHeight, paddingBottom: bottomInset }]}>
      {paths ? (
        <View style={styles.clip} pointerEvents="none">
          <Animated.View style={{ width: width * 2, height: totalHeight, transform: [{ translateX: Animated.subtract(slide, width) }] }}>
            <Svg width={width * 2} height={totalHeight}>
              <Path d={paths.fill} fill={c.surface} />
            </Svg>
          </Animated.View>
        </View>
      ) : null}
      {paths ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.circle, { backgroundColor: c.surface, borderColor: 'transparent', shadowColor: c.shadow }, { transform: [{ translateX: Animated.subtract(slide, CIRCLE / 2) }] }]}>
          {activeOptions.tabBarIcon?.({ focused: true, color: c.primary, size: ICON + 3 })}
        </Animated.View>
      ) : null}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : options.title ?? route.name;
        return (
          <TabItem
            key={route.key} routeKey={route.key} routeName={route.name} label={label} focused={state.index === index}
            badge={options.tabBarBadge} icon={options.tabBarIcon} navigation={navigation}
          />
        );
      })}
    </View>
  );
}

export const AppTabBar = memo(AppTabBarBase);

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingHorizontal: PAD_X, backgroundColor: 'transparent' },
  clip: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER },
  circle: {
    position: 'absolute', top: CIRCLE_TOP, left: 0, width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, borderWidth: 3, alignItems: 'center', justifyContent: 'center',
    ...Platform.select({ ios: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8 }, android: { elevation: 8 } }),
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 4 },
  iconWrap: { width: 56, height: 32, alignItems: 'center', justifyContent: 'center' },
  hidden: { opacity: 0 },
  label: { marginTop: 8, fontSize: 11, lineHeight: 14 },
  badge: { position: 'absolute', top: -2, left: 30, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10, lineHeight: 12 },
});
