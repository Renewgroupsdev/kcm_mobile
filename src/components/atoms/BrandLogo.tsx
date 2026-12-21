import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

const SOURCE = require('../../../assets/brand/logo.png');
const RATIO = 781 / 587;

/** KCM Enterprises logo (transparent PNG). Give a height; width follows the artwork ratio. */
export function BrandLogo({ height = 64, style }: { height?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={SOURCE} accessibilityLabel="KCM Enterprises" resizeMode="contain" style={[{ height, width: Math.round(height * RATIO) }, style]} />;
}
