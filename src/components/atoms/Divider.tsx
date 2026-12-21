import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';

const useStyles = makeStyles(t => ({ line: { height: 1, backgroundColor: t.colors.border } }));

/** 1px horizontal line. */
export function Divider({ inset = 0 }: { inset?: number }) {
  const s = useStyles();
  return <View style={[s.line, inset ? { marginLeft: inset } : null]} />;
}
