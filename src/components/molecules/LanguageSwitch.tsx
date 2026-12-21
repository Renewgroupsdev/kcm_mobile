import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';

export interface LanguageOption { code: string; label: string }
interface Props { options: readonly LanguageOption[]; value: string; onChange: (code: string) => void }

const PAD = 4;
const BTN = 40;
const SEG = 78;
const useStyles = makeStyles(t => ({
  wrap: { alignSelf: 'flex-end', height: BTN, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  track: { height: BTN, borderRadius: BTN / 2, backgroundColor: t.colors.primaryLight, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
  inner: { flexDirection: 'row', padding: PAD, height: BTN },
  thumb: { position: 'absolute', top: PAD, bottom: PAD, left: PAD, width: SEG, borderRadius: t.radius.pill, backgroundColor: t.colors.primaryContrast, ...t.elevation.card },
  seg: { width: SEG, alignItems: 'center', justifyContent: 'center' },
  globe: { width: BTN, height: BTN, borderRadius: BTN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.primaryContrast, marginLeft: PAD },
}));

/**
 * Language switch. Collapsed it is one globe button on the right; tapping it slides the language pill open,
 * a thumb glides under the active language, and it folds back after a choice.
 */
export function LanguageSwitch({ options, value, onChange }: Props) {
  const s = useStyles();
  const c = useTheme().colors;
  const [open, setOpen] = useState(false);
  const grow = useRef(new Animated.Value(0)).current; // 0 closed, 1 open (JS driver: animates width)
  const slide = useRef(new Animated.Value(0)).current; // thumb position (native driver)
  const index = Math.max(0, options.findIndex(o => o.code === value));
  const full = options.length * SEG + PAD * 2;
  useEffect(() => {
    Animated.timing(grow, { toValue: open ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [open, grow]);
  useEffect(() => {
    Animated.spring(slide, { toValue: index * SEG, useNativeDriver: true, friction: 8, tension: 90 }).start();
  }, [index, slide]);
  const pick = (code: string) => {
    onChange(code);
    setTimeout(() => setOpen(false), 350);
  };
  return (
    <View style={s.wrap}>
      <Animated.View style={[s.track, { width: grow.interpolate({ inputRange: [0, 1], outputRange: [0, full] }), opacity: grow }]}>
        <View style={s.inner} accessibilityRole="radiogroup">
          <Animated.View style={[s.thumb, { transform: [{ translateX: slide }] }]} />
          {options.map(o => (
            <Pressable key={o.code} style={s.seg} accessibilityRole="radio" accessibilityState={{ selected: o.code === value }} accessibilityLabel={o.label} onPress={() => pick(o.code)}>
              <AppText variant="bodySmall" bold style={{ color: o.code === value ? c.primary : c.primaryContrast }}>{o.label}</AppText>
            </Pressable>
          ))}
        </View>
      </Animated.View>
      <Pressable style={s.globe} accessibilityRole="button" accessibilityLabel="Language" accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)}>
        <Icon name={open ? 'close' : 'translate'} size={20} color="primary" />
      </Pressable>
    </View>
  );
}
