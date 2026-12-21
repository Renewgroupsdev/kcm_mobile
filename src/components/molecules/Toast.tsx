import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@/core/theme';
import { useToastStore } from '@/core/ui/toastStore';
import { AppText } from '../atoms/AppText';
import { Icon, IconName } from '../atoms/Icon';

const useStyles = makeStyles(t => ({
  wrap: { position: 'absolute', left: t.spacing.lg, right: t.spacing.lg },
  box: { flexDirection: 'row', alignItems: 'center', padding: t.spacing.sm, paddingRight: t.spacing.lg, borderRadius: t.radius.lg, borderLeftWidth: 5, backgroundColor: t.colors.surface, ...t.elevation.sheet },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, marginLeft: t.spacing.md },
}));

/** Global toast host. Mount once near the app root. */
export function ToastHost() {
  const s = useStyles();
  const c = useTheme().colors;
  const insets = useSafeAreaInsets();
  const current = useToastStore(st => st.current);
  const hide = useToastStore(st => st.hide);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) {
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => hide());
    }, 3000);
    return () => clearTimeout(timer);
  }, [current, anim, hide]);

  if (!current) {
    return null;
  }
  const map: Record<string, { fg: string; bg: string; icon: IconName }> = {
    success: { fg: c.success, bg: c.successBg, icon: 'check-circle' },
    error: { fg: c.danger, bg: c.dangerBg, icon: 'alert-circle' },
    info: { fg: c.info, bg: c.infoBg, icon: 'information' },
  };
  const m = map[current.type];
  return (
    <Animated.View
      pointerEvents="none"
      style={[s.wrap, { bottom: insets.bottom + 24, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      <View style={[s.box, { borderLeftColor: m.fg }]} accessibilityLiveRegion="polite">
        <View style={[s.badge, { backgroundColor: m.bg }]}><Icon name={m.icon} size={22} color={m.fg} /></View>
        <AppText bold style={s.text}>{current.message}</AppText>
      </View>
    </Animated.View>
  );
}
