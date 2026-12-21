import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@/core/theme';
import { useToastStore } from '@/core/ui/toastStore';
import { AppText } from '../atoms/AppText';
import { Icon, IconName } from '../atoms/Icon';

const useStyles = makeStyles(t => ({
  wrap: { position: 'absolute', left: t.spacing.lg, right: t.spacing.lg },
  box: { flexDirection: 'row', alignItems: 'center', padding: t.spacing.md, borderRadius: t.radius.md, ...t.elevation.sheet },
  text: { flex: 1, marginLeft: t.spacing.sm },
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
  const map: Record<string, { bg: string; icon: IconName }> = {
    success: { bg: c.success, icon: 'check-circle' },
    error: { bg: c.danger, icon: 'alert-circle' },
    info: { bg: c.primary, icon: 'information' },
  };
  const m = map[current.type];
  return (
    <Animated.View
      pointerEvents="none"
      style={[s.wrap, { bottom: insets.bottom + 24, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      <View style={[s.box, { backgroundColor: m.bg }]} accessibilityLiveRegion="polite">
        <Icon name={m.icon} color={c.white} />
        <AppText style={[s.text, { color: c.white }]}>{current.message}</AppText>
      </View>
    </Animated.View>
  );
}
