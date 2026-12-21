import React, { PropsWithChildren, useRef } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { Icon } from '../atoms/Icon';

const THRESHOLD = 90;
const useStyles = makeStyles(t => ({
  wrap: { overflow: 'hidden' },
  bg: { ...({ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const), backgroundColor: t.colors.danger, alignItems: 'flex-end', justifyContent: 'center', paddingRight: t.spacing.lg },
}));

/** Swipe a row left past the threshold to delete it. Vertical scrolling still works. */
export function SwipeToDelete({ onDelete, children, label }: PropsWithChildren<{ onDelete: () => void; label?: string }>) {
  const s = useStyles();
  const c = useTheme().colors;
  const x = useRef(new Animated.Value(0)).current;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
    onPanResponderRelease: (_, g) => {
      if (g.dx < -THRESHOLD) {
        Animated.timing(x, { toValue: -500, duration: 150, useNativeDriver: true }).start(() => onDelete());
      } else {
        Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
      }
    },
  })).current;
  return (
    <View style={s.wrap} accessibilityHint={label}>
      <View style={s.bg}><Icon name="trash-can-outline" size={22} color={c.white} /></View>
      <Animated.View style={{ transform: [{ translateX: x }], backgroundColor: c.surface }} {...pan.panHandlers}>{children}</Animated.View>
    </View>
  );
}
