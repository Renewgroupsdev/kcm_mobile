import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, Button, Chip, Spacer } from '@/components/atoms';
import { Card, KeyValueRow } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { i18n, LANGUAGES } from '@/core/i18n';
import { useAppNavigation } from '@/core/navigation';
import { logout, useSessionStore } from '@/core/session';
import { makeStyles, useThemePreference } from '@/core/theme';
import pkg from '../../../../package.json';

const useStyles = makeStyles(t => ({
  head: { alignItems: 'center', gap: t.spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
}));

/** Name, phone, roles, scope, language, logout, app version. */
export function ProfileScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const mode = useThemePreference(st => st.mode);
  const setMode = useThemePreference(st => st.setMode);
  const user = useSessionStore(st => st.user);
  const scopeText = (l: '*' | string[] | undefined) => (l === '*' ? t('profile.all') : l && l.length ? String(l.length) : '0');
  return (
    <ScreenContainer title={t('profile.title')} onBack={nav.canGoBack() ? nav.goBack : undefined}>
      <View style={s.head}>
        <Avatar name={user?.name ?? '?'} size={72} />
        <AppText variant="h2">{user?.name}</AppText>
        <AppText color="textSecondary">+91 {user?.phone}</AppText>
      </View>
      <Spacer />
      <Card>
        <KeyValueRow label={t('profile.roles')} value={(user?.roles ?? []).map(r => t(`role.${r}`)).join(', ')} />
        <KeyValueRow label={t('profile.sites')} value={scopeText(user?.scope.siteIds)} />
        <KeyValueRow label={t('profile.stores')} value={scopeText(user?.scope.storeIds)} />
        <KeyValueRow label={t('profile.vehicles')} value={scopeText(user?.scope.vehicleIds)} />
        <KeyValueRow label={t('profile.version')} value={pkg.version} />
      </Card>
      <Spacer />
      <AppText variant="h3">{t('profile.language')}</AppText>
      <View style={s.row}>
        {LANGUAGES.map(l => <Chip key={l.code} label={l.label} selected={i18n.language === l.code} onPress={() => i18n.changeLanguage(l.code)} />)}
      </View>
      <Spacer />
      <AppText variant="h3">{t('profile.appearance')}</AppText>
      <View style={s.row}>
        <Chip label={t('profile.light')} selected={mode === 'light'} onPress={() => setMode('light')} />
        <Chip label={t('profile.dark')} selected={mode === 'dark'} onPress={() => setMode('dark')} />
      </View>
      <Spacer />
      <Button title={t('profile.logout')} variant="danger" fullWidth leftIcon="logout" onPress={logout} />
    </ScreenContainer>
  );
}
