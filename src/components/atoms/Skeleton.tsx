import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue } from 'react-native';
import { useTheme } from '@/core/theme';

export interface SkeletonProps { width?: DimensionValue; height?: number; radius?: number }

/** Pulsing placeholder block. */
export function Skeleton({ width = '100%', height = 16, radius }: SkeletonProps) {
  const t = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height, borderRadius: radius ?? t.radius.sm, backgroundColor: t.colors.skeleton, opacity }}
    />
  );
}
