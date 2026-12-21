import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar, AppText, Badge, Chip, IconButton } from '@/components/atoms';
import { BottomSheet, ErrorState, ListItem } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { i18n, LANGUAGES } from '@/core/i18n';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles } from '@/core/theme';
import { WidgetCard } from '../widgets/Widgets';
import { useHomeViewModel } from '../viewmodels/useHomeViewModel';

const useStyles = makeStyles(t => ({
  hello: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginBottom: t.spacing.md },
  grow: { flex: 1 },
  gap: { gap: t.spacing.md },
  half: { width: '48.5%' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: t.spacing.md },
  langRow: { flexDirection: 'row', marginBottom: t.spacing.sm },
  bell: { position: 'absolute', top: 4, right: 4 },
}));

/** Role-aware dashboard. Widgets are server-driven (see seed/navigation.ts). */
export function HomeScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useHomeViewModel();
  const [sheet, setSheet] = useState(false);
  const roleLabel = vm.user?.roles[0] ? t(`role.${vm.user.roles[0]}`) : '';

  const right = (
    <View style={s.langRow}>
      <View>
        <IconButton icon="bell-outline" color="primaryContrast" accessibilityLabel={t('nav.notifications')} onPress={() => navigateTo(SCREEN.notifications)} />
        {vm.unread > 0 ? <View style={s.bell}><Badge label={vm.unread} tone="danger" /></View> : null}
      </View>
    </View>
  );

  return (
    <ScreenContainer title={t('app.name')} headerRight={right} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.hello}>
        <Avatar name={vm.user?.name ?? '?'} size={48} />
        <View style={s.grow}>
          <AppText variant="h2">{t('dash.greeting', { name: vm.user?.name ?? '' })}</AppText>
          <AppText variant="bodySmall" color="textSecondary">{roleLabel}</AppText>
        </View>
      </View>
      <View style={s.langRow}>
        {LANGUAGES.map(l => <Chip key={l.code} label={l.label} selected={i18n.language === l.code} onPress={() => i18n.changeLanguage(l.code)} />)}
      </View>
      {vm.error ? <ErrorState onRetry={vm.refetch} /> : null}
      <View style={s.wrap}>
        {vm.widgets.map(w => (
          <View key={w.id} style={w.size === 'half' ? s.half : { width: '100%' }}><WidgetCard widget={w} /></View>
        ))}
      </View>
      {vm.quickActions.length > 0 ? (
        <>
          <IconButton icon="plus-circle" size={40} accessibilityLabel={t('nav.quickActions')} onPress={() => setSheet(true)} />
          <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t('nav.quickActions')}>
            {vm.quickActions.map(q => (
              <ListItem key={q.id} title={t(q.labelKey)} leftIcon={q.icon as never} chevron onPress={() => { setSheet(false); navigateTo(q.screenId); }} />
            ))}
          </BottomSheet>
        </>
      ) : null}
    </ScreenContainer>
  );
}
