import React, { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@/core/theme';
import { AppHeader } from './AppHeader';

export interface ScreenContainerProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  headerRight?: ReactNode;
  /** Wrap children in a ScrollView. Use false when children is a list. Default true. */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Sticky area below content (e.g. primary action). */
  footer?: ReactNode;
  /** Slim footer for screens inside the bottom tabs (tab bar already covers the safe area): small padding, no extra bottom inset. */
  compactFooter?: boolean;
}

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  header: { backgroundColor: t.colors.primary },
  flex: { flex: 1 },
  content: { padding: t.spacing.lg, paddingBottom: t.spacing.xxl },
  footerCompact: { paddingHorizontal: t.spacing.lg, paddingVertical: t.spacing.sm, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border },
  footer: { padding: t.spacing.lg, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border },
}));

/** Screen frame: safe area, header, keyboard-aware scroll, pull-to-refresh, footer. */
export function ScreenContainer({
  title, subtitle, onBack, headerRight, scroll = true, refreshing, onRefresh, footer, compactFooter, children,
}: ScreenContainerProps) {
  const s = useStyles();
  const theme = useTheme();
  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={['top']} style={s.header}>
        {title ? <AppHeader title={title} subtitle={subtitle} onBack={onBack} right={headerRight} /> : null}
      </SafeAreaView>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} /> : undefined}>
            {children}
          </ScrollView>
        ) : (
          <View style={s.flex}>{children}</View>
        )}
        {footer ? <SafeAreaView edges={compactFooter ? [] : ['bottom']} style={compactFooter ? s.footerCompact : s.footer}>{footer}</SafeAreaView> : null}
      </KeyboardAvoidingView>
    </View>
  );
}
