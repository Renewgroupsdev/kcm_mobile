import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar, AppText, Badge, BrandLogo, Icon } from '@/components/atoms';
import { BottomSheet, ErrorState, ListItem } from '@/components/molecules';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';
import { WidgetCard } from '../widgets/Widgets';
import { useHomeViewModel } from '../viewmodels/useHomeViewModel';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  hero: { backgroundColor: t.colors.primary, paddingHorizontal: t.spacing.lg, paddingBottom: 64, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  blobA: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: t.colors.primaryLight, opacity: 0.3, top: -60, right: -50 },
  blobB: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: t.colors.accent, opacity: 0.2, bottom: -30, left: -20 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { backgroundColor: t.colors.white, borderRadius: t.radius.md, paddingHorizontal: 10, paddingVertical: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.primaryLight },
  bell: { position: 'absolute', top: -4, right: -4 },
  hello: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginTop: t.spacing.xl },
  grow: { flex: 1 },
  rolePill: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: t.spacing.md, paddingVertical: 3, borderRadius: t.radius.pill, backgroundColor: t.colors.primaryLight },
  body: { marginTop: -40, paddingHorizontal: t.spacing.lg, paddingBottom: 96, gap: t.spacing.md },
  half: { width: '48.5%' },
  full: { width: '100%' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: t.spacing.md },
  fab: { position: 'absolute', right: t.spacing.lg, bottom: t.spacing.xl, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accent, ...t.elevation.fab },
}));

/** Role-aware dashboard: brand hero with notifications bell; server-driven widgets below. Language and logout live in Profile. */
export function HomeScreen() {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const vm = useHomeViewModel();
  const [sheet, setSheet] = useState(false);
  const roleLabel = vm.user?.roles[0] ? t(`role.${vm.user.roles[0]}`) : '';

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={() => { vm.refetch(); }} tintColor={c.primaryContrast} progressViewOffset={insets.top} />}>
        <View style={[s.hero, { paddingTop: insets.top + 12 }]}>
          <View style={s.blobA} />
          <View style={s.blobB} />
          <View style={s.top}>
            <View style={s.brand}><BrandLogo height={34} /></View>
            <View style={s.actions}>
              <Pressable style={s.round} accessibilityRole="button" accessibilityLabel={t('nav.notifications')} onPress={() => navigateTo(SCREEN.notifications)}>
                <Icon name="bell-outline" size={22} color="primaryContrast" />
                {vm.unread > 0 ? <View style={s.bell}><Badge label={vm.unread} tone="danger" /></View> : null}
              </Pressable>
            </View>
          </View>
          <View style={s.hello}>
            <Avatar name={vm.user?.name ?? '?'} size={56} />
            <View style={s.grow}>
              <AppText variant="h1" style={{ color: c.primaryContrast }} numberOfLines={1}>{t('dash.greeting', { name: vm.user?.name ?? '' })}</AppText>
              <View style={s.rolePill}><AppText variant="caption" bold style={{ color: c.primaryContrast }}>{roleLabel}</AppText></View>
            </View>
          </View>
        </View>

        <View style={s.body}>
          {vm.error ? <ErrorState onRetry={vm.refetch} /> : null}
          <View style={s.wrap}>
            {vm.widgets.map(w => (
              <View key={w.id} style={w.size === 'half' ? s.half : s.full}><WidgetCard widget={w} /></View>
            ))}
          </View>
        </View>
      </ScrollView>

      {vm.quickActions.length > 0 ? (
        <>
          <Pressable style={s.fab} accessibilityRole="button" accessibilityLabel={t('nav.quickActions')} onPress={() => setSheet(true)}>
            <Icon name="plus" size={30} color="white" />
          </Pressable>
          <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t('nav.quickActions')}>
            {vm.quickActions.map(q => (
              <ListItem key={q.id} title={t(q.labelKey)} leftIcon={q.icon as never} chevron onPress={() => { setSheet(false); navigateTo(q.screenId); }} />
            ))}
          </BottomSheet>
        </>
      ) : null}
    </View>
  );
}
